import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite: el servidor de desarrollo y el build de producción.
export default defineConfig({
  plugins: [react()],
});
