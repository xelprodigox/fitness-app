import { useEffect, useState } from 'react';

/**
 * Aktuelle Uhrzeit (ms), die sich regelmäßig aktualisiert – für Timer-Anzeigen.
 * Aktualisiert sich auch sofort, wenn die App wieder in den Vordergrund kommt.
 */
export function useNow(intervalMs = 250, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    tick();
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [intervalMs, active]);
  return now;
}
