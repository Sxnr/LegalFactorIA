import { Route, Routes } from 'react-router-dom';
import SolicitudPage from '../pages/public/SolicitudPage';
import DashboardPage from '../pages/admin/DashboardPage';

// Mapa de URLs → vistas. Esta función es el plano del edificio:
// le dice al router qué sala corresponde a cada dirección.
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<SolicitudPage />} />
      <Route path="/admin" element={<DashboardPage />} />
      {/* Ruta comodín: cualquier URL no contemplada cae aquí (futuro 404). */}
      <Route path="*" element={<div>Página no encontrada (404)</div>} />
    </Routes>
  );
}
