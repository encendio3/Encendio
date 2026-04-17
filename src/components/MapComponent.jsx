import React, { useEffect, useRef } from 'react';

const MapComponent = () => {
  const mapRef = useRef(null);

  useEffect(() => {
    const initMap = () => {
      if (window.google && mapRef.current) {
        new window.google.maps.Map(mapRef.current, {
          center: { lat: 18.2208, lng: -66.5901 }, // Centrado en Puerto Rico
          zoom: 9,
          backgroundColor: '#121212',
          disableDefaultUI: true, // Quita los controles feos de Google para que se vea limpio
          styles: [
            { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
            { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
            { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
            {
              featureType: 'water',
              elementType: 'geometry',
              stylers: [{ color: '#17263c' }]
            }
          ]
        });
      }
    };

    // Si Google Maps no ha cargado, inyectamos el script con TU llave
    if (!window.google) {
      const script = document.createElement('script');
      // Usando la llave exacta de tu captura de Google Cloud
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }
  }, []);

  return (
    <div 
      ref={mapRef} 
      style={{ width: '100%', height: '100vh', minHeight: '100%' }} 
      className="bg-[#121212]"
    />
  );
};

export default MapComponent;