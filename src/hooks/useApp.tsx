import { createContext, useContext, type ReactNode } from 'react';
import type { Profile, Settings } from '../db/db';

/*
 * Gemeinsame App-Daten für alle Bildschirme: welches Profil aktiv ist und seine Einstellungen.
 * Die Einstellungen kommen "live" aus der Datenbank – ändert man etwas, aktualisiert sich die Anzeige.
 */

export interface AppState {
  profileId: string;
  profile: Profile;
  settings: Settings;
  firstStartAt: number;
  /** Nach Import oder Löschen aufrufen: stellt sicher, dass ein Profil existiert, und lädt neu. */
  reloadProfile: () => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ value, children }: { value: AppState; children: ReactNode }) {
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp außerhalb von AppProvider');
  return ctx;
}
