import React, { useEffect, useRef, useState } from 'react';

const MapComponent = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const serviceRef = useRef(null);
  const infowindowRef = useRef(null);
  const marcadoresRef = useRef([]);
  const [filtro, setFiltro] = useState('bar');
  const [liveCount, setLiveCount] = useState(0);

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

  const buscarLugares = (lat, lng, tipo) => {
    if (!serviceRef.current || !mapInstance.current) return;
    const latLng = new window.google.maps.LatLng(lat, lng);
    const req = tipo === 'chinchorro'
      ? { location: latLng, radius: '5000', openNow: true, keyword: 'chinchorro' }
      : { location: latLng, radius: '5000', openNow: true, type: tipo };

    serviceRef.current.nearbySearch(req, (results, status) => {
      marcadoresRef.current.forEach(m => m.setMap(null));
      marcadoresRef.current = [];
      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        setLiveCount(results.length);
        results.forEach(place => {
          if (!place.geometry?.location) return;
          const marker = new window.google.maps.Marker({
            map: mapInstance.current,
            position: place.geometry.location,
            title: place.name,
            icon: { path: window.google.maps.SymbolPath.CIRCLE, fillColor: '#F5C842', fillOpacity: 0.85, strokeColor: '#ff7b00', strokeWeight: 2, scale: 8 }
          });
          window.google.maps.event.addListener(marker, 'click', () => {
            infowindowRef.current.setContent(`<div style="color:#000;font-weight:bold;padding:5px;font-family:'DM Sans',sans-serif;">${place.name}</div>`);
            infowindowRef.current.open(mapInstance.current, marker);
          });
          marcadoresRef.current.push(marker);
        });
      } else {
        setLiveCount(0);
      }
    });
  };

  const initMap = (lat = 18.4450, lng = -66.0650) => {
    if (!window.google || !mapRef.current) return;
    mapInstance.current = new window.google.maps.Map(mapRef.current, {
      zoom: 12, center: { lat, lng }, styles: darkStyle, disableDefaultUI: true, zoomControl: true
    });
    infowindowRef.current = new window.google.maps.InfoWindow();
    serviceRef.current = new window.google.maps.places.PlacesService(mapInstance.current);
    buscarLugares(lat, lng, 'bar');
  };

  useEffect(() => {
    const tryInit = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => initMap(pos.coords.latitude, pos.coords.longitude),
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
    mapInstance.current.setCenter({ lat: zona.lat, lng: zona.lng });
    mapInstance.current.setZoom(zona.zoom);
    buscarLugares(zona.lat, zona.lng, filtro);
  };

  const cambiarFiltro = (tipo) => {
    setFiltro(tipo);
    if (mapInstance.current) {
      const c = mapInstance.current.getCenter();
      buscarLugares(c.lat(), c.lng(), tipo);
    }
  };

  return (
    <div className="map-ui-card">
      {/* HEADER */}
      <div className="map-ui-header">
        <div className="map-ui-title">ENCENDI'O</div>
        <div className="map-ui-status">
          <span className="pulse-dot" />
          En vivo · PR
        </div>
      </div>

      {/* FILTROS */}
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

      {/* MAPA */}
      <div ref={mapRef} style={{ width: '100%', height: '500px', background: '#111' }} />

      {/* FOOTER */}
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