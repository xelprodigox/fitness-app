import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, Trophy } from 'lucide-react';
import { db } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDecimal } from '../../profile/model';
import { formatDate, formatWeekday } from '../../lib/dates';
import { formatClock, formatDuration, formatPace, formatTimeOfDay, paceSecPerKm } from '../../lib/time';
import { findExercise } from '../../training/exercises';
import { describeConfig, describeWarmCool } from '../../training/intervals';
import { formatSet, recordsInWorkout, RECORD_LABELS, type RecordKind } from '../../training/records';
import { deleteWorkout, exerciseHistory, listCustomExercises, type ExerciseHistory } from '../../training/repo';
import { rpeLabel, workoutTitle, type GymWorkout } from '../../training/model';
import { gymStats } from '../../training/summary';
import { feelingLabel } from '../../training/ui';
import { NotFound } from './LiveScreen';
import { useMotivation } from '../../motivation/hooks';
import { Quote } from '../motivation/Motivation';

/*
 * Eine fertige Einheit ansehen, bearbeiten oder löschen.
 */

export function WorkoutDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const fresh = params.get('neu') === '1';
  const { profileId } = useApp();
  const navigate = useNavigate();
  const workout = useLiveQuery(async () => (await db.workouts.get(id ?? '')) ?? null, [id]);
  const custom = useLiveQuery(() => listCustomExercises(db, profileId), [profileId]) ?? [];
  const [deleting, setDeleting] = useState(false);

  // Für Bestleistungen: frühere Sätze der Übungen dieser Einheit.
  const [history, setHistory] = useState<ExerciseHistory | null>(null);
  const gymKey = workout?.type === 'gym' ? `${workout.id}|${workout.startedAt}|${workout.exerciseIds.join(',')}` : '';
  useEffect(() => {
    if (!workout || workout.type !== 'gym') return;
    void exerciseHistory(db, profileId, workout.exerciseIds, workout.startedAt, workout.id).then(setHistory);
    // gymKey fasst die relevanten Werte zusammen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymKey, profileId]);

  const m = useMotivation();
  const exerciseOf = (exId: string) => findExercise(exId, custom);
  const records = useMemo(
    () => (workout?.type === 'gym' && history ? recordsInWorkout(workout, history.sets, (x) => findExercise(x, custom)) : new Map<string, RecordKind>()),
    [workout, history, custom],
  );

  if (workout === undefined) return null;
  if (workout === null) return <NotFound />;
  if (workout.status === 'aktiv') {
    return (
      <main className="screen">
        <p className="screen-intro">Diese Einheit läuft noch.</p>
        <div className="btn-row">
          <Link className="btn btn-primary" to={`/training/live/${workout.id}`}>
            Zur Einheit
          </Link>
        </div>
      </main>
    );
  }

  // Punkte, die diese Einheit gebracht hat (Einheit, Wochenziel, Bestleistung).
  const xpGained = m
    ? m.events.filter((e) => e.at === workout.startedAt && e.kind !== 'checkin' && e.kind !== 'photos').reduce((sum, e) => sum + e.xp, 0)
    : 0;

  const remove = async () => {
    await deleteWorkout(db, workout.id);
    navigate('/training', { replace: true });
  };

  const stats: { label: string; value: string }[] = [];
  if (workout.durationSec) stats.push({ label: 'Dauer', value: workout.type === 'lauf' ? formatClock(workout.durationSec) : formatDuration(workout.durationSec) });
  if (workout.type === 'gym') {
    const s = gymStats(workout, exerciseOf);
    stats.push({ label: 'Übungen', value: String(s.exercises) }, { label: 'Sätze', value: String(s.sets) });
    if (s.tonnageKg > 0) stats.push({ label: 'Bewegtes Gewicht', value: `${s.tonnageKg.toLocaleString('de-DE')} kg` });
  }
  if (workout.type === 'lauf') {
    if (workout.distanceKm) stats.unshift({ label: 'Strecke', value: `${formatDecimal(workout.distanceKm, 2)} km` });
    if (workout.distanceKm && workout.durationSec) stats.push({ label: 'Tempo', value: formatPace(paceSecPerKm(workout.durationSec, workout.distanceKm)) });
    if (workout.avgHr) stats.push({ label: 'Ø Puls', value: `${workout.avgHr} /Min.` });
  }
  if (workout.type === 'intervall') stats.push({ label: 'Runden', value: `${workout.completedRounds} von ${workout.config.rounds}` });

  return (
    <main className="screen">
      <Link to="/training" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Training
      </Link>

      {fresh && (
        <div className="notice" role="status">
          <p className="notice-title">Gespeichert.</p>
          <p className="notice-text">
            {records.size > 0
              ? `${records.size} ${records.size === 1 ? 'neue Bestleistung' : 'neue Bestleistungen'} heute. Stark.`
              : 'Wieder eine Einheit mehr. Genau so geht Dranbleiben.'}
          </p>
          <Quote situation={records.size > 0 ? 'bestleistung' : 'training'} className="notice-text notice-quote" />
          {xpGained > 0 && (
            <p className="notice-xp num">
              +{xpGained} XP · Level {m!.level.current.level}: {m!.level.current.name}
            </p>
          )}
        </div>
      )}

      <h1 className="screen-title detail-title">{workoutTitle(workout)}</h1>
      <p className="detail-when">
        {formatWeekday(workout.startedAt)}, {formatDate(workout.startedAt)} · {formatTimeOfDay(workout.startedAt)} Uhr
        {workout.source === 'nachgetragen' && ' · nachgetragen'}
      </p>

      <dl className="stats">
        {stats.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd className="num">{s.value}</dd>
          </div>
        ))}
      </dl>

      {workout.type === 'gym' && <GymDetail workout={workout} exerciseOf={exerciseOf} records={records} />}

      {workout.type === 'intervall' && (
        <section className="section section--tight">
          <p className="section-text">{describeConfig(workout.config)}</p>
          {describeWarmCool(workout.config) && <p className="section-text">{describeWarmCool(workout.config)}</p>}
          {workout.splitsSec.length > 0 && (
            <p className="section-text num">Zeiten pro Strecke: {workout.splitsSec.map((s) => formatClock(s)).join(' · ')}</p>
          )}
        </section>
      )}

      <dl className="summary">
        {workout.type === 'lauf' && workout.feeling && (
          <div>
            <dt>Gefühl</dt>
            <dd>
              {workout.feeling} – {feelingLabel(workout.feeling)}
            </dd>
          </div>
        )}
        {workout.rpe && (
          <div>
            <dt>Anstrengung</dt>
            <dd>
              {workout.rpe} – {rpeLabel(workout.rpe)}
            </dd>
          </div>
        )}
        {workout.note && (
          <div>
            <dt>Notiz</dt>
            <dd className="detail-note">{workout.note}</dd>
          </div>
        )}
      </dl>

      <div className="btn-row detail-actions">
        {workout.type === 'gym' && (
          <Link className="btn btn-secondary btn-block" to={`/training/einheit/${workout.id}/saetze`}>
            Sätze bearbeiten
          </Link>
        )}
        <Link className="btn btn-secondary btn-block" to={`/training/einheit/${workout.id}/bearbeiten`}>
          {workout.type === 'gym' ? 'Datum, Dauer, Notiz bearbeiten' : 'Bearbeiten'}
        </Link>
        <button type="button" className="btn btn-danger btn-block" onClick={() => setDeleting(true)}>
          Einheit löschen
        </button>
      </div>

      <ConfirmDialog
        open={deleting}
        title="Einheit löschen?"
        confirmLabel="Löschen"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(false)}
      >
        <p className="dialog-text">Die Einheit wird endgültig gelöscht.</p>
      </ConfirmDialog>
    </main>
  );
}

function GymDetail({
  workout,
  exerciseOf,
  records,
}: {
  workout: GymWorkout;
  exerciseOf: (id: string) => ReturnType<typeof findExercise>;
  records: Map<string, RecordKind>;
}) {
  if (workout.entries.length === 0) {
    return <p className="section-text section">Noch keine Sätze eingetragen.</p>;
  }
  return (
    <section className="section section--tight" aria-label="Übungen">
      {workout.entries.map((entry) => {
        const ex = exerciseOf(entry.exerciseId);
        return (
          <div key={entry.id} className="detail-entry">
            <h2 className="entry-name">{ex.name}</h2>
            <ol className="detail-sets">
              {entry.sets.map((s) => {
                const record = records.get(s.id);
                return (
                  <li key={s.id} className={record ? 'is-record' : undefined}>
                    <span className="num">{formatSet(s, ex)}</span>
                    {s.rir !== undefined && <span className="detail-rir num">RIR {s.rir === 5 ? '5+' : s.rir}</span>}
                    {record && (
                      <span className="detail-record">
                        <Trophy size={16} aria-hidden="true" /> {RECORD_LABELS[record]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
