import React, { useEffect, useRef, useState, useCallback } from 'react';
import { db } from '../config/firebase';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import Rating from '../pages/Rating';

const ZONAS = [
  { label: 'Toda la isla', lat: 18.2208, lng: -66.5901, zoom: 9 },
  { label: 'Zona Metro', lat: 18.4450, lng: -66.0650, zoom: 12 },
  { label: 'Zona Sur', lat: 17.9997, lng: -66.6141, zoom: 11 },
  { label: 'Zona Oeste', lat: 18.2010, lng: -67.1396, zoom: 11 },
  { label: 'Zona Noroeste', lat: 18.4274, lng: -67.1541, zoom: 11 },
  { label: 'Zona Este', lat: 18.3360, lng: -65.6520, zoom: 11 },
  { label: 'Zona Centro', lat: 18.1000, lng: -66.4500, zoom: 11 },
];

const NIVELES = { 5: 'Encendío', 4: 'Prendío', 3: 'Tibio', 2: 'Flojo', 1: 'Apagao' };
const NIVEL_COLORS = { 'Encendío': '#F5C842', 'Prendío': '#ff8c42', 'Tibio': '#64a0ff', 'Flojo': '#6478c8', 'Apagao': '#555' };

const tiempoAtras = (ts) => {
  if (!ts) return '';
  const diff = Date.now() - ts.toMillis();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  if (mins < 1) return 'Ahora mismo';
  if (mins < 60) return `Hace ${mins} min`;
  return `Hace ${hrs}h`;
};

// "Gente aquí ahora": usuarios distintos con check-in verificado en la última hora
const VENTANA_PRESENCIA_MS = 60 * 60 * 1000;
const calcularPresencia = (data) => {
  const limite = Date.now() - VENTANA_PRESENCIA_MS;
  const porLugar = {};
  data.forEach(r => {
    if (!r.verificado || !r.creadoEn || r.creadoEn.toMillis() < limite) return;
    (porLugar[r.placeId] ||= new Set()).add(r.userId);
  });
  const res = {};
  Object.entries(porLugar).forEach(([id, set]) => { res[id] = set.size; });
  return res;
};

const MapComponent = ({ preview = false }) => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const infowindowRef = useRef(null);
  const marcadoresRef = useRef([]);
  const heatmapRef = useRef(null);
  const ratingMarcadoresRef = useRef([]);
  const [filtro, setFiltro] = useState('bar');
  const [zonaIdx, setZonaIdx] = useState(1);
  const [liveCount, setLiveCount] = useState(0);
  const [ratings, setRatings] = useState([]);
  const [showRating, setShowRating] = useState(false);
  const [presencia, setPresencia] = useState({});

  const zona = ZONAS[zonaIdx];

  const cargarRatings = useCallback(async (zonaLabel) => {
    try {
      const ahora = Timestamp.now();
      let q;
      if (zonaLabel === 'Toda la isla') {
        q = query(collection(db, 'ratings'), where('expiraEn', '>', ahora));
      } else {
        q = query(collection(db, 'ratings'), where('zona', '==', zonaLabel), where('expiraEn', '>', ahora));
      }
      const snap = await getDocs(q);
      const data = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      data.sort((a, b) => b.creadoEn?.toMillis() - a.creadoEn?.toMillis());
      setRatings(data);
      setLiveCount(data.length);
      setPresencia(calcularPresencia(data));
      return data;
    } catch (e) {
      console.error(e);
      return [];
    }
  }, []);

  // Pintar heatmap + marcadores de ratings en el mapa
  const pintarRatings = useCallback(async (data) => {
    if (!mapInstance.current || !data || data.length === 0) return;

    try {
      await window.google.maps.importLibrary("visualization");
      const { AdvancedMarkerElement } = await window.google.maps.importLibrary("marker");
      const { InfoWindow } = await window.google.maps.importLibrary("maps");

      if (!infowindowRef.current) {
        infowindowRef.current = new InfoWindow();
      }

      // Limpiar heatmap y marcadores previos de ratings
      if (heatmapRef.current) heatmapRef.current.setMap(null);
      ratingMarcadoresRef.current.forEach(m => m.map = null);
      ratingMarcadoresRef.current = [];

      // Solo ratings que tienen coordenadas guardadas — agrupar por placeId
      const byPlace = {};
      data.forEach(r => {
        if (!r.lat || !r.lng) return;
        if (!byPlace[r.placeId]) byPlace[r.placeId] = { ...r, suma: r.promedio, count: 1 };
        else {
          byPlace[r.placeId].suma += r.promedio;
          byPlace[r.placeId].count++;
        }
      });
      const aquiAhora = calcularPresencia(data);
      const places = Object.values(byPlace).map(p => ({
        ...p,
        promedio: p.suma / p.count,
        aqui: aquiAhora[p.placeId] || 0,
      }));

      // Heatmap — peso = promedio (1-5)
      const heatmapData = places.map(r => ({
        location: new window.google.maps.LatLng(r.lat, r.lng),
        weight: r.promedio * (1 + Math.min(r.aqui, 20) / 10), // más gente aquí = más calor
      }));

      heatmapRef.current = new window.google.maps.visualization.HeatmapLayer({
        data: heatmapData,
        map: mapInstance.current,
        radius: 60,
        opacity: 0.85,
        gradient: [
          'rgba(0,0,0,0)',
          'rgba(80,80,200,0.4)',    // Apagao — azul apagado
          'rgba(100,120,200,0.6)',  // Flojo
          'rgba(100,160,255,0.7)', // Tibio — azul claro
          'rgba(255,140,66,0.85)', // Prendío — naranja
          'rgba(245,200,66,1)',    // Encendío — dorado
        ],
      });

      // Marcadores encima del heatmap con nivel y nombre
      places.forEach(r => {
        const nivel = r.promedio >= 4.5 ? 'Encendío' : r.promedio >= 3.5 ? 'Prendío' : r.promedio >= 2.5 ? 'Tibio' : r.promedio >= 1.5 ? 'Flojo' : 'Apagao';
        const color = NIVEL_COLORS[nivel] || '#F5C842';

        const pin = document.createElement('div');
        pin.style.cssText = `
          display:flex; flex-direction:column; align-items:center; gap:2px; cursor:pointer;
        `;
        pin.innerHTML = `
          <div style="
            background:${color}; color:#0a0a0a; font-weight:700; font-size:11px;
            padding:4px 8px; border-radius:20px; white-space:nowrap;
            box-shadow:0 2px 8px rgba(0,0,0,0.5); letter-spacing:0.02em;
            font-family:'DM Sans',sans-serif;
          ">${r.promedio.toFixed(1)} ${nivel}${r.aqui > 0 ? ` · ${r.aqui} aquí` : ''}</div>
          <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${color};"></div>
        `;

        const marker = new AdvancedMarkerElement({
          map: mapInstance.current,
          position: { lat: r.lat, lng: r.lng },
          content: pin,
          title: r.placeName,
        });

        marker.addListener('gmp-click', () => {
          const tipoLabel = r.tipoLugar === 'barra' ? '🍺 Barra' : r.tipoLugar === 'disco' ? '🪩 Disco' : r.tipoLugar === 'chinchorro' ? '🍗 Chinchorro' : r.tipoLugar === 'musica_en_vivo' ? '🎵 Música en vivo' : r.tipoLugar === 'restaurante' ? '🍽️ Restaurante' : '🎉 Evento';
          infowindowRef.current.setContent(`
            <div style="font-family:'DM Sans',sans-serif;padding:8px 10px;min-width:140px;">
              <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${r.placeName}</div>
              <div style="font-size:12px;color:#666;margin-bottom:6px;">${tipoLabel}</div>
              <div style="font-size:13px;font-weight:600;color:${color};">${nivel} · ${r.promedio.toFixed(1)}</div>
              ${r.aqui > 0 ? `<div style="font-size:12px;font-weight:600;color:#333;margin-top:4px;">${r.aqui} ${r.aqui === 1 ? 'persona' : 'personas'} aquí ahora</div>` : ''}
              ${r.count > 1 ? `<div style="font-size:11px;color:#999;margin-top:2px;">${r.count} ratings</div>` : ''}
            </div>
          `);
          infowindowRef.current.open(mapInstance.current, marker);
        });

        ratingMarcadoresRef.current.push(marker);
      });

    } catch (e) {
      console.error('Error pintando ratings:', e);
    }
  }, []);

  useEffect(() => {
    cargarRatings(zona.label).then(data => {
      if (mapInstance.current) pintarRatings(data);
    });
  }, [zonaIdx, cargarRatings, pintarRatings]);

  // Places API (New) — marcadores de lugares de Google
  const buscarLugares = async (lat, lng, tipo) => {
    if (!mapInstance.current) return;

    marcadoresRef.current.forEach(m => m.map = null);
    marcadoresRef.current = [];

    try {
      const { Place, SearchNearbyRankPreference } = await window.google.maps.importLibrary("places");
      const { AdvancedMarkerElement } = await window.google.maps.importLibrary("marker");

      const tipoMap = {
        bar: ['bar'],
        night_club: ['night_club'],
        chinchorro: ['restaurant', 'bar'],
      };

      let places = [];
      if (tipo === 'chinchorro') {
        const { places: p } = await Place.searchByText({
          textQuery: 'chinchorro Puerto Rico',
          fields: ["id", "displayName", "location"],
          locationBias: { center: { lat, lng }, radius: 5000 },
          maxResultCount: 20,
        });
        places = p || [];
      } else {
        const { places: p } = await Place.searchNearby({
          fields: ["id", "displayName", "location"],
          locationRestriction: { center: { lat, lng }, radius: 5000 },
          includedTypes: tipoMap[tipo] || ['bar'],
          rankPreference: SearchNearbyRankPreference.POPULARITY,
          maxResultCount: 20,
        });
        places = p || [];
      }

      const { InfoWindow } = await window.google.maps.importLibrary("maps");
      if (!infowindowRef.current) {
        infowindowRef.current = new InfoWindow();
      }

      places.forEach(place => {
        if (!place.location) return;

        const pin = document.createElement('div');
        pin.style.cssText = 'width:10px;height:10px;border-radius:50%;background:#F5C842;border:2px solid #ff7b00;cursor:pointer;opacity:0.6;';

        const marker = new AdvancedMarkerElement({
          map: mapInstance.current,
          position: place.location,
          content: pin,
          title: place.displayName,
        });

        marker.addListener('gmp-click', () => {
          infowindowRef.current.setContent(`<div style="color:#000;font-weight:bold;padding:6px 8px;font-family:'DM Sans',sans-serif;font-size:13px;">${place.displayName}</div>`);
          infowindowRef.current.open(mapInstance.current, marker);
        });

        marcadoresRef.current.push(marker);
      });
    } catch (e) {
      console.error('Error buscando lugares:', e);
    }
  };

  const initMap = useCallback(async (lat, lng, zoom) => {
    if (!mapRef.current) return;
    try {
      const { Map } = await window.google.maps.importLibrary("maps");
      mapInstance.current = new Map(mapRef.current, {
        zoom: zoom || 12,
        center: { lat, lng },
        disableDefaultUI: true,
        zoomControl: !preview,
        mapId: 'f3be4cef76fa04d2f1a89b80',
      });

      if (!preview) {
        buscarLugares(lat, lng, 'bar');
        // Cargar y pintar ratings después de que el mapa esté listo
        cargarRatings(zona.label).then(data => pintarRatings(data));
      }
    } catch (e) {
      console.error('Error iniciando mapa:', e);
    }
  }, [preview]);

  useEffect(() => {
    const tryInit = () => {
      if (preview) { initMap(18.2208, -66.5901, 9); return; }
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => initMap(pos.coords.latitude, pos.coords.longitude, 13),
          () => initMap(zona.lat, zona.lng, zona.zoom)
        );
      } else {
        initMap(zona.lat, zona.lng, zona.zoom);
      }
    };

    if (window.google?.maps?.importLibrary) {
      tryInit();
    } else {
      const interval = setInterval(() => {
        if (window.google?.maps?.importLibrary) {
          clearInterval(interval);
          tryInit();
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, []);

  const cambiarZona = (idx) => {
    setZonaIdx(idx);
    const z = ZONAS[idx];
    if (mapInstance.current) {
      mapInstance.current.setCenter({ lat: z.lat, lng: z.lng });
      mapInstance.current.setZoom(z.zoom);
      buscarLugares(z.lat, z.lng, filtro);
    }
  };

  const cambiarFiltro = (tipo) => {
    setFiltro(tipo);
    if (mapInstance.current) {
      const c = mapInstance.current.getCenter();
      buscarLugares(c.lat(), c.lng(), tipo);
    }
  };

  if (preview) {
    return (
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: '16px', overflow: 'hidden', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '24px', letterSpacing: '0.06em', color: 'var(--gold)' }}>ENCENDI'O</span>
          <span style={{ fontSize: '13px', color: 'var(--soft)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', background: '#ff3b30', borderRadius: '50%', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
            En vivo · PR
          </span>
        </div>
        <div ref={mapRef} style={{ width: '100%', height: '500px', background: '#111' }} />
      </div>
    );
  }

  return (
    <>
      {showRating && (
        <Rating
          onClose={() => setShowRating(false)}
          onSubmitted={() => {
            setShowRating(false);
            cargarRatings(zona.label).then(data => pintarRatings(data));
          }}
        />
      )}

      <div style={{ width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
        <div className="map-ui-card">
          <div className="map-ui-header">
            <div className="map-ui-title">ENCENDI'O</div>
            <div className="map-ui-status">
              <span className="pulse-dot" />
              En vivo · PR
            </div>
          </div>

          <div className="map-ui-filters">
            <select className="zone-select" value={zonaIdx} onChange={e => cambiarZona(Number(e.target.value))}>
              {ZONAS.map((z, i) => <option key={z.label} value={i}>{z.label}</option>)}
            </select>
            {['bar', 'night_club', 'chinchorro'].map(tipo => (
              <button key={tipo} className={`pill ${filtro === tipo ? 'active' : ''}`} onClick={() => cambiarFiltro(tipo)}>
                {tipo === 'bar' ? 'Barras' : tipo === 'night_club' ? 'Disco' : 'Chinchorros'}
              </button>
            ))}
          </div>

          <div ref={mapRef} style={{ width: '100%', height: '500px', background: '#111' }} />

          <div className="map-ui-footer" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="stat-box">
              <div className="stat-num">{liveCount}</div>
              <div className="stat-label">PUNTOS ENCENDI'OS AHORA</div>
            </div>
            <button onClick={() => setShowRating(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--gold)', color: '#0a0a0a', border: 'none', borderRadius: '6px', padding: '10px 20px', fontSize: '13px', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-body)', letterSpacing: '0.04em' }}>
              🔥 Encender punto
            </button>
          </div>
        </div>

        <div style={{ marginTop: '24px', background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', letterSpacing: '0.04em', color: 'var(--text)' }}>Lugares calificados</div>
              <div style={{ fontSize: '12px', color: 'var(--soft)', marginTop: '2px' }}>{zona.label} · Últimas 6 horas</div>
            </div>
            <button onClick={() => cargarRatings(zona.label).then(data => pintarRatings(data))}
              style={{ background: 'none', border: '1px solid var(--border2)', borderRadius: '4px', color: 'var(--soft)', padding: '6px 12px', fontSize: '12px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              ↻ Actualizar
            </button>
          </div>

          {ratings.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--muted)', fontSize: '14px' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔥</div>
              No hay ratings activos en {zona.label}.<br />
              <span style={{ color: 'var(--soft)' }}>¡Sé el primero en encender un punto!</span>
            </div>
          ) : (
            <div>
              {ratings.map((r, i) => (
                <div key={r.id} style={{ padding: '16px 24px', borderBottom: i < ratings.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                  <div style={{ flexShrink: 0, width: '80px', textAlign: 'center', paddingTop: '2px' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', letterSpacing: '0.04em', color: NIVEL_COLORS[r.nivel] || 'var(--gold)' }}>{r.nivel}</div>
                    <div style={{ fontSize: '22px', fontFamily: 'var(--font-display)', color: NIVEL_COLORS[r.nivel] || 'var(--gold)', lineHeight: 1 }}>{r.promedio?.toFixed(1)}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text)' }}>{r.placeName}</span>
                      {presencia[r.placeId] > 0 && (
                        <span style={{ fontSize: '11px', fontWeight: 600, color: '#0a0a0a', background: 'var(--gold)', borderRadius: '20px', padding: '2px 10px' }}>
                          {presencia[r.placeId]} aquí ahora
                        </span>
                      )}
                      {r.tipoLugar && (
                        <span style={{ fontSize: '11px', color: 'var(--soft)', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '20px', padding: '2px 10px' }}>
                          {r.tipoLugar === 'barra' ? '🍺 Barra' : r.tipoLugar === 'disco' ? '🪩 Disco' : r.tipoLugar === 'chinchorro' ? '🍗 Chinchorro' : r.tipoLugar === 'musica_en_vivo' ? '🎵 Música en vivo' : r.tipoLugar === 'restaurante' ? '🍽️ Restaurante' : '🎉 Evento'}
                        </span>
                      )}
                      <span style={{ fontSize: '11px', color: 'var(--muted)' }}>{tiempoAtras(r.creadoEn)}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {['ambiente', 'espacio', 'musica', 'parking', 'precios', 'servicio'].map(cat => r[cat] && (
                        <span key={cat} style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '20px', background: 'rgba(245,200,66,0.06)', border: '1px solid rgba(245,200,66,0.15)', color: 'var(--soft)' }}>
                          {cat === 'ambiente' ? 'Ambiente' : cat === 'espacio' ? 'Espacio' : cat === 'musica' ? 'Música' : cat === 'parking' ? 'Parking' : cat === 'precios' ? 'Precios' : 'Servicio'}: {NIVELES[r[cat]]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default MapComponent;