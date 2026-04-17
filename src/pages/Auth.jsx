import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { db } from '../config/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { Check, Mail, Lock, User, Phone, AlertCircle } from 'lucide-react';

const Auth = () => {
  const [mode, setMode] = useState('signup'); // 'login' o 'signup'
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const { signup, login, googleSignIn } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const { user } = await signup(formData.email, formData.password);
        
        // Guardamos los datos extras en Firestore
        await setDoc(doc(db, 'users', user.uid), {
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone,
          email: formData.email,
          status: 'incomplete', // Esto bloquea el mapa hasta que complete la misión
          createdAt: new Date().toISOString()
        });

        setSuccess(true);
      } else {
        await login(formData.email, formData.password);
        navigate('/'); // Si es login normal, directo al home
      }
    } catch (err) {
      console.error(err);
      setError(err.message.includes('auth/email-already-in-use') 
        ? 'Este correo ya está registrado.' 
        : 'Hubo un error. Verifica tus datos.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      await googleSignIn();
      navigate('/');
    } catch (err) {
      setError('Error al conectar con Google.');
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
      {/* Header / Logo */}
      <div className="absolute top-8 left-8">
        <h1 className="text-yellow-500 font-bold text-2xl tracking-tighter">ENCENDI'O</h1>
      </div>

      <div className="w-full max-w-md bg-[#121212] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden transition-all duration-500">
        
        {/* NAVEGACIÓN DE TABS: Solo se muestra si NO hay éxito */}
        {!success && (
          <div className="flex border-b border-gray-800">
            <button 
              onClick={() => { setMode('signup'); setError(''); }}
              className={`flex-1 py-5 text-xs font-black tracking-widest transition-all ${mode === 'signup' ? 'text-yellow-500 border-b-2 border-yellow-500 bg-yellow-500/5' : 'text-gray-500 hover:text-gray-300'}`}
            >
              CREAR CUENTA
            </button>
            <button 
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-5 text-xs font-black tracking-widest transition-all ${mode === 'login' ? 'text-yellow-500 border-b-2 border-yellow-500 bg-yellow-500/5' : 'text-gray-500 hover:text-gray-300'}`}
            >
              ENTRAR
            </button>
          </div>
        )}

        <div className="p-8">
          {/* MENSAJE DE ÉXITO */}
          {success ? (
            <div className="text-center py-6 animate-in fade-in zoom-in duration-500">
              <div className="bg-green-500/20 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-green-500/30">
                <Check className="text-green-500 w-10 h-10" />
              </div>
              
              <h2 className="text-3xl font-black text-white mb-3">¡YA ERES PARTE!</h2>
              <p className="text-gray-400 mb-10 leading-relaxed px-4">
                Tu cuenta ha sido creada con éxito. Antes de encender el mapa, <span className="text-yellow-500 font-semibold">queremos conocer tu visión.</span>
              </p>

              <button 
                onClick={() => navigate('/mision')} 
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black py-5 rounded-xl font-black text-sm tracking-widest shadow-lg shadow-yellow-500/10 transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
              >
                COMPLETAR MI PERFIL →
              </button>
            </div>
          ) : (
            /* FORMULARIO NORMAL */
            <>
              <div className="mb-8">
                <p className="text-yellow-500 text-xs font-bold tracking-widest mb-2 uppercase">Únete a Encendi'o</p>
                <h2 className="text-3xl font-black text-white">
                  {mode === 'signup' ? 'CREA TU CUENTA' : 'BIENVENIDO'}
                </h2>
                <p className="text-gray-500 mt-2 text-sm leading-relaxed">
                  {mode === 'signup' 
                    ? 'Regístrate para encender el mapa y conectar con tu gente.' 
                    : 'Ingresa tus credenciales para continuar.'}
                </p>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl mb-6 flex items-center gap-3 text-red-400 text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                      <User className="absolute left-4 top-4 w-4 h-4 text-gray-500" />
                      <input 
                        name="firstName" placeholder="Nombre" required
                        className="w-full bg-[#1a1a1a] border border-gray-800 rounded-xl py-3.5 pl-11 pr-4 text-white focus:border-yellow-500 outline-none transition-all"
                        onChange={handleChange}
                      />
                    </div>
                    <div className="relative">
                      <input 
                        name="lastName" placeholder="Apellido" required
                        className="w-full bg-[#1a1a1a] border border-gray-800 rounded-xl py-3.5 px-4 text-white focus:border-yellow-500 outline-none transition-all"
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                )}

                <div className="relative">
                  <Mail className="absolute left-4 top-4 w-4 h-4 text-gray-500" />
                  <input 
                    name="email" type="email" placeholder="Correo electrónico" required
                    className="w-full bg-[#1a1a1a] border border-gray-800 rounded-xl py-3.5 pl-11 pr-4 text-white focus:border-yellow-500 outline-none transition-all"
                    onChange={handleChange}
                  />
                </div>

                {mode === 'signup' && (
                  <div className="relative">
                    <Phone className="absolute left-4 top-4 w-4 h-4 text-gray-500" />
                    <input 
                      name="phone" type="tel" placeholder="787-000-0000" required
                      className="w-full bg-[#1a1a1a] border border-gray-800 rounded-xl py-3.5 pl-11 pr-4 text-white focus:border-yellow-500 outline-none transition-all"
                      onChange={handleChange}
                    />
                  </div>
                )}

                <div className="relative">
                  <Lock className="absolute left-4 top-4 w-4 h-4 text-gray-500" />
                  <input 
                    name="password" type="password" placeholder="Contraseña" required
                    className="w-full bg-[#1a1a1a] border border-gray-800 rounded-xl py-3.5 pl-11 pr-4 text-white focus:border-yellow-500 outline-none transition-all"
                    onChange={handleChange}
                  />
                </div>

                <button 
                  type="submit" disabled={loading}
                  className="w-full bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-black py-4 rounded-xl font-black text-sm tracking-widest mt-4 transition-all"
                >
                  {loading ? 'CARGANDO...' : (mode === 'signup' ? 'CREAR CUENTA' : 'ENTRAR')}
                </button>
              </form>

              <div className="mt-8">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="border-t border-gray-800 w-full"></div>
                  <span className="bg-[#121212] px-4 text-xs text-gray-600 font-bold uppercase tracking-widest">o con Google</span>
                </div>

                <button 
                  onClick={handleGoogleAuth}
                  className="w-full bg-white/5 hover:bg-white/10 text-white border border-gray-800 py-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-3"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/action/google.svg" alt="Google" className="w-5 h-5" />
                  Continuar con Google
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;