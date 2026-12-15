import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { requestPersistentStorage, requestPersistentStorageOnFirstTap } from './lib/storage';
import './styles/app.css';
import './styles/training.css';
import './styles/plan.css';
import './styles/checkin.css';
import './styles/motivation.css';
import './styles/progress.css';

// Bis Version 2.0 war die Akzentfarbe wählbar und im Browser-Speicher gemerkt. Ab 2.1 sind die Farben fest.
try {
  localStorage.removeItem('accent');
} catch {
  /* privat/gesperrt – egal */
}

// Browser bitten, die Daten dauerhaft zu behalten (beim Start und noch einmal beim ersten Tipp).
void requestPersistentStorage();
requestPersistentStorageOnFirstTap();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
