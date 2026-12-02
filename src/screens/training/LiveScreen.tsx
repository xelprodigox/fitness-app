import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { db } from '../../db/db';
import type { Workout } from '../../training/model';
import { GymSession } from './GymSession';
import { RunLive } from './RunLive';
import { IntervalLive } from './IntervalLive';

/*
 * Lädt eine Einheit und zeigt den passenden Live-Bildschirm.
 * Route /training/live/:id (laufend) und /training/einheit/:id/saetze (Gym-Sätze bearbeiten).
 */

export function LiveScreen() {
  const { id } = useParams();
  const [workout, setWorkout] = useState<Workout | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void db.workouts.get(id ?? '').then((w) => {
      if (!cancelled) setWorkout(w ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (workout === undefined) return null;
  if (workout === null) return <NotFound />;

  // Gym: live oder nachträglich (gleicher Bildschirm).
  if (workout.type === 'gym') return <GymSession key={workout.id} initial={workout} />;
  // Andere Sportarten haben keinen Live-Bildschirm; fertige Einheiten zeigen die Übersicht.
  if (workout.status === 'fertig') return <Navigate to={`/training/einheit/${workout.id}`} replace />;
  if (workout.type === 'lauf') return <RunLive key={workout.id} initial={workout} />;
  if (workout.type === 'intervall') return <IntervalLive key={workout.id} initial={workout} />;
  return <Navigate to={`/training/einheit/${workout.id}`} replace />;
}

export function NotFound() {
  return (
    <main className="screen">
      <h1 className="screen-title">Nicht gefunden</h1>
      <p className="screen-intro">Diese Einheit gibt es nicht mehr. Vielleicht wurde sie gelöscht.</p>
      <div className="btn-row">
        <Link to="/training" className="btn btn-secondary">
          Zum Training
        </Link>
      </div>
    </main>
  );
}
