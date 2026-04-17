import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';

// Importación de tus páginas
import Home from './pages/Home';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding'; 
// (Nota: Si tu archivo de la misión se llama diferente, ajusta el nombre arriba)

function App() {
  return (
    <Router>
      {/* Aquí está el secreto: AuthProvider envuelve todas las rutas.
        Así, cualquier página sabe instantáneamente quién está conectado.
      */}
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          
          {/* Esta es la ruta a la que enviamos al usuario para completar su perfil */}
          <Route path="/mision" element={<Onboarding />} />
          
          {/* Si tienes una página de Rating u otras, las puedes agregar aquí abajo siguiendo este mismo formato */}
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;