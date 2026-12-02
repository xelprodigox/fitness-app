import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { isIOS, isStandalone } from '../lib/platform';

/** Hinweis, die App auf den Home-Bildschirm zu legen. Erscheint nur im Browser-Tab. */
export function InstallHint() {
  const { profileId, settings } = useApp();
  if (isStandalone() || settings.installHintDismissed) return null;

  const dismiss = () => void db.settings.update(profileId, { installHintDismissed: true });

  return (
    <div className="notice">
      <p className="notice-title">Leg die App auf deinen Home-Bildschirm</p>
      {isIOS() ? (
        <>
          <p className="notice-text">
            Dann läuft sie wie eine echte App, auch offline. Wichtig: Die App auf dem Home-Bildschirm hat einen eigenen
            Speicher. Was du hier im Safari-Tab einträgst, siehst du dort nicht.
          </p>
          <ol className="steps">
            <li>Tippe in Safari auf das Teilen-Symbol (Quadrat mit Pfeil nach oben). Siehst du es nicht, tippe zuerst auf „•••“.</li>
            <li>Wähle „Zum Home-Bildschirm“.</li>
            <li>Falls ein Schalter „Als Web-App öffnen“ erscheint: eingeschaltet lassen. Dann auf „Hinzufügen“ tippen.</li>
          </ol>
        </>
      ) : (
        <p className="notice-text">
          Am iPhone: In Safari auf Teilen und dann „Zum Home-Bildschirm“. Hier im Browser funktioniert die App auch, die
          Daten bleiben dann aber in diesem Browser.
        </p>
      )}
      <div className="btn-row">
        <button className="btn btn-quiet" onClick={dismiss}>
          Ausblenden
        </button>
      </div>
    </div>
  );
}
