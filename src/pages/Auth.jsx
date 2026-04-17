import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  updateProfile, 
  sendPasswordResetEmail,
  getAdditionalUserInfo
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db, googleProvider } from '../config/firebase';

export default function Auth() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('register');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({ fname: '', lname: '', email: '', phone: '', password: '' });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const isRegisterReady = 
    formData.fname.trim() !== '' && 
    formData.lname.trim() !== '' && 
    formData.email.includes('@') && 
    formData.phone.trim() !== '' && 
    formData.password.length >= 6;

  const isLoginReady = 
    formData.email.includes('@') && 
    formData.password.length >= 6;

  const isReady = tab === 'register' ? isRegisterReady : isLoginReady;

  const handleRegister = async () => {
    if (!isRegisterReady) return;
    setLoading(true); setError('');

    const numeroLimpio = formData.phone.replace(/\D/g, '');

    try {
      // 1. PRIMERO REVISAMOS SI EL CORREO YA EXISTE EN LA BASE DE DATOS
      const qEmail = query(collection(db, 'usuarios'), where('correo', '==', formData.email));
      const emailSnapshot = await getDocs(qEmail);

      if (!emailSnapshot.empty) {
        setError('Este correo electrónico ya tiene una cuenta. Por favor, usa "Entrar".');
        setLoading(false);
        return; // Detenemos aquí si el correo ya existe
      }

      // 2. LUEGO REVISAMOS SI EL TELÉFONO YA EXISTE
      const qPhone = query(collection(db, 'usuarios'), where('telefono', '==', numeroLimpio));
      const phoneSnapshot = await getDocs(qPhone);

      if (!phoneSnapshot.empty) {
        setError('Ese número de teléfono ya está registrado en otra cuenta.');
        setLoading(false);
        return; // Detenemos aquí si el teléfono ya existe
      }

      // 3. SI PASÓ LAS DOS PRUEBAS, CREAMOS LA CUENTA NORMALMENTE
      const cred = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      await updateProfile(cred.user, { displayName: `${formData.fname} ${formData.lname}` });
      
      await setDoc(doc(db, 'usuarios', cred.user.uid), {
        nombre: formData.fname, 
        apellido: formData.lname, 
        correo: formData.email,
        telefono: numeroLimpio,
        verificado: false, 
        puntosEncendidos: 0, 
        creadoEn: serverTimestamp()
      });
      setSuccess(true);
    } catch (e) {
      console.error(e);
      if (e.code === 'auth/email-already-in-use') setError('Este correo ya tiene una cuenta. Usa "Entrar".');
      else if (e.code === 'auth/weak-password') setError('La contraseña debe tener al menos 6 caracteres.');
      else setError('Error de Firebase: ' + e.message); 
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!isLoginReady) return;
    setLoading(true); setError('');
    try {
      await signInWithEmailAndPassword(auth, formData.email, formData.password);
      navigate('/');
    } catch (e) {
      setError('Correo o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true); setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const additionalInfo = getAdditionalUserInfo(result);
      const isNewUser = additionalInfo?.isNewUser;

      await setDoc(doc(db, 'usuarios', user.uid), {
        nombreCompleto: user.displayName, correo: user.email, foto: user.photoURL,
        verificado: true, puntosEncendidos: 0, creadoEn: serverTimestamp()
      }, { merge: true });

      if (isNewUser) {
        navigate('/onboarding');
      } else {
        navigate('/');
      }
    } catch (e) {
      setError('Error al iniciar sesión con Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (!formData.email) return setError('Escribe tu correo arriba primero.');
    try {
      await sendPasswordResetEmail(auth, formData.email);
      setError('Revisa tu correo para restablecer la contraseña.');
    } catch (e) {
      setError('No encontramos una cuenta con ese correo.');
    }
  };

  return (
    <>
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 32px', borderBottom: '1px solid var(--border)', background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)' }}>
        <Link to="/" style={{ fontFamily: 'var(--font-display)', fontSize: '26px', letterSpacing: '0.06em', color: 'var(--gold)', textDecoration: 'none' }}>ENCENDI'O</Link>
        <Link to="/" style={{ fontSize: '13px', color: 'var(--soft)', textDecoration: 'none' }}>← Volver</Link>
      </nav>

      <div className="auth-wrap" style={{ margin: '48px auto', display: 'flex', justifyContent: 'center', padding: '0 20px' }}>
        <div className="auth-card" style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: '8px', width: '100%', maxWidth: '420px', overflow: 'hidden' }}>
          
          <div className="tab-row" style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            <button className={`tab-btn ${tab === 'register' ? 'active' : ''}`} style={{ flex: 1, padding: '14px', fontSize: '13px', fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase', background: 'none', border: 'none', color: tab === 'register' ? 'var(--gold)' : 'var(--muted)', borderBottom: tab === 'register' ? '2px solid var(--gold)' : '2px solid transparent', cursor: 'pointer' }} onClick={() => setTab('register')}>Crear cuenta</button>
            <button className={`tab-btn ${tab === 'login' ? 'active' : ''}`} style={{ flex: 1, padding: '14px', fontSize: '13px', fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase', background: 'none', border: 'none', color: tab === 'login' ? 'var(--gold)' : 'var(--muted)', borderBottom: tab === 'login' ? '2px solid var(--gold)' : '2px solid transparent', cursor: 'pointer' }} onClick={() => setTab('login')}>Entrar</button>
          </div>

          <div style={{ padding: '32px' }}>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '8px' }}>{tab === 'register' ? "Únete a Encendi'o" : "Bienvenido de vuelta"}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', color: 'var(--text)', marginBottom: '8px' }}>{tab === 'register' ? 'Crea tu cuenta' : 'Entra'}</div>
              <div style={{ fontSize: '14px', color: 'var(--soft)' }}>{tab === 'register' ? 'Regístrate para encender el mapa y conectar con tu gente.' : 'Accede a tu cuenta para encender el mapa.'}</div>
            </div>

            {error && <div style={{ background: 'rgba(226,75,74,0.1)', border: '1px solid rgba(226,75,74,0.3)', borderRadius: '4px', padding: '12px 14px', fontSize: '13px', color: '#e24b4a', margin: '0 0 16px 0' }}>{error}</div>}

            {success ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: '40px', marginBottom: '10px' }}>✅</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--gold)', marginBottom: '10px' }}>¡Ya eres parte!</div>
                <div style={{ fontSize: '14px', color: 'var(--soft)', marginBottom: '24px', lineHeight: '1.5' }}>Revisa tu correo para verificar tu cuenta. Antes de encender el mapa, ¡cuéntanos un poco sobre ti!</div>
                
                <Link to="/onboarding" style={{ display: 'inline-block', background: 'var(--gold)', color: '#0a0a0a', padding: '14px 28px', borderRadius: '4px', textDecoration: 'none', fontWeight: 500, fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Completar mi perfil →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                {tab === 'register' && (
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <input name="fname" placeholder="Nombre" value={formData.fname} onChange={handleChange} style={{ flex: '1 1 130px', minWidth: '10px', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px 16px', color: 'var(--text)', outline: 'none' }} />
                    <input name="lname" placeholder="Apellido" value={formData.lname} onChange={handleChange} style={{ flex: '1 1 130px', minWidth: '10px', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px 16px', color: 'var(--text)', outline: 'none' }} />
                  </div>
                )}

                <input name="email" type="email" placeholder="Correo electrónico" value={formData.email} onChange={handleChange} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px 16px', color: 'var(--text)', outline: 'none', boxSizing: 'border-box' }} />
                
                {tab === 'register' && (
                  <input name="phone" type="tel" placeholder="Teléfono" value={formData.phone} onChange={handleChange} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px 16px', color: 'var(--text)', outline: 'none', boxSizing: 'border-box' }} />
                )}

                <div style={{ position: 'relative' }}>
                  <input name="password" type={showPassword ? 'text' : 'password'} placeholder="Contraseña (mínimo 6 caracteres)" value={formData.password} onChange={handleChange} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px 16px', color: 'var(--text)', outline: 'none', boxSizing: 'border-box' }} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}>{showPassword ? '🙈' : '👁'}</button>
                </div>

                {tab === 'login' && <div style={{ textAlign: 'right' }}><span onClick={handleForgot} style={{ fontSize: '12px', color: 'var(--soft)', cursor: 'pointer', textDecoration: 'underline' }}>¿Olvidaste tu contraseña?</span></div>}

                <button 
                  onClick={tab === 'register' ? handleRegister : handleLogin} 
                  disabled={!isReady || loading} 
                  style={{ 
                    background: 'var(--gold)', 
                    color: '#0a0a0a', 
                    border: 'none', 
                    borderRadius: '4px', 
                    padding: '14px', 
                    fontWeight: 500, 
                    textTransform: 'uppercase', 
                    cursor: (!isReady || loading) ? 'not-allowed' : 'pointer', 
                    opacity: (!isReady || loading) ? 0.4 : 1,
                    transition: 'opacity 0.2s',
                    width: '100%'
                  }}
                >
                  {loading ? 'Cargando...' : (tab === 'register' ? 'Crear cuenta' : 'Entrar')}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '4px 0' }}>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>o con Google</div>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
                </div>

                <button onClick={handleGoogle} disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '13px', color: 'var(--text)', cursor: loading ? 'not-allowed' : 'pointer', width: '100%', fontFamily: 'var(--font-body)', opacity: loading ? 0.5 : 1 }}>
                  <svg viewBox="0 0 24 24" style={{ width: '18px', height: '18px', flexShrink: 0 }}>
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continuar con Google
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}