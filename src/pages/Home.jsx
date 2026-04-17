import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; // Usamos el contexto profesional
import MapComponent from '../components/MapComponent'; // El mapa que ya arreglamos
import { auth } from '../config/firebase';
import { signOut } from 'firebase/auth';

export default function Home() {
    const mapRef = useRef(null);
    const videoRef = useRef(null);
    const navigate = useNavigate();

    const { currentUser } = useAuth(); // Esto reemplaza el useState local del user
    const [isMuted, setIsMuted] = useState(true);

    // === LÓGICA DEL VIDEO (Intersection Observer) ===
    useEffect(() => {
        const videoObserver = new IntersectionObserver((entries) => {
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

        return () => {
            if (videoRef.current) videoObserver.unobserve(videoRef.current);
        };
    }, []);

    const handleLogout = async () => {
        await signOut(auth);
    };

    return (
        <div className="bg-black text-white min-h-screen">
            {/* NAVIGATION */}
            <nav className="flex justify-between items-center p-6 fixed top-0 w-full z-50 bg-gradient-to-b from-black/80 to-transparent">
                <Link className="text-2xl font-black italic tracking-tighter" to="/">
                    ENCENDI'O<span className="text-yellow-500">.</span>
                </Link>
                <div className="flex items-center gap-6">
                    <a className="text-xs font-bold tracking-widest text-gray-400 hover:text-white transition-colors" href="https://instagram.com/encendi.o" target="_blank" rel="noreferrer">@ENCENDI.O</a>
                    {currentUser ? (
                        <button onClick={handleLogout} className="text-xs font-bold border border-white/20 px-4 py-2 rounded-full hover:bg-white hover:text-black transition-all">
                            SALIR
                        </button>
                    ) : (
                        <Link className="text-xs font-bold bg-yellow-500 text-black px-4 py-2 rounded-full hover:bg-yellow-600 transition-all" to="/auth">ENTRAR</Link>
                    )}
                </div>
            </nav>

            {/* HERO SECTION */}
            <div className="relative h-screen flex flex-col justify-center items-center text-center px-4 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-yellow-500/10 via-transparent to-transparent opacity-50" />
                <div className="relative z-10 animate-in fade-in zoom-in duration-1000">
                    <div className="text-yellow-500 text-xs font-black tracking-[0.5em] uppercase mb-4">Puerto Rico • Experiencias curadas</div>
                    <h1 className="text-6xl md:text-8xl font-black mb-6 leading-none uppercase italic">
                        Encuentra <br /><span className="text-yellow-500 not-italic">tu gente</span>
                    </h1>
                    <p className="text-gray-400 max-w-lg mx-auto text-lg mb-10 leading-relaxed font-medium">
                        No es una fiesta. Es una experiencia diseñada para que conectes con personas nuevas.
                    </p>
                    <button 
                        className="bg-white text-black font-black px-10 py-5 rounded-2xl text-sm tracking-widest uppercase hover:scale-105 transition-all shadow-2xl shadow-white/5"
                        onClick={() => mapRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    >
                        Ver qué está pasando
                    </button>
                </div>
            </div>

            {/* SECCIÓN DEL MAPA CON BLOQUEO INTELIGENTE */}
            <div id="live-map-section" ref={mapRef} className="relative h-screen border-t border-white/5 bg-[#0a0a0a]">
                
                {/* EL MAPA (Se desenfoca si no hay usuario) */}
                <div className={`h-full w-full transition-all duration-1000 ${!currentUser ? 'blur-2xl grayscale' : ''}`}>
                    <MapComponent />
                </div>

                {/* BLOQUEO: "¿ESTÁ APAGAO?" */}
                {!currentUser && (
                    <div className="absolute inset-0 z-40 flex items-center justify-center p-6 bg-black/20">
                        <div className="w-full max-w-md text-center bg-[#0a0a0a]/90 p-10 md:p-16 rounded-[40px] border border-yellow-500 shadow-[0_0_50px_rgba(234,179,8,0.2)] backdrop-blur-xl">
                            <h2 className="text-white text-3xl font-black mb-4 uppercase italic">¿ESTÁ APAGAO? ❄️</h2>
                            <p className="text-gray-400 mb-10 text-sm leading-relaxed">
                                El movimiento real de la isla está ocurriendo ahora mismo. Regístrate para desbloquear los puntos activos.
                            </p>
                            <button 
                                onClick={() => navigate('/auth')}
                                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black py-5 rounded-2xl font-black text-sm tracking-widest uppercase transition-all flex items-center justify-center gap-3 shadow-lg shadow-yellow-500/20"
                            >
                                ¡VAMOS A ENCENDER EL MAPA! 🔥
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* SECCIÓN VÍVELO */}
            <div id="vivelo-section" className="py-32 px-6 bg-black border-t border-white/5">
                <div className="max-w-6xl mx-auto text-center">
                    <h2 className="text-5xl md:text-7xl font-black mb-16 italic uppercase tracking-tighter">VÍVELO<span className="text-yellow-500">.</span></h2>
                    <div className="relative group rounded-[3rem] overflow-hidden shadow-[0_0_100px_rgba(255,255,255,0.05)] aspect-video md:aspect-[21/9]">
                        <video 
                            ref={videoRef}
                            muted 
                            loop 
                            playsInline 
                            className="w-full h-full object-cover"
                        >
                            <source src="/Video.mp4" type="video/mp4" />
                            Tu navegador no soporta videos.
                        </video>
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60 group-hover:opacity-20 transition-opacity duration-700" />
                    </div>
                </div>
            </div>

            <footer className="py-10 text-center border-t border-white/5 text-[10px] font-bold tracking-[0.3em] text-gray-600 uppercase">
                &copy; 2026 Encendi'o. Todos los derechos reservados.
            </footer>
        </div>
    );
}