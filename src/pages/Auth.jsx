import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { db } from '../config/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { getAuth, sendPasswordResetEmail } from 'firebase/auth';

const Auth = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const modeParam = params.get('mode');

  const [mode, setMode] = useState(modeParam === 'signup' ? 'signup' : 'login');
  const [formData, setFormData] = useState({ email: '', password: '', firstName: '', lastName: '', phone: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const { signup, login, googleSignIn } = useAuth();
  const navigate = useNavigate();
  const auth = getAuth();

  useEffect(() => {
    if (modeParam === 'signup') setMode('signup');
    else setMode('login');
  }, [modeParam]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const isReady = mode === 'signup'
    ? formData.firstName && formData.email.includes('@') && formData.phone.length >= 10 && formData.password.length >= 8
    : formData.email.includes('@') && formData.password.length >= 6;

  const handleSubmit = async () => {
    if (!isReady) return;
    setError('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { user } = await signup(formData.email, formData.password);
        await setDoc(doc(db, 'usuarios', user.uid), {
          nombre: formData.firstName,
          apellido: formData.lastName,
          nombreCompleto: `${formData.firstName} ${formData.lastName}`,
          correo: formData.email,
          telefono: formData.phone,
          verificado: false,
          puntosEncendidos: 0,
          perfilCompleto: false,
          creadoEn: new Date().toISOString()
        });
        setSuccess(true);
      } else {
        await login(formData.email, formData.password);
        navigate('/');
      }
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') setError('Este correo ya tiene una cuenta. Usa "Entrar".');
      else if (err.code === 'auth/weak-password') setError('La contraseña debe tener al menos 6 caracteres.');
      else if (err.code === 'auth/invalid-credential') setError('Correo o contraseña incorrectos.');
      else setError('Ocurrió un error. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      const result = await googleSignIn();
      const user = result.user;
      await setDoc(doc(db, 'usuarios', user.uid), {
        nombreCompleto: user.displayName || '',
        correo: user.email,
        foto: user.photoURL || '',
        verificado: true,
        puntosEncendidos: 0,
        perfilCompleto: false,
        creadoEn: new Date().toISOString()
      }, { merge: true });
      navigate('/mision');
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user') return;
      setError('Error al conectar con Google. Intenta de nuevo.');
    }
  };

  const handleForgotPassword = async () => {
    if (!formData.email.includes('@')) {
      setError('Escribe tu correo arriba primero.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, formData.email);
      setResetSent(true);
      setError('');
    } catch (err) {
      setError('No encontramos una cuenta con ese correo.');
    }
  };

  const inputStyle = {
    background: 'var(--surface2)',
    border: '1px solid var(--border2)',
    borderRadius: '4px',
    padding: '13px 16px',
    fontSize: '14px',
    color: 'var(--text)',
    fontFamily: 'var(--font-body)',
    outline: 'none',
    width: '100%',
    transition: 'border-color 0.2s'
  };

  const labelStyle = {
    fontSize: '11px',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'var(--soft)'
  };

  const navStyle = {
    position: 'fixed',
    top: 0, left: 0, right: 0,
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '18px 32px',
    borderBottom: '1px solid var(--border)',
    background: 'rgba(10,10,10,0.92)',
    backdropFilter: 'blur(12px)'
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '100px 20px 40px' }}>

      {/* NAV — logo izquierda, volver derecha, en esquinas separadas */}
      <div style={navStyle}>
        <a href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '24px', letterSpacing: '0.06em', color: 'var(--gold)', textDecoration: 'none' }}>
          ENCENDI'O
        </a>
        <a href="/" style={{ fontSize: '13px', color: 'var(--soft)', textDecoration: 'none' }}>
          ← Volver
        </a>
      </div>

      <div className="wrap">

        {/* TABS — ocultos en pantalla de éxito. Entrar primero, Crear cuenta segundo */}
        {!success && (
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            <button
              onClick={() => { setMode('login'); setError(''); setResetSent(false); }}
              style={{
                flex: 1, padding: '14px', fontSize: '12px', fontWeight: 500,
                letterSpacing: '0.08em', textTransform: 'uppercase',
                background: 'none', border: 'none', cursor: 'pointer',
                color: mode === 'login' ? 'var(--gold)' : 'var(--muted)',
                borderBottom: mode === 'login' ? '2px solid var(--gold)' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.2s', fontFamily: 'var(--font-body)'
              }}>
              Entrar
            </button>
            <button
              onClick={() => { setMode('signup'); setError(''); setResetSent(false); }}
              style={{
                flex: 1, padding: '14px', fontSize: '12px', fontWeight: 500,
                letterSpacing: '0.08em', textTransform: 'uppercase',
                background: 'none', border: 'none', cursor: 'pointer',
                color: mode === 'signup' ? 'var(--gold)' : 'var(--muted)',
                borderBottom: mode === 'signup' ? '2px solid var(--gold)' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.2s', fontFamily: 'var(--font-body)'
              }}>
              Crear cuenta
            </button>
          </div>
        )}

        {/* PANTALLA DE ÉXITO */}
        {success ? (
          <div className="success show">
            <div className="s-icon">✓</div>
            <div className="s-title">¡Ya eres parte!</div>
            <p className="s-sub">Tu cuenta está lista. Completa tu perfil para encender el mapa y conectar con tu gente.</p>
            <button className="s-btn" onClick={() => navigate('/mision')}>Completar mi perfil →</button>
          </div>
        ) : (
          <>
            {/* HEADER */}
            <div style={{ padding: '28px 28px 20px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '8px' }}>
                {mode === 'signup' ? "Únete a Encendi'o" : 'Bienvenido de vuelta'}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1, marginBottom: '8px' }}>
                {mode === 'signup' ? 'Crea tu cuenta' : 'Entra'}
              </div>
              <div style={{ fontSize: '14px', color: 'var(--soft)', fontWeight: 300, lineHeight: 1.5 }}>
                {mode === 'signup' ? 'Regístrate para encender el mapa y conectar con tu gente.' : 'Accede a tu cuenta para encender el mapa.'}
              </div>
            </div>

            {/* FORM */}
            <div style={{ padding: '24px 28px 28px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

              {error && (
                <div style={{ background: 'rgba(226,75,74,0.1)', border: '1px solid rgba(226,75,74,0.3)', borderRadius: '4px', padding: '12px 14px', fontSize: '13px', color: '#e24b4a' }}>
                  {error}
                </div>
              )}

              {resetSent && (
                <div style={{ background: 'rgba(245,200,66,0.08)', border: '1px solid rgba(245,200,66,0.3)', borderRadius: '4px', padding: '12px 14px', fontSize: '13px', color: 'var(--gold)' }}>
                  Te enviamos un correo para restablecer tu contraseña.
                </div>
              )}

              {/* CAMPOS SIGNUP */}
              {mode === 'signup' && (
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={labelStyle}>Nombre</label>
                    <input name="firstName" placeholder="Francisco" onChange={handleChange} style={inputStyle}
                      onFocus={e => e.target.style.borderColor = 'rgba(245,200,66,0.5)'}
                      onBlur={e => e.target.style.borderColor = 'var(--border2)'} />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={labelStyle}>Apellido</label>
                    <input name="lastName" placeholder="Pérez" onChange={handleChange} style={inputStyle}
                      onFocus={e => e.target.style.borderColor = 'rgba(245,200,66,0.5)'}
                      onBlur={e => e.target.style.borderColor = 'var(--border2)'} />
                  </div>
                </div>
              )}

              {/* CORREO */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={labelStyle}>Correo electrónico</label>
                <input name="email" type="email" placeholder="tu@correo.com" onChange={handleChange} style={inputStyle}
                  onFocus={e => e.target.style.borderColor = 'rgba(245,200,66,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border2)'} />
              </div>

              {/* TELÉFONO — solo signup */}
              {mode === 'signup' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={labelStyle}>Teléfono</label>
                  <input name="phone" type="tel" placeholder="787-000-0000" onChange={handleChange} style={inputStyle}
                    onFocus={e => e.target.style.borderColor = 'rgba(245,200,66,0.5)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border2)'} />
                  <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Para añadirte al grupo de Encendi'o. No spam.</span>
                </div>
              )}

              {/* CONTRASEÑA */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={labelStyle}>Contraseña</label>
                <div style={{ position: 'relative' }}>
                  <input name="password" type={showPw ? 'text' : 'password'} placeholder="Mínimo 8 caracteres" onChange={handleChange}
                    style={{ ...inputStyle, paddingRight: '44px' }}
                    onFocus={e => e.target.style.borderColor = 'rgba(245,200,66,0.5)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border2)'} />
                  <button onClick={() => setShowPw(!showPw)}
                    style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--soft)', cursor: 'pointer', fontSize: '14px', padding: '4px' }}>
                    {showPw ? '🙈' : '👁'}
                  </button>
                </div>
                {/* OLVIDASTE CONTRASEÑA — debajo del campo de contraseña */}
                {mode === 'login' && (
                  <span onClick={handleForgotPassword}
                    style={{ fontSize: '12px', color: 'var(--soft)', cursor: 'pointer', textDecoration: 'underline', alignSelf: 'flex-end', marginTop: '2px' }}>
                    ¿Olvidaste tu contraseña?
                  </span>
                )}
              </div>

              {/* BOTÓN PRINCIPAL — SIEMPRE ARRIBA */}
              <button onClick={handleSubmit} disabled={loading}
                style={{
                  background: isReady ? 'var(--gold)' : 'var(--surface2)',
                  color: isReady ? '#0a0a0a' : 'var(--muted)',
                  border: isReady ? '1px solid var(--gold)' : '1px solid var(--border2)',
                  borderRadius: '4px', padding: '14px',
                  fontSize: '14px', fontWeight: 500,
                  letterSpacing: '0.06em', textTransform: 'uppercase',
                  cursor: isReady ? 'pointer' : 'default',
                  fontFamily: 'var(--font-body)', transition: 'all 0.2s',
                  opacity: loading ? 0.7 : 1
                }}>
                {loading ? 'Cargando...' : mode === 'signup' ? 'Crear cuenta' : 'Entrar'}
              </button>

              {/* DIVIDER */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
                <span style={{ fontSize: '11px', color: 'var(--muted)' }}>o continúa con</span>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
              </div>

              {/* GOOGLE — SIEMPRE ABAJO */}
              <button onClick={handleGoogle}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px', fontSize: '14px', color: 'var(--text)', fontFamily: 'var(--font-body)', cursor: 'pointer', width: '100%', transition: 'border-color 0.2s' }}
                onMouseOver={e => e.currentTarget.style.borderColor = 'var(--gold)'}
                onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border2)'}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar con Google
              </button>

              <div style={{ fontSize: '11px', color: 'var(--muted)', textAlign: 'center', lineHeight: 1.5 }}>
                Al registrarte aceptas nuestros términos de uso y política de privacidad.
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Auth;