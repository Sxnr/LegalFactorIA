import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import './index.css';

// Puerta de entrada: conecta el HTML (index.html) con el árbol de React.
// Sin este archivo, React no sabe DÓNDE renderizar.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
