import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyCachedAccent } from './lib/accent';
import { requestPersistentStorage } from './lib/storage';
import './styles/app.css';

// Gemerkte Akzentfarbe sofort setzen (vor dem ersten Bild).
applyCachedAccent();

// Browser bitten, die Daten dauerhaft zu behalten.
void requestPersistentStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
