import { Route, Routes } from 'react-router-dom';
import Membrete from '@/components/shared/Membrete';
import SolicitudPage from '../pages/public/SolicitudPage';
import DashboardPage from '../pages/admin/DashboardPage';

// Mapa de URLs → vistas. Esta función es el plano del edificio:
// le dice al router qué sala corresponde a cada dirección.
export default function AppRoutes() {
  return (
    // "Papel de expediente": fondo stone-100 común a todas las salas.
    <div className="min-h-screen bg-stone-100 text-stone-900">
      {/* Membrete de oficina administrativa, común a ambas vistas. */}
      <Membrete />
      <Routes>
        <Route path="/" element={<SolicitudPage />} />
        <Route path="/admin" element={<DashboardPage />} />
        {/* Ruta comodín: cualquier URL no contemplada cae aquí (futuro 404). */}
        <Route
          path="*"
          element={
            <p className="mx-auto max-w-2xl px-4 py-16 text-sm text-stone-600">
              Página no encontrada (404).
            </p>
          }
        />
      </Routes>
    </div>
  );
}
