import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../config/firebase';

export default function Home() {
  const mapRef = useRef(null);
  const navigate = useNavigate();
  const videoRef = useRef(null);
  
  const [liveCount, setLiveCount] = useState(0);
  const [filtroActual, setFiltroActual] = useState('bar');
  const [isMuted, setIsMuted] = useState(true);
  
  // === NUEVO ESTADO PARA EL USUARIO ===
  const [user, setUser] = useState(null);

  const googleMap = useRef(null);
  const placesService = useRef(null);
  const infoWindow = useRef(null);
  const markers = useRef([]);

  useEffect(() => {
    // === ESCUCHAR SI EL USUARIO ESTÁ LOGUEADO ===
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    const videoObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          videoRef.current?.play().catch(() => {});
        } else {
          videoRef.current?.pause();
          setIsMuted(true);
        }
      });
    }, { threshold: 0.3 });

    if (videoRef.current) videoObserver.observe(videoRef.current);

    const darkStyle = [
      {elementType: "geometry", stylers: [{color: "#242f3e"}]},
      {elementType: "labels.text.stroke", stylers: [{color: "#242f3e"}]},
      {elementType: "labels.text.fill", stylers: [{color: "#746855"}]},
      {featureType: "water", elementType: "geometry", stylers: [{color: "#17263c"}]},
      {featureType: "road", elementType: "geometry", stylers: [{color: "#38414e"}]}
    ];

    const initMapDefault = () => {
      const center = { lat: 18.4450, lng: -66.0650 };
      googleMap.current = new window.google.maps.Map(mapRef.current, {
        zoom: 12, center, styles: darkStyle, disableDefaultUI: true, zoomControl: true
      });
      infoWindow.current = new window.google.maps.InfoWindow();
      placesService.current = new window.google.maps.places.PlacesService(googleMap.current);
      buscarLugares(center.lat, center.lng, 'bar');
    };

    const checkGoogle = setInterval(() => {
      if (window.google) {
        clearInterval(checkGoogle);
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(pos => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            googleMap.current = new window.google.maps.Map(mapRef.current, {
              zoom: 13, center: {lat, lng}, styles: darkStyle, disableDefaultUI: true, zoomControl: true
            });
            infoWindow.current = new window.google.maps.InfoWindow();
            placesService.current = new window.google.maps.places.PlacesService(googleMap.current);
            buscarLugares(lat, lng, 'bar');
          }, () => initMapDefault());
        } else {
          initMapDefault();
        }
      }
    }, 500);

    return () => {
      videoObserver.disconnect();
      clearInterval(checkGoogle);
      unsubscribeAuth(); // Limpiamos el listener
    };
  }, []);

  const buscarLugares = (lat, lng, filtro) => {
    if (!placesService.current) return;
    const latLng = new window.google.maps.LatLng(lat, lng);
    let req = { location: latLng, radius: '5000', openNow: true };
    if (filtro === 'chinchorro') { req.keyword = 'chinchorro'; } else { req.type = filtro; }
    placesService.current.nearbySearch(req, (results, status) => {
      limpiarMarcadores();
      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        setLiveCount(results.length);
        results.forEach(crearMarcador);
      } else { setLiveCount(0); }
    });
  };

  const crearMarcador = (place) => {
    if (!place.geometry || !place.geometry.location) return;
    const marker = new window.google.maps.Marker({
      map: googleMap.current, position: place.geometry.location, title: place.name,
      icon: { path: window.google.maps.SymbolPath.CIRCLE, fillColor: "#F5C842", fillOpacity: 0.8, strokeColor: "#ff7b00", strokeWeight: 2, scale: 8 }
    });
    window.google.maps.event.addListener(marker, "click", () => {
      infoWindow.current.setContent(`<div style="color:#000;font-weight:bold;padding:5px;font-family:DM Sans,sans-serif;">${place.name}</div>`);
      infoWindow.current.open(googleMap.current, marker);
    });
    markers.current.push(marker);
  };

  const limpiarMarcadores = () => { markers.current.forEach(m => m.setMap(null)); markers.current = []; };

  const cambiarZona = (e) => {
    if (!googleMap.current) return;
    const vals = e.target.value.split(',');
    const lat = parseFloat(vals[0]), lng = parseFloat(vals[1]), zoom = parseInt(vals[2]);
    googleMap.current.setCenter({ lat, lng }); googleMap.current.setZoom(zoom);
    buscarLugares(lat, lng, filtroActual);
  };

  const cambiarFiltro = (f) => {
    setFiltroActual(f);
    if (googleMap.current) { const c = googleMap.current.getCenter(); buscarLugares(c.lat(), c.lng(), f); }
  };

  const toggleSound = () => {
    if (videoRef.current) { videoRef.current.muted = !isMuted; setIsMuted(!isMuted); }
  };

  // === FUNCIÓN PARA CERRAR SESIÓN ===
  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <>
      <nav>
        <Link className="nav-logo" to="/">ENCENDI'O</Link>
        <div className="nav-right">
          <a className="nav-ig" href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer">@encendi.o</a>
          
          {/* LÓGICA INTELIGENTE DEL BOTÓN */}
          {user ? (
            <button onClick={handleLogout} style={{ background: 'transparent', color: 'var(--soft)', border: '1px solid var(--border)', padding: '8px 18px', borderRadius: '4px', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '13px', transition: 'all 0.2s' }} onMouseOver={e => e.target.style.color = '#e24b4a'} onMouseOut={e => e.target.style.color = 'var(--soft)'}>
              Salir
            </button>
          ) : (
            <Link className="nav-auth" to="/auth">Entrar</Link>
          )}

        </div>
      </nav>

      <div className="hero">
        <div className="hero-bg"></div><div class="hero-grid"></div>
        <div className="hero-content">
          <div className="hero-eyebrow">Puerto Rico · Experiencias curadas</div>
          <h1 className="hero-h1">Encuentra<br /><span>tu gente</span></h1>
          <p className="hero-sub">No es una fiesta. Es una experiencia diseñada para que conectes con personas nuevas.</p>
          <button className="hero-cta" onClick={() => mapRef.current?.scrollIntoView({ behavior: 'smooth' })}>Ver qué está pasando</button>
        </div>
      </div>
<div id="live-map-section" ref={mapRef}></div>
{/* SECCIÓN DEL MAPA CON BLOQUEO */}
<div 
  id="live-map-section" 
  ref={mapRef} 
  style={{ position: 'relative', width: '100%', minHeight: '500px', marginTop: '20px' }}
>
  {/* EL MAPA (Se ve borroso si no hay usuario) */}
  <div style={{
    width: '100%',
    height: '100%',
    filter: !user ? 'blur(12px) grayscale(50%)' : 'none',
    pointerEvents: !user ? 'none' : 'auto',
    transition: 'filter 0.5s ease'
  }}>
    <div id="google-map" style={{ height: '500px', width: '100%', borderRadius: '15px' }}></div>
  </div>

  {/* CUADRO DE "ENCENDER EL MAPA" (Solo aparece si no hay sesión) */}
  {!user && (
    <div style={{
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 30,
      width: '90%',
      maxWidth: '400px',
      textAlign: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.9)', 
      padding: '40px 20px',
      borderRadius: '24px',
      border: '2px solid #facc15', // Borde amarillo neón
      boxShadow: '0 0 40px rgba(250, 204, 21, 0.4)', // Resplandor amarillo
      backdropFilter: 'blur(10px)'
    }}>
      <h2 style={{ color: '#fff', fontSize: '28px', fontWeight: '900', marginBottom: '10px' }}>
        ¿ESTÁ APAGAO? 🧊
      </h2>
      <p style={{ color: '#ccc', marginBottom: '30px', fontSize: '16px' }}>
        El movimiento real de la isla está aquí. Únete para ver los puntos activos ahora mismo.
      </p>
      
      <button 
        onClick={() => navigate('/auth')}
        style={{ 
          width: '100%', 
          padding: '20px', 
          fontSize: '20px', 
          backgroundColor: '#facc15', 
          color: '#000', 
          fontWeight: '900',
          border: 'none',
          borderRadius: '12px',
          cursor: 'pointer',
          textTransform: 'uppercase',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px'
        }}
      >
        <span>¡VAMOS A ENCENDER EL MAPA!</span>
        <span style={{ fontSize: '24px' }}>🔥</span>
      </button>
    </div>
  )}
</div>

      <div className="vivelo-section">
        <div className="vivelo-video-wrap">
          <video ref={videoRef} muted loop playsInline autoPlay><source src="/Video.mp4" type="video/mp4" /></video>
          <button className={`sound-btn ${isMuted ? 'muted' : ''}`} onClick={toggleSound}>{isMuted ? '🔇' : '🔊'}</button>
          <div className="vivelo-overlay">
            <div className="vivelo-eyebrow">Recap</div>
            <div className="vivelo-title">Vívelo antes<br />de vivirlo</div>
            <a className="vivelo-btn" href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer"><span>📷</span> Ver más en @encendi.o</a>
          </div>
        </div>
      </div>

      <div className="join-section">
        <div className="join-eyebrow">Comunidad</div>
        <h2 className="join-title">Encuentra<br /><span>tu gente</span></h2>
        <p className="join-sub">Regístrate para encender el mapa, conectar con personas nuevas y ser el primero en enterarte de lo que viene.</p>
        
        {/* LÓGICA INTELIGENTE EN EL FOOTER */}
        {!user && (
          <>
            <Link className="join-cta" to="/auth">Crear mi cuenta</Link>
            <div className="join-note">Ya tienes cuenta? <Link to="/auth" style={{color: 'var(--soft)', textDecoration: 'underline'}}>Entra aquí</Link></div>
          </>
        )}
      </div>

      <footer>
        <div className="footer-logo">ENCENDI'O</div>
        <div className="footer-right">
          <div className="footer-tagline">Más que música: momentos que se quedan.</div>
          <a className="footer-ig" href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer">@encendi.o</a>
        </div>
      </footer>
    </>
  );
}