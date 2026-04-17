import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import MapComponent from '../components/MapComponent';
import { Target, ListChecks, ArrowRight, Star } from 'lucide-react';

const Home = () => {
  const { currentUser, logout, loading } = useAuth();
  const [userProfile, setUserProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (currentUser?.uid) {
        try {
          const docRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            setUserProfile(docSnap.data());
          } else {
            setUserProfile({ status: 'incomplete' });
          }
        } catch (err) {
          console.error("Error cargando perfil:", err);
          setError("Error de permisos en Firestore. Revisa las reglas.");
        }
      }
    };
    fetchUserProfile();
  }, [currentUser]);

  // Pantalla de carga mientras verificamos la autenticación
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-900 font-bold">Cargando Encendi'o...</div>;
  }

  // --- ESCENARIO 1: USUARIO NO LOGUEADO ---
  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
        <h1 className="text-4xl font-bold text-gray-950 mb-4">Encendi'o.</h1>
        <p className="text-gray-600 mb-8 max-w-sm text-center">La plataforma número uno para startups en Puerto Rico.</p>
        
        <div className="bg-white p-8 rounded-3xl shadow-lg border border-gray-100 text-center max-w-md w-full">
          <Star className="w-12 h-12 text-yellow-400 fill-yellow-400 mx-auto mb-6" />
          <h2 className="text-2xl font-bold mb-4">Registra tu Startup</h2>
          <p className="text-gray-600 mb-8">Antes de ver el mapa, necesitamos conocer tu visión para conectar con el ecosistema.</p>
          <div className="flex gap-4">
            <button onClick={() => window.location.href = '/auth'} className="flex-1 bg-yellow-400 text-gray-950 py-3 rounded-xl font-semibold hover:bg-yellow-500 transition">
              Entrar / Crear Cuenta
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ESCENARIO 2: LOGUEADO PERO BLOQUEADO (NO TIENE PERFIL O ESTÁ INCOMPLETO) ---
  const isBlocked = !userProfile || userProfile.status === 'incomplete';

  if (isBlocked) {
    return (
      <div className="relative min-h-screen bg-gray-50 flex flex-col">
        
        {/* Mapa Detrás, inactivo */}
        <div className="absolute inset-0 z-0 grayscale-[50%] opacity-40 pointer-events-none">
          <MapComponent />
        </div>

        {/* Header simple */}
        <header className="relative z-20 bg-white/80 backdrop-blur-sm border-b border-gray-100 p-4 flex justify-between items-center">
            <h1 className="text-xl font-bold text-gray-950 tracking-tighter">ENCENDI'O</h1>
            <button onClick={logout} className="text-sm font-bold text-gray-500 hover:text-red-500">Cerrar Sesión</button>
        </header>

        {/* Overlay de bloqueo centrado */}
        <main className="relative z-20 flex-1 flex items-center justify-center p-6">
          <div className="bg-white/95 backdrop-blur-md p-10 rounded-3xl shadow-2xl border border-yellow-100 text-center max-w-xl w-full">
            
            <div className="w-20 h-20 bg-yellow-400 text-gray-950 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                <Target className="w-10 h-10" />
            </div>

            <h2 className="text-3xl font-black text-gray-950 mb-4 leading-tight tracking-tight">Estás a un paso del Mapa 🚀</h2>
            <p className="text-lg text-gray-600 mb-10 leading-relaxed font-medium">Para desbloquear el acceso total a startups, inversores y talento, primero necesitamos que definas tu misión.</p>
            
            {error && <p className="text-red-500 mb-6 bg-red-50 p-3 rounded-xl text-sm font-bold">{error}</p>}

            {/* BOTÓN ÚNICO Y CLARO */}
            <button 
              onClick={() => window.location.href = '/mision'} 
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-gray-950 py-4 px-6 rounded-2xl font-black tracking-widest text-sm flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] shadow-lg shadow-yellow-500/20"
            >
              <ListChecks className="w-5 h-5" />
              CONTINUAR CON LA MISIÓN
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </main>
      </div>
    );
  }

  // --- ESCENARIO 3: USUARIO COMPLETAMENTE DESBLOQUEADO (PASÓ EL MURO) ---
  return (
    <div className="relative min-h-screen bg-gray-50 flex flex-col">
      <header className="z-10 bg-white border-b border-gray-100 p-4 flex justify-between items-center sticky top-0 shadow-sm">
        <h1 className="text-xl font-bold text-gray-950 tracking-tighter">ENCENDI'O MAPA</h1>
        <button onClick={logout} className="text-sm font-bold text-gray-500 hover:text-red-500">Cerrar Sesión</button>
      </header>
      
      <main className="flex-1">
        <MapComponent />
      </main>
    </div>
  );
};

export default Home;