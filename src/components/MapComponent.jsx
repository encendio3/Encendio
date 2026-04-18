import React, { useEffect, useRef, useState } from 'react';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const MapComponent = ({ preview = false }) => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const serviceRef = useRef(null);
  const infowindowRef = useRef(null);
  const marcadoresRef = useRef([]);
  const [filtro, setFiltro] = useState('bar');
  const [liveCount, setLiveCount] = useState(0);
  const [zonaActual, setZonaActual] = useState({ lat: 18.4450, lng: -66.0650, zoom: 12 });

  const zonas = [
    { label: 'Zona Metro', lat: 18.4450, lng: -66.0650, zoom: 12 },
    { label: 'Zona Sur', lat: 17.9997, lng: -66.6141, zoom: 11 },
    { label: 'Zona Oeste', lat: 18.2010, lng: -67.1396, zoom: 11 },
    { label: 'Zona Noroeste', lat: 18.4274, lng: -67.1541, zoom: 11 },
    { label: 'Zona Este', lat: 18.3360, lng: -65.6520, zoom: 11 },
    { label: 'Zona Centro', lat: 18.1000, lng: -66.4500, zoom: 11 },
  ];

  const darkStyle = [
    { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  ];

  // Obtener color del punto según rating promedio
  const getColorByRating = (avg) => {
    if (avg >= 4.5) return '#F5C842'; // Encendío - dorado
    if (avg >= 3.5) return '#ff8c42'; // Prendío - naranja
    if (avg >= 2.5) return '#64a0ff'; // Tibio - azul
    if (avg >= 1.5) return '#6478c8'; // Flojo - azul oscuro
    return '#555';                     // Apagao - gris
  };

  const buscarLugares = (lat, lng, tipo) => {
    if (!serviceRef.current || !mapInstance.current) return;
    const latLng = new window.google.maps.LatLng(lat, lng);
    const req = tipo === 'chinchorro'
      ? { location: latLng, radius: '5000', openNow: true, keyword: 'chinchorro' }
      : { location: latLng, radius: '5000', openNow: true, type: tipo };

    serviceRef.current.nearbySearch(req, async (results, status) => {
      marcadoresRef.current.forEach(m => m.setMap(null));
      marcadoresRef.current = [];

      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        setLiveCount(results.length);

        // Para cada lugar, buscar si tiene ratings en Firebase
        const hace24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

        for (const place of results) {
          if (!place.geometry?.location) continue;

          let color = 'rgba(245,200,66,0.6)';
          let scale = 7;
          let tooltipExtra = '';

          try {
            const q = query(
              collection(db, 'ratings'),
              where('placeId', '==', place.place_id),
              where('creadoEn', '>=', hace24h)
            );
            const snap = await getDocs(q);
            if (!snap.empty) {
              let total = 0, count = 0;
              snap.forEach(d => {
                const r = d.data();
                const cats = ['ambiente', 'espacio', 'musica', 'parking', 'precios', 'servicio'];
                cats.forEach(c => { if (r[c]) { total += r[c]; count++; } });
              });
              if (count > 0) {
                const avg = total / count;
                color = getColorByRating(avg);
                scale = 10;
                tooltipExtra = ` · Rating: ${avg.toFixed(1)}/5`;
              }
            }
          } catch (e) { /* sin ratings */ }

          const marker = new window.google.maps.Marker({
            map: mapInstance.current,
            position: place.geometry.location,
            title: place.name,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              fillColor: color,
              fillOpacity: 0.85,
              strokeColor: '#ff7b00',
              strokeWeight: 1.5,
              scale
            }
          });

          window.google.maps.event.addListener(marker, 'click', () => {
            infowindowRef.current.setContent(
              `<div style="color:#000;font-weight:bold;padding:6px 8px;font-family:'DM Sans',sans-serif;font-size:13px;">${place.name}${tooltipExtra}</div>`
            );
            infowindowRef.current.open(mapInstance.current, marker);
          });

          marcadoresRef.current.push(marker);
        }
      } else {
        setLiveCount(0);
      }
    });
  };

  const initMap = (lat = 18.4450, lng = -66.0650, zoom = 12) => {
    if (!window.google || !mapRef.current) return;
    mapInstance.current = new window.google.maps.Map(mapRef.current, {
      zoom, center: { lat, lng }, styles: darkStyle, disableDefaultUI: true, zoomControl: !preview
    });
    infowindowRef.current = new window.google.maps.InfoWindow();
    serviceRef.current = new window.google.maps.places.PlacesService(mapInstance.current);
    if (!preview) buscarLugares(lat, lng, 'bar');
  };

  useEffect(() => {
    const tryInit = () => {
      if (preview) { initMap(); return; }
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => initMap(pos.coords.latitude, pos.coords.longitude, 13),
          () => initMap()
        );
      } else {
        initMap();
      }
    };

    if (window.google) {
      tryInit();
    } else {
      window.__encendioMapInit = tryInit;
      if (!document.querySelector('script[data-encendio-maps]')) {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyB4W3wuGrE9uSrcXpdgmMF_gcqABZCcKJs&libraries=places&callback=__encendioMapInit`;
        script.async = true;
        script.defer = true;
        script.setAttribute('data-encendio-maps', 'true');
        document.head.appendChild(script);
      }
    }
  }, []);

  const cambiarZona = (zona) => {
    if (!mapInstance.current) return;
    setZonaActual(zona);
    mapInstance.current.setCenter({ lat: zona.lat, lng: zona.lng });
    mapInstance.current.setZoom(zona.zoom);
    buscarLugares(zona.lat, zona.lng, filtro);
  };

  const cambiarFiltro = (tipo) => {
    setFiltro(tipo);
    buscarLugares(zonaActual.lat, zonaActual.lng, tipo);
  };

  // Modo preview — solo el mapa sin controles
  if (preview) {
    return (
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: '16px', overflow: 'hidden', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '24px', letterSpacing: '0.06em', color: 'var(--gold)' }}>ENCENDI'O</span>
          <span style={{ fontSize: '13px', color: 'var(--soft)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', background: '#ff3b30', borderRadius: '50%', display: 'inline-block' }} />
            En vivo · PR
          </span>
        </div>
        <div ref={mapRef} style={{ width: '100%', height: '500px', background: '#111' }} />
      </div>
    );
  }

  return (
    <div className="map-ui-card" style={{ width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
      <div className="map-ui-header">
        <div className="map-ui-title">ENCENDI'O</div>
        <div className="map-ui-status">
          <span className="pulse-dot" />
          En vivo · PR
        </div>
      </div>

      <div className="map-ui-filters">
        <select className="zone-select" onChange={e => {
          const z = zonas.find(z => z.label === e.target.value);
          if (z) cambiarZona(z);
        }}>
          {zonas.map(z => <option key={z.label} value={z.label}>{z.label}</option>)}
        </select>
        {['bar', 'night_club', 'chinchorro'].map(tipo => (
          <button key={tipo} className={`pill ${filtro === tipo ? 'active' : ''}`} onClick={() => cambiarFiltro(tipo)}>
            {tipo === 'bar' ? 'Barras' : tipo === 'night_club' ? 'Disco' : 'Chinchorros'}
          </button>
        ))}
      </div>

      <div ref={mapRef} style={{ width: '100%', height: '500px', background: '#111' }} />

      <div className="map-ui-footer">
        <div className="stat-box">
          <div className="stat-num">{liveCount}</div>
          <div className="stat-label">PUNTOS ENCENDI'OS AHORA</div>
        </div>
      </div>
    </div>
  );
};

export default MapComponent;