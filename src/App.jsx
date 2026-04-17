import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Importamos el proveedor de autenticación que envuelve toda la app
import { AuthProvider } from './contexts/AuthContext';

// IMPORTANTE: Cargamos los estilos para que la página no se vea "calva"
import './index.css';
import './App.css';

// Importación de las páginas de Encendi'o
import Home from './pages/Home';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding';

/**
 * App Component
 * * Aquí definimos la estructura principal. El AuthProvider permite que 
 * cualquier página sepa si el usuario está logueado o no.
 */
function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-black">
          <Routes>
            {/* Página principal con el mapa y bienvenida */}
            <Route path="/" element={<Home />} />
            
            {/* Flujo de Login / Registro / Recuperar Contraseña */}
            <Route path="/auth" element={<Auth />} />
            
            {/* Pantalla de misión para nuevos fundadores */}
            <Route path="/mision" element={<Onboarding />} />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;