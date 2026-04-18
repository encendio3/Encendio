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
          const docSnap = await getDoc(doc(db, 'usuarios', currentUser.uid));
          if (docSnap.exists()) setUserProfile(docSnap.data());
          else setUserProfile({ perfilCompleto: false });
        } catch (err) {
          console.error(err);
        }
      };
      fetchProfile();
    }
  }, [currentUser]);

  // Video intersection observer
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) video.play().catch(() => {});
          else { video.pause(); video.muted = true; if (soundBtnRef.current) { soundBtnRef.current.textContent = '🔇'; soundBtnRef.current.classList.add('muted'); } }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(video.parentElement);
    return () => observer.disconnect();
  }, []);

  const toggleSound = () => {
    const video = videoRef.current;
    const btn = soundBtnRef.current;
    if (!video || !btn) return;
    if (video.muted) { video.muted = false; btn.textContent = '🔊'; btn.classList.remove('muted'); }
    else { video.muted = true; btn.textContent = '🔇'; btn.classList.add('muted'); }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', color: '#F5C842', fontFamily: "'Bebas Neue', sans-serif", fontSize: '28px', letterSpacing: '0.1em' }}>
        ENCENDI'O
      </div>
    );
  }

  // ─── VISTA PÚBLICA (no logueado) ───────────────────────────────────────────
  if (!currentUser) {
    return (
      <div style={{ background: '#0a0a0a', color: '#f0ece4', fontFamily: "'DM Sans', sans-serif", overflowX: 'hidden' }}>
        <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />

        {/* NAV */}
        <nav style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 32px', borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)' }}>
          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '28px', letterSpacing: '0.06em', color: '#F5C842' }}>ENCENDI'O</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <a href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>@encendi.o</a>
            <a href="/auth" style={{ fontSize: '13px', color: '#0a0a0a', background: '#F5C842', padding: '8px 18px', borderRadius: '2px', fontWeight: 500, textDecoration: 'none' }}>Entrar</a>
          </div>
        </nav>

        {/* HERO */}
        <div style={{ position: 'relative', minHeight: '90vh', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '80px 32px 64px', borderBottom: '1px solid rgba(255,255,255,0.07)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 50% at 80% 20%, rgba(245,200,66,0.06) 0%, transparent 70%), radial-gradient(ellipse 40% 60% at 20% 80%, rgba(245,200,66,0.04) 0%, transparent 60%)' }} />
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(245,200,66,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(245,200,66,0.03) 1px, transparent 1px)', backgroundSize: '60px 60px', WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)', maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)' }} />
          <div style={{ position: 'relative', zIndex: 1, maxWidth: '680px' }}>
            <div style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#F5C842', marginBottom: '24px' }}>Puerto Rico · Experiencias curadas</div>
            <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(56px, 10vw, 120px)', lineHeight: 0.92, letterSpacing: '0.02em', color: '#f0ece4', marginBottom: '32px' }}>
              Encuentra<br /><span style={{ color: '#F5C842' }}>tu gente</span>
            </h1>
            <p style={{ fontSize: '17px', color: '#888', maxWidth: '480px', lineHeight: 1.7, marginBottom: '40px', fontWeight: 300 }}>
              No es una fiesta. Es una experiencia diseñada para que conectes con personas nuevas.
            </p>
            <a href="#mapa" style={{ display: 'inline-block', background: '#F5C842', color: '#0a0a0a', fontSize: '14px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '14px 36px', borderRadius: '2px', textDecoration: 'none' }}>
              Ver qué está pasando
            </a>
          </div>
        </div>

        {/* MAPA */}
        <div id="mapa" style={{ padding: '60px 32px', display: 'flex', justifyContent: 'center', background: '#0a0a0a', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ background: '#111', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', width: '100%', maxWidth: '1000px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexWrap: 'wrap', gap: '10px' }}>
              <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '24px', letterSpacing: '0.06em', color: '#F5C842' }}>ENCENDI'O</span>
              <span style={{ fontSize: '13px', color: '#888', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', background: '#ff3b30', borderRadius: '50%', boxShadow: '0 0 8px #ff3b30', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
                En vivo · PR
              </span>
            </div>
            <MapComponent />
            <div style={{ padding: '20px 24px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '28px', color: '#F5C842', lineHeight: 1 }} id="live-count">—</div>
              <div style={{ fontSize: '10px', letterSpacing: '0.1em', color: '#555', marginTop: '4px' }}>PUNTOS ENCENDI'OS AHORA</div>
            </div>
          </div>
        </div>

        {/* VIDEO */}
        <div style={{ padding: 0, borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'center', background: '#000' }}>
          <div style={{ position: 'relative', aspectRatio: '9/16', height: '100vh', maxHeight: '100vh', background: '#000', overflow: 'hidden', flexShrink: 0 }}>
            <video ref={videoRef} muted loop playsInline autoPlay style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}>
              <source src="/Video.mp4" type="video/mp4" />
            </video>
            <button ref={soundBtnRef} onClick={toggleSound} className="muted" style={{ position: 'absolute', top: '20px', right: '20px', width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.2)', color: '#f0ece4', fontSize: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backdropFilter: 'blur(8px)', zIndex: 10 }}>🔇</button>
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 50%)', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '32px' }}>
              <div style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#F5C842', marginBottom: '8px' }}>Recap</div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(32px, 5vw, 56px)', letterSpacing: '0.04em', color: '#f0ece4', marginBottom: '20px', lineHeight: 1 }}>Vívelo antes<br />de vivirlo</div>
              <a href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', background: 'transparent', color: '#f0ece4', fontSize: '13px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '12px 24px', borderRadius: '2px', border: '1px solid rgba(255,255,255,0.3)', textDecoration: 'none' }}>
                📷 Ver más en @encendi.o
              </a>
            </div>
          </div>
        </div>

        {/* ÚNETE */}
        <div style={{ padding: '88px 32px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#F5C842', marginBottom: '12px' }}>Comunidad</div>
          <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(48px, 7vw, 88px)', letterSpacing: '0.04em', lineHeight: 0.92, color: '#f0ece4', marginBottom: '24px' }}>
            Encuentra<br /><span style={{ color: '#F5C842' }}>tu gente</span>
          </h2>
          <p style={{ fontSize: '16px', color: '#888', maxWidth: '420px', lineHeight: 1.7, fontWeight: 300, marginBottom: '40px' }}>
            Regístrate para encender el mapa, conectar con personas nuevas y ser el primero en enterarte de lo que viene.
          </p>
          <a href="/auth" style={{ display: 'inline-block', background: '#F5C842', color: '#0a0a0a', fontSize: '15px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '16px 48px', borderRadius: '2px', textDecoration: 'none' }}>
            Crear mi cuenta
          </a>
          <div style={{ fontSize: '12px', color: '#555', marginTop: '16px' }}>
            ¿Ya tienes cuenta? <a href="/auth" style={{ color: '#888', textDecoration: 'underline' }}>Entra aquí</a>
          </div>
        </div>

        {/* FOOTER */}
        <footer style={{ padding: '40px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '24px', letterSpacing: '0.06em', color: '#F5C842' }}>ENCENDI'O</span>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '12px', color: '#555', fontStyle: 'italic' }}>Más que música: momentos que se quedan.</div>
            <a href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer" style={{ fontSize: '12px', color: '#888', textDecoration: 'none', display: 'block', marginTop: '4px' }}>@encendi.o</a>
          </div>
        </footer>
      </div>
    );
  }

  // ─── PERFIL INCOMPLETO ─────────────────────────────────────────────────────
  if (!userProfile || !userProfile.perfilCompleto) {
    return (
      <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'DM Sans', sans-serif" }}>
        <div style={{ background: '#111', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', width: '100%', maxWidth: '420px', padding: '48px 32px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>✦</div>
          <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '36px', letterSpacing: '0.04em', color: '#F5C842', marginBottom: '12px' }}>CASI LISTO</h2>
          <p style={{ fontSize: '14px', color: '#888', lineHeight: 1.7, marginBottom: '32px' }}>
            Completa tu perfil para encender el mapa y conectar con tu gente.
          </p>
          <a href="/mision" style={{ display: 'block', background: '#F5C842', color: '#0a0a0a', fontSize: '14px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '15px', borderRadius: '8px', textDecoration: 'none' }}>
            Completar mi perfil →
          </a>
          <button onClick={logout} style={{ marginTop: '16px', background: 'none', border: 'none', color: '#555', fontSize: '13px', cursor: 'pointer' }}>
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  // ─── USUARIO LOGUEADO CON PERFIL COMPLETO ─────────────────────────────────
  return (
    <div style={{ background: '#0a0a0a', color: '#f0ece4', fontFamily: "'DM Sans', sans-serif", minHeight: '100vh' }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 32px', borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)' }}>
        <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '28px', letterSpacing: '0.06em', color: '#F5C842' }}>ENCENDI'O</span>
        <button onClick={logout} style={{ fontSize: '13px', color: '#888', background: 'none', border: '1px solid rgba(255,255,255,0.12)', padding: '7px 16px', borderRadius: '2px', cursor: 'pointer' }}>
          Salir
        </button>
      </nav>
      <main>
        <MapComponent />
      </main>
    </div>
  );
};

export default Home;