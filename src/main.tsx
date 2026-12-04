import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyCachedAccent } from './lib/accent';
import { requestPersistentStorage, requestPersistentStorageOnFirstTap } from './lib/storage';
import './styles/app.css';
import './styles/training.css';
import './styles/plan.css';
import './styles/checkin.css';
import './styles/motivation.css';
import './styles/progress.css';

// Gemerkte Akzentfarbe sofort setzen (vor dem ersten Bild).
applyCachedAccent();

// Browser bitten, die Daten dauerhaft zu behalten (beim Start und noch einmal beim ersten Tipp).
void requestPersistentStorage();
requestPersistentStorageOnFirstTap();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
