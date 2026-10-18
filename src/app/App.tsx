import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes';

// App.tsx es solo el "edificio": monta el router y nada más.
// Toda la lógica de rutas vive en routes.tsx.
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
