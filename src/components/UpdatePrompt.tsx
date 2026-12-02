import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Zeigt oben eine Leiste, wenn eine neue Version der App bereitliegt.
 * Erst der Tipp auf "Aktualisieren" lädt sie – so wird nie mitten im Training neu geladen.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Bei jedem Zurückkehren in die App kurz nach einer neuen Version schauen.
      const check = () => {
        if (document.visibilityState === 'visible') void registration.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', check);
    },
  });

  // Seite nach dem Update-Tipp neu laden, sobald die neue Version aktiv ist.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let reloaded = false;
    const onChange = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onChange);
  }, []);

  if (!needRefresh) return null;

  return (
    <div className="screen" style={{ paddingBottom: 0 }}>
      <div className="notice" role="status">
        <p className="notice-title">Eine neue Version ist da</p>
        <p className="notice-text">Deine Daten bleiben dabei erhalten.</p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => void updateServiceWorker(true)}>
            Aktualisieren
          </button>
        </div>
      </div>
    </div>
  );
}
