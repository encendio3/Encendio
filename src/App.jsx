import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';

// 👇 ¡AQUÍ ESTABA EL ERROR! Faltaba reconectar la pintura (CSS) 👇
import './index.css';
import './App.css';

// Importación de tus páginas
import Home from './pages/Home';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding'; 

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/mision" element={<Onboarding />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;