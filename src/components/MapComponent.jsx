import React from 'react';
import { MapPin } from 'lucide-react';

const MapComponent = () => {
  return (
    <div className="w-full h-full min-h-screen bg-[#121212] flex flex-col items-center justify-center border border-gray-800">
      <div className="bg-yellow-500/10 p-6 rounded-full mb-4 animate-pulse">
        <MapPin className="text-yellow-500 w-12 h-12" />
      </div>
      <h3 className="text-yellow-500 font-bold text-xl tracking-widest uppercase">
        Mapa de Encendi'o
      </h3>
      <p className="text-gray-500 text-sm mt-2">
        Cargando geolocalización...
      </p>
    </div>
  );
};

export default MapComponent;