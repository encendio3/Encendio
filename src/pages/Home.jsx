import React from 'react';
import { Link } from 'react-router-dom';
import MapComponent from '../components/MapComponent';
import { useAuth } from '../contexts/AuthContext';
import { Star } from 'lucide-react';

const Home = () => {
  const { currentUser } = useAuth();

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden">
      {/* El Mapa de fondo */}
      <div className="absolute inset-0 z-0">
        <MapComponent />
      </div>

      {/* Capa oscura para legibilidad */}
      <div className="absolute inset-0 bg-black/40 z-10" />

      {/* Contenido Principal */}
      <div className="relative z-20 h-full flex flex-col p-8 md:p-16">
        <header>
          <h1 className="text-white font-black text-4xl tracking-tighter italic">
            ENCENDI'O<span className="text-yellow-500">.</span>
          </h1>
        </header>

        <main className="mt-auto max-w-xl">
          <Star className="text-yellow-500 mb-4 w-8 h-8" />
          
          {!currentUser ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              <h2 className="text-white text-5xl font-black leading-none uppercase">
                Registra tu <br />
                <span className="text-yellow-500">Startup</span>
              </h2>
              
              <p className="text-gray-300 text-lg leading-relaxed max-w-md">
                Antes de ver el mapa, necesitamos conocer tu visión para conectar con el ecosistema.
              </p>

              <div className="flex gap-4">
                <Link 
                  to="/auth" 
                  className="bg-yellow-500 hover:bg-yellow-600 text-black px-8 py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all transform hover:scale-105"
                >
                  ENTRAR / CREAR CUENTA
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-black/60 backdrop-blur-md border border-white/10 p-6 rounded-2xl inline-block">
              <p className="text-yellow-500 font-bold tracking-widest text-xs uppercase mb-1">Sesión Activa</p>
              <p className="text-white font-medium">Bienvenido, {currentUser.email}</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Home;