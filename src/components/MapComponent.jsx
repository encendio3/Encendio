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

const MapComponent = ({ preview = false }) => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const infowindowRef = useRef(null);
  const marcadoresRef = useRef([]);
  const [filtro, setFiltro] = useState('bar');
  const [zonaIdx, setZonaIdx] = useState(1);
  const [liveCount, setLiveCount] = useState(0);
  const [ratings, setRatings] = useState([]);
  const [showRating, setShowRating] = useState(false);

  const zona = ZONAS[zonaIdx];

  const darkStyle = [
    { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  ];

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
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    cargarRatings(zona.label);
  }, [zonaIdx, cargarRatings]);

  // ✅ Places API (New) — nearbySearch
  const buscarLugares = async (lat, lng, tipo) => {
    if (!mapInstance.current) return;

    marcadoresRef.current.forEach(m => m.setMap(null));
    marcadoresRef.current = [];

    try {
      const { Place, SearchNearbyRankPreference } = await window.google.maps.importLibrary("places");
      const { AdvancedMarkerElement } = await window.google.maps.importLibrary("marker");

      const tipoMap = {
        bar: ['bar'],
        night_club: ['night_club'],
        chinchorro: ['restaurant', 'bar'],
      };

      const request = {
        fields: ["id", "displayName", "location"],
        locationRestriction: {
          center: { lat, lng },
          radius: 5000,
        },
        includedTypes: tipoMap[tipo] || ['bar'],
        rankPreference: SearchNearbyRankPreference.POPULARITY,
        maxResultCount: 20,
      };

      // chinchorro: buscar por keyword via textSearch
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
        const { places: p } = await Place.searchNearby(request);
        places = p || [];
      }

      const { InfoWindow } = await window.google.maps.importLibrary("maps");
      if (!infowindowRef.current) {
        infowindowRef.current = new InfoWindow();
      }

      places.forEach(place => {
        if (!place.location) return;

        const pin = document.createElement('div');
        pin.style.cssText = 'width:14px;height:14px;border-radius:50%;background:#F5C842;border:2px solid #ff7b00;cursor:pointer;';

        const marker = new AdvancedMarkerElement({
          map: mapInstance.current,
          position: place.location,
          title: place.displayName,
          content: pin,
        });

        marker.addListener('click', () => {
          infowindowRef.current.setContent(`<div style="color:#000;font-weight:bold;padding:6px 8px;font-family:'DM Sans',sans-serif;font-size:13px;">${place.displayName}</div>`);
          infowindowRef.current.open(mapInstance.current, marker);
        });

        marcadoresRef.current.push(marker);
      });
    } catch (e) {
      console.error('Error buscando lugares:', e);
    }
  };

  // ✅ initMap usando importLibrary (compatible con nuevo loader async)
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
        // POIs del mapa base se ocultan via Cloud Styling en Google Console
        // darkStyle se aplica también via Cloud Styling con mapId
      });
      if (!preview) buscarLugares(lat, lng, 'bar');
    } catch (e) {
      console.error('Error iniciando mapa:', e);
    }
  }, [preview]);

  useEffect(() => {
    const tryInit = () => {
      if (preview) {
        initMap(18.2208, -66.5901, 9);
        return;
      }
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => initMap(pos.coords.latitude, pos.coords.longitude, 13),
          () => initMap(zona.lat, zona.lng, zona.zoom)
        );
      } else {
        initMap(zona.lat, zona.lng, zona.zoom);
      }
    };

    // El nuevo loader expone importLibrary inmediatamente
    if (window.google?.maps?.importLibrary) {
      tryInit();
    } else {
      // Esperar a que cargue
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
          zona={zona.label}
          onClose={() => setShowRating(false)}
          onSubmitted={() => { setShowRating(false); cargarRatings(zona.label); }}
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
            <button onClick={() => cargarRatings(zona.label)}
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