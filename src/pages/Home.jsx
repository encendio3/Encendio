import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import MapComponent from '../components/MapComponent';

const Home = () => {
  const { currentUser, logout, loading } = useAuth();
  const [userProfile, setUserProfile] = useState(null);
  const videoRef = useRef(null);
  const soundBtnRef = useRef(null);

  useEffect(() => {
    if (currentUser?.uid) {
      const fetchProfile = async () => {
        try {
          const snap = await getDoc(doc(db, 'usuarios', currentUser.uid));
          if (snap.exists()) setUserProfile(snap.data());
          else setUserProfile({ perfilCompleto: false });
        } catch (err) { console.error(err); }
      };
      fetchProfile();
    }
  }, [currentUser]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) video.play().catch(() => {});
        else { video.pause(); video.muted = true; if (soundBtnRef.current) soundBtnRef.current.textContent = '🔇'; }
      });
    }, { threshold: 0.3 });
    observer.observe(video.parentElement);
    return () => observer.disconnect();
  }, []);

  const toggleSound = () => {
    const video = videoRef.current;
    const btn = soundBtnRef.current;
    if (!video || !btn) return;
    video.muted = !video.muted;
    btn.textContent = video.muted ? '🔇' : '🔊';
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '28px', letterSpacing: '0.1em' }}>
        ENCENDI'O
      </div>
    );
  }

  // ─── VISTA PÚBLICA ──────────────────────────────────────────────────────────
  if (!currentUser) {
    return (
      <div style={{ background: 'var(--black)', color: 'var(--text)', overflowX: 'hidden' }}>

        {/* NAV */}
        <nav>
          <span className="nav-logo">ENCENDI'O</span>
          <div className="nav-right">
            <a href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer" className="nav-ig">@encendi.o</a>
            <a href="/auth?mode=signup" className="nav-auth" style={{ marginRight: '8px', background: 'transparent', color: 'var(--gold)', border: '1px solid rgba(245,200,66,0.4)' }}>Crear cuenta</a>
            <a href="/auth" className="nav-auth">Entrar</a>
          </div>
        </nav>

        {/* HERO */}
        <div className="hero">
          <div className="hero-bg" />
          <div className="hero-grid" />
          <div className="hero-content">
            <div className="hero-eyebrow">Puerto Rico · Experiencias curadas</div>
            <h1 className="hero-h1">Encuentra<br /><span>tu gente</span></h1>
            <p className="hero-sub">No es una fiesta. Es una experiencia diseñada para que conectes con personas nuevas.</p>
            <a href="#mapa" className="hero-cta">Ver qué está pasando</a>
          </div>
        </div>

        {/* MAPA CON BLUR */}
        <div id="mapa" style={{ padding: '60px var(--content-pad)', display: 'flex', justifyContent: 'center', background: 'var(--black)', borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: '100%', maxWidth: '1000px', position: 'relative', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>
            {/* Mapa detrás con blur */}
            <div style={{ filter: 'blur(6px)', pointerEvents: 'none', userSelect: 'none' }}>
              <MapComponent preview />
            </div>
            {/* Overlay con CTA */}
            <div style={{
              position: 'absolute', inset: 0,
              background: 'rgba(10,10,10,0.72)',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', padding: '32px'
            }}>
              <div style={{ fontSize: '40px', marginBottom: '16px' }}>🔥</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 5vw, 48px)', letterSpacing: '0.04em', color: 'var(--text)', marginBottom: '12px', lineHeight: 1 }}>
                Vamos a encender<br /><span style={{ color: 'var(--gold)' }}>el mapa</span>
              </div>
              <p style={{ fontSize: '15px', color: 'var(--soft)', maxWidth: '360px', lineHeight: 1.6, marginBottom: '28px', fontWeight: 300 }}>
                Regístrate para ver qué está pasando en Puerto Rico ahora mismo.
              </p>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <a href="/auth?mode=signup" style={{ display: 'inline-block', background: 'var(--gold)', color: '#0a0a0a', fontSize: '14px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '13px 32px', borderRadius: '2px', textDecoration: 'none' }}>
                  Crear cuenta gratis
                </a>
                <a href="/auth" style={{ display: 'inline-block', background: 'transparent', color: 'var(--text)', fontSize: '14px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '13px 32px', borderRadius: '2px', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.2)' }}>
                  Ya tengo cuenta
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* VIDEO */}
        <div className="vivelo-section">
          <div className="vivelo-video-wrap">
            <video ref={videoRef} muted loop playsInline autoPlay>
              <source src="/Video.mp4" type="video/mp4" />
            </video>
            <button ref={soundBtnRef} onClick={toggleSound} className="sound-btn muted">🔇</button>
            <div className="vivelo-overlay">
              <div className="vivelo-eyebrow">Recap</div>
              <div className="vivelo-title">Vívelo antes<br />de vivirlo</div>
              <a href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer" className="vivelo-btn">
                📷 Ver más en @encendi.o
              </a>
            </div>
          </div>
        </div>

        {/* ÚNETE */}
        <div className="join-section" id="comunidad">
          <div className="join-eyebrow">Comunidad</div>
          <h2 className="join-title">Encuentra<br /><span>tu gente</span></h2>
          <p className="join-sub">Regístrate para encender el mapa, conectar con personas nuevas y ser el primero en enterarte de lo que viene.</p>
          <a href="/auth?mode=signup" className="join-cta">Crear mi cuenta</a>
          <div className="join-note">¿Ya tienes cuenta? <a href="/auth" style={{ color: 'var(--soft)', textDecoration: 'underline' }}>Entra aquí</a></div>
        </div>

        {/* FOOTER */}
        <footer>
          <div className="footer-logo">ENCENDI'O</div>
          <div className="footer-right">
            <div className="footer-tagline">Más que música: momentos que se quedan.</div>
            <a href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer" className="footer-ig">@encendi.o</a>
          </div>
        </footer>
      </div>
    );
  }

  // ─── PERFIL INCOMPLETO ─────────────────────────────────────────────────────
  if (!userProfile || !userProfile.perfilCompleto) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="wrap" style={{ textAlign: 'center', padding: '48px 32px' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>✦</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', letterSpacing: '0.04em', color: 'var(--gold)', marginBottom: '12px' }}>CASI LISTO</div>
          <p style={{ fontSize: '14px', color: 'var(--soft)', lineHeight: 1.7, marginBottom: '32px' }}>
            Completa tu perfil para encender el mapa y conectar con tu gente.
          </p>
          <a href="/mision" className="s-btn">Completar mi perfil →</a>
          <div style={{ marginTop: '16px' }}>
            <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '13px', cursor: 'pointer' }}>Cerrar sesión</button>
          </div>
        </div>
      </div>
    );
  }

  // ─── USUARIO LOGUEADO CON PERFIL COMPLETO ─────────────────────────────────
  return (
    <div style={{ background: 'var(--black)', color: 'var(--text)', minHeight: '100vh' }}>
      <nav>
        <span className="nav-logo">ENCENDI'O</span>
        <div className="nav-right">
          <button onClick={logout} style={{ fontSize: '13px', color: 'var(--soft)', background: 'none', border: '1px solid var(--border2)', padding: '7px 16px', borderRadius: '2px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
            Salir
          </button>
        </div>
      </nav>
      {/* MAPA CENTRADO */}
      <div style={{ padding: '40px var(--content-pad)', display: 'flex', justifyContent: 'center' }}>
        <MapComponent />
      </div>
    </div>
  );
};

export default Home;