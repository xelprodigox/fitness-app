import { useCallback, useEffect, useRef, useState } from 'react';
import { createHashRouter, Navigate, Outlet, RouterProvider, useLocation, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Profile, type Settings } from './db/db';
import { ensureProfile, getFirstStart } from './db/init';
import { AppProvider } from './hooks/useApp';
import { applyAccent } from './lib/accent';
import { setSoundEnabled } from './lib/sound';
import { useApp } from './hooks/useApp';
import { getActiveWorkout } from './training/repo';
import { STALE_AFTER_MS } from './training/ui';
import { TabBar } from './components/TabBar';
import { UpdatePrompt } from './components/UpdatePrompt';
import { HeuteScreen } from './screens/HeuteScreen';
import { TrainingScreen } from './screens/TrainingScreen';
import { FortschrittScreen } from './screens/FortschrittScreen';
import { CheckinScreen } from './screens/CheckinScreen';
import { ProfilScreen } from './screens/ProfilScreen';
import { BackupScreen } from './screens/BackupScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfilEditScreen } from './screens/ProfilEditScreen';
import { LiveScreen } from './screens/training/LiveScreen';
import { IntervalSetup } from './screens/training/IntervalSetup';
import { LogEditScreen, LogNewScreen } from './screens/training/WorkoutForm';
import { WorkoutDetail } from './screens/training/WorkoutDetail';
import { PlanBuilder } from './screens/plan/PlanBuilder';
import { PlanScreen } from './screens/plan/PlanScreen';
import { PlanSessionScreen } from './screens/plan/PlanSessionScreen';
import { SourcesScreen } from './screens/plan/SourcesScreen';
import { CheckinEditScreen, CheckinNewScreen } from './screens/checkin/CheckinForm';
import { CheckinDetail } from './screens/checkin/CheckinDetail';
import { PhotoCompare } from './screens/checkin/PhotoCompare';
import { LevelScreen } from './screens/motivation/LevelScreen';
import { QuotesScreen } from './screens/motivation/QuotesScreen';

/*
 * Navigation über den Teil nach dem "#" in der Adresse (z. B. …/#/profil).
 * Vorteil: funktioniert auf GitHub Pages und offline ohne Server-Einstellungen.
 */
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/heute" replace /> },
      { path: 'heute', element: <HeuteScreen /> },
      { path: 'training', element: <TrainingScreen /> },
      { path: 'training/live/:id', element: <LiveScreen /> },
      { path: 'training/intervall', element: <IntervalSetup /> },
      { path: 'training/nachtragen/:type', element: <LogNewScreen /> },
      { path: 'training/einheit/:id', element: <WorkoutDetail /> },
      { path: 'training/einheit/:id/bearbeiten', element: <LogEditScreen /> },
      { path: 'training/einheit/:id/saetze', element: <LiveScreen /> },
      { path: 'training/plan', element: <PlanScreen /> },
      { path: 'training/plan/neu', element: <PlanBuilder /> },
      { path: 'training/plan/bearbeiten/:planId', element: <PlanBuilder /> },
      { path: 'training/plan/:sessionId', element: <PlanSessionScreen /> },
      { path: 'training/quellen', element: <SourcesScreen /> },
      { path: 'fortschritt', element: <FortschrittScreen /> },
      { path: 'fortschritt/fotos', element: <PhotoCompare /> },
      { path: 'checkin', element: <CheckinScreen /> },
      { path: 'checkin/neu', element: <CheckinNewScreen /> },
      { path: 'checkin/:id', element: <CheckinDetail /> },
      { path: 'checkin/:id/bearbeiten', element: <CheckinEditScreen /> },
      { path: 'profil', element: <ProfilScreen /> },
      { path: 'profil/backup', element: <BackupScreen /> },
      { path: 'profil/sprueche', element: <QuotesScreen /> },
      { path: 'level', element: <LevelScreen /> },
      { path: 'profil/:section', element: <ProfilEditScreen /> },
      { path: '*', element: <Navigate to="/heute" replace /> },
    ],
  },
]);

function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profileId } = useApp();
  // Beim Wechsel des Bereichs nach oben scrollen.
  // (Geschweifte Klammern wichtig: neuere Browser geben bei scrollTo ein Promise zurück,
  // und React erlaubt als Rückgabe eines Effects nur eine Aufräum-Funktion.)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Beim Öffnen der App: Läuft noch eine Einheit (z. B. weil iOS die App im Hintergrund beendet hat),
  // direkt dorthin zurück. Nur einmal pro Start und nur, wenn die App auf der Startseite öffnet.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    if (pathname !== '/heute' && pathname !== '/') return;
    void getActiveWorkout(db, profileId).then((active) => {
      if (active && Date.now() - active.startedAt < STALE_AFTER_MS) navigate(`/training/live/${active.id}`);
    });
    // Nur beim ersten Anzeigen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Während einer Live-Einheit keine Leiste unten: mehr Platz, keine versehentlichen Tipper.
  const focus = pathname.startsWith('/training/live/');

  return (
    <div className={focus ? 'app app--focus' : 'app'}>
      <UpdatePrompt />
      <Outlet />
      {!focus && <TabBar />}
    </div>
  );
}

export default function App() {
  const [boot, setBoot] = useState<{ profileId: string; firstStartAt: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reloadProfile = useCallback(async () => {
    const profileId = await ensureProfile(db);
    const firstStartAt = await getFirstStart(db);
    setBoot({ profileId, firstStartAt });
  }, []);

  useEffect(() => {
    reloadProfile().catch((err: unknown) => {
      console.error(err);
      setError(
        'Die Datenbank konnte nicht geöffnet werden. Falls du im privaten Modus surfst: Öffne die App normal oder vom Home-Bildschirm.',
      );
    });
  }, [reloadProfile]);

  // Profil und Einstellungen "live": Jede Änderung in der Datenbank aktualisiert die Anzeige.
  const loaded = useLiveQuery(async () => {
    if (!boot) return undefined;
    const [settings, profile] = await Promise.all([db.settings.get(boot.profileId), db.profiles.get(boot.profileId)]);
    return settings && profile ? { settings, profile } : undefined;
  }, [boot?.profileId]);

  // Letzten vollständigen Stand behalten, solange nach Import/Löschen neu geladen wird –
  // so bleibt der aktuelle Bildschirm stehen statt kurz zu verschwinden.
  const last = useRef<{ settings: Settings; profile: Profile } | undefined>(undefined);
  if (loaded) last.current = loaded;
  const current = loaded ?? last.current;

  useEffect(() => {
    if (current) applyAccent(current.settings.accent);
  }, [current?.settings.accent]);

  useEffect(() => {
    setSoundEnabled(!current?.settings.soundOff);
  }, [current?.settings.soundOff]);

  if (error) {
    return (
      <main className="screen">
        <h1 className="screen-title">Fehler beim Start</h1>
        <p className="screen-intro">{error}</p>
      </main>
    );
  }

  // Nur ganz kurz beim allerersten Start, bis Profil und Einstellungen geladen sind.
  if (!boot || !current) return null;

  return (
    <AppProvider value={{ ...boot, settings: current.settings, profile: current.profile, reloadProfile }}>
      {/* Ohne abgeschlossene Einrichtung zuerst die Einrichtung zeigen. */}
      {current.profile.onboardedAt ? <RouterProvider router={router} /> : <OnboardingScreen />}
    </AppProvider>
  );
}
