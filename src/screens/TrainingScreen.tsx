import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, ChevronRight, Dumbbell, Footprints, Goal, TableTennis, Timer, type LucideIcon } from 'lucide-react';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { Upcoming } from '../components/Upcoming';
import { formatDate } from '../lib/dates';
import { unlockAudio } from '../lib/sound';
import { findExercise } from '../training/exercises';
import { createWorkout, getActiveWorkout, listCustomExercises, listWorkouts, saveWorkout } from '../training/repo';
import { WORKOUT_TYPES, workoutTitle, type WorkoutType } from '../training/model';
import { summaryLine } from '../training/summary';
import { ActiveWorkoutBanner } from '../training/ui';

/*
 * Training: Einheit starten oder eintragen, laufende Einheit fortsetzen, Verlauf mit Filter.
 */

const PAGE = 30;

const weekdayShort = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });

/** "02.12." im aktuellen Jahr, sonst "02.12.25". */
function shortDate(ts: number): string {
  const d = formatDate(ts);
  return new Date(ts).getFullYear() === new Date().getFullYear() ? d.slice(0, 6) : d.slice(0, 6) + d.slice(8);
}

export function TrainingScreen() {
  const { profileId } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<WorkoutType | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const active = useLiveQuery(() => getActiveWorkout(db, profileId), [profileId]);
  // Eine Zeile mehr laden, um zu wissen, ob es weitere gibt.
  const list = useLiveQuery(() => listWorkouts(db, profileId, limit + 1, filter ?? undefined), [profileId, limit, filter]);
  const custom = useLiveQuery(() => listCustomExercises(db, profileId), [profileId]) ?? [];
  const anyWorkout = useLiveQuery(() => listWorkouts(db, profileId, 1), [profileId]);

  const startLive = async (type: 'gym' | 'lauf') => {
    unlockAudio();
    const running = await getActiveWorkout(db, profileId);
    if (running) {
      navigate(`/training/live/${running.id}`);
      return;
    }
    const w = createWorkout(profileId, { type }, { live: true });
    await saveWorkout(db, w);
    navigate(`/training/live/${w.id}`);
  };

  const tiles: { label: string; sub: string; icon: LucideIcon; onClick: () => void; live?: boolean }[] = [
    { label: 'Gym', sub: 'Sätze live abhaken', icon: Dumbbell, onClick: () => void startLive('gym'), live: true },
    { label: 'Laufen', sub: 'Mit Stoppuhr', icon: Footprints, onClick: () => void startLive('lauf'), live: true },
    { label: 'Intervalle', sub: 'Timer mit Tönen', icon: Timer, onClick: () => navigate('/training/intervall'), live: true },
    { label: 'Padel', sub: 'Eintragen', icon: TableTennis, onClick: () => navigate('/training/nachtragen/padel') },
    { label: 'Fußball', sub: 'Eintragen', icon: Goal, onClick: () => navigate('/training/nachtragen/fussball') },
    { label: 'Andere Sportart', sub: 'Eintragen', icon: Activity, onClick: () => navigate('/training/nachtragen/andere') },
  ];

  const shown = list?.slice(0, limit) ?? [];
  const hasMore = (list?.length ?? 0) > limit;

  return (
    <main className="screen">
      <h1 className="screen-title">Training</h1>

      <ActiveWorkoutBanner />

      <section aria-labelledby="start-title">
        <h2 id="start-title" className="visually-hidden">
          Einheit starten
        </h2>
        {active && <p className="section-text start-blocked">Es läuft schon eine Einheit. Beende sie, bevor du eine neue live startest.</p>}
        <div className="tiles">
          {tiles.map(({ label, sub, icon: Icon, onClick, live }) => (
            <button key={label} type="button" className="tile" onClick={onClick} disabled={!!active && live}>
              <Icon size={30} aria-hidden="true" />
              <span className="tile-label">{label}</span>
              <span className="tile-sub">{sub}</span>
            </button>
          ))}
        </div>
        <div className="btn-row">
          <Link to="/training/nachtragen/gym" className="btn btn-quiet">
            Vergessen mitzuschreiben? Nachtragen
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="history-title">
        <h2 id="history-title" className="section-title">
          Verlauf
        </h2>
        {anyWorkout && anyWorkout.length > 0 && (
          <div className="chips filter-chips" role="radiogroup" aria-label="Nach Sportart filtern">
            {[{ id: null, label: 'Alle' }, ...WORKOUT_TYPES.map((t) => ({ id: t.id, label: t.id === 'andere' ? 'Andere' : t.label }))].map((t) => (
              <button
                key={t.label}
                type="button"
                role="radio"
                className="chip"
                aria-checked={filter === t.id}
                onClick={() => {
                  setFilter(t.id);
                  setLimit(PAGE);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
        {list && shown.length === 0 && (
          <p className="section-text">
            {filter ? 'Dazu gibt es noch keine Einheit.' : 'Noch keine Einheit. Deine erste ist nur einen Tipp entfernt.'}
          </p>
        )}
        <ul className="history">
          {shown.map((w) => (
            <li key={w.id}>
              <Link to={`/training/einheit/${w.id}`} className="history-row">
                <span className="history-date num">
                  <span>{weekdayShort.format(w.startedAt).replace('.', '')}</span>
                  <span>{shortDate(w.startedAt)}</span>
                </span>
                <span className="history-main">
                  <span className="history-title">{workoutTitle(w)}</span>
                  <span className="history-sub num">{summaryLine(w, (id) => findExercise(id, custom))}</span>
                </span>
                <ChevronRight size={20} className="row-chevron" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        {hasMore && (
          <div className="btn-row">
            <button type="button" className="btn btn-secondary btn-block" onClick={() => setLimit(limit + PAGE)}>
              Mehr anzeigen
            </button>
          </div>
        )}
      </section>

      <section className="section" aria-label="Was hier noch hinkommt">
        <Upcoming items={[{ phase: 4, text: 'Dein Wochenplan mit „Warum?“-Erklärungen, Einheiten direkt aus dem Plan starten' }]} />
      </section>
    </main>
  );
}
