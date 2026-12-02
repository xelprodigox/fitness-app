import { useEffect, useState } from 'react';

/*
 * Bildschirm anlassen, solange ein Training läuft ("Wake Lock").
 * Wird von iOS beim Sperren oder Wechseln der App aufgehoben – deshalb fragen wir beim
 * Zurückkommen automatisch neu an. Gibt zurück, ob der Bildschirm gerade angehalten wird.
 */
export function useWakeLock(enabled: boolean): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let stopped = false;

    const request = async () => {
      if (stopped || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
      try {
        const s = await navigator.wakeLock.request('screen');
        if (stopped) {
          void s.release();
          return;
        }
        sentinel = s;
        setActive(true);
        s.addEventListener('release', () => setActive(false));
      } catch {
        setActive(false);
      }
    };

    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', request);
      if (sentinel && !sentinel.released) void sentinel.release();
      setActive(false);
    };
  }, [enabled]);

  return active;
}
