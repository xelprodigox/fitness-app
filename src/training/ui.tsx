import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight } from 'lucide-react';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { useNow } from '../hooks/useNow';
import { Group } from '../components/form';
import { formatClock } from '../lib/time';
import { formatDate, formatWeekday } from '../lib/dates';
import { scoreColor } from '../lib/score';
import { getActiveWorkout } from './repo';
import { workoutTitle, type Workout } from './model';

/*
 * Gemeinsame Bausteine für die Trainings-Bildschirme.
 */

/** Skala 1–10 (Anstrengung, Gefühl). Nochmal tippen hebt die Auswahl auf. */
export function ScalePicker({
  label,
  hint,
  value,
  onChange,
  describe,
  rating = false,
}: {
  label: string;
  hint?: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  describe: (value: number) => string;
  /** Höher = besser: die Auswahl wird grün, gelb oder rot. */
  rating?: boolean;
}) {
  return (
    <Group label={label} hint={hint}>
      <div className="scale" role="radiogroup" aria-label={label}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="scale-btn num"
            role="radio"
            aria-checked={value === n}
            style={rating && value === n ? { ['--scale-c' as string]: scoreColor(n) } : undefined}
            onClick={() => onChange(value === n ? undefined : n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="scale-value" aria-live="polite">
        {value ? `${value} – ${describe(value)}` : 'Optional'}
      </p>
    </Group>
  );
}

/** Gefühl beim Laufen in Worten. */
export function feelingLabel(n: number): string {
  if (n <= 2) return 'richtig zäh';
  if (n <= 4) return 'zäh';
  if (n <= 6) return 'okay';
  if (n <= 8) return 'gut';
  return 'lief super';
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Dauer-Eingabe mit zwei Feldern (Minuten, Sekunden) – auf dem iPhone mit Ziffernblock,
 * der keinen Doppelpunkt hat. Gibt Sekunden zurück, undefined (leer) oder NaN (ungültig).
 */
export function DurationField({
  label,
  hint,
  error,
  value,
  onChange,
  minutesOnly,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: number | undefined;
  onChange: (sec: number | undefined) => void;
  /** Nur Minuten (z. B. für Padel). */
  minutesOnly?: boolean;
}) {
  const id = useId();
  const fromValue = (v: number | undefined) =>
    v === undefined || Number.isNaN(v) ? ['', ''] : [String(Math.floor(v / 60)), v % 60 === 0 && minutesOnly ? '' : pad2(Math.round(v % 60))];
  const [[min, sec], setText] = useState(() => fromValue(value));
  const lastSent = useRef(value);

  useEffect(() => {
    if (value !== lastSent.current && !(Number.isNaN(value) && Number.isNaN(lastSent.current))) {
      lastSent.current = value;
      setText(fromValue(value));
    }
    // fromValue hängt nur von minutesOnly ab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emit = (m: string, s: string) => {
    setText([m, s]);
    const mt = m.trim();
    const st = s.trim();
    let result: number | undefined;
    if (mt === '' && st === '') result = undefined;
    else if (!/^\d*$/.test(mt) || !/^\d*$/.test(st) || Number(st || 0) >= 60) result = Number.NaN;
    else result = Number(mt || 0) * 60 + Number(st || 0);
    lastSent.current = result;
    onChange(result);
  };

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {hint && <p className="field-hint">{hint}</p>}
      <div className={minutesOnly ? 'duration duration--min' : 'duration'}>
        <div className="input-unit">
          <input
            id={id}
            className="input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={min}
            aria-invalid={error ? true : undefined}
            aria-label={`${label}: Minuten`}
            onChange={(e) => emit(e.target.value, sec)}
          />
          <span className="input-unit-label" aria-hidden="true">
            Min.
          </span>
        </div>
        {!minutesOnly && (
          <div className="input-unit">
            <input
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={sec}
              placeholder="00"
              aria-invalid={error ? true : undefined}
              aria-label={`${label}: Sekunden`}
              onChange={(e) => emit(min, e.target.value)}
            />
            <span className="input-unit-label" aria-hidden="true">
              Sek.
            </span>
          </div>
        )}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Gelaufene Zeit einer Einheit (bei Laufen: Stoppuhr). */
export function elapsedSec(w: Workout, now: number): number {
  if (w.type === 'lauf' && w.stopwatch) {
    const sw = w.stopwatch;
    return (sw.accumulatedMs + (sw.runningSince ? now - sw.runningSince : 0)) / 1000;
  }
  return (now - w.startedAt) / 1000;
}

/** Nach dieser Zeit gilt eine laufende Einheit als "vergessen". */
export const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

/** Leiste "Läuft gerade" – auf Heute und Training. */
export function ActiveWorkoutBanner() {
  const { profileId } = useApp();
  const active = useLiveQuery(() => getActiveWorkout(db, profileId), [profileId]);
  const now = useNow(1000, !!active);
  if (!active) return null;
  const stale = now - active.startedAt > STALE_AFTER_MS;
  return (
    <Link to={`/training/live/${active.id}`} className={`live-banner${stale ? ' is-stale' : ''}`}>
      <span className="live-dot" aria-hidden="true" />
      <span className="live-banner-text">
        <strong>{stale ? 'Noch offen' : 'Läuft gerade'}: {workoutTitle(active)}</strong>
        <span className="live-banner-sub num">
          {stale
            ? `Seit ${formatWeekday(active.startedAt)}, ${formatDate(active.startedAt)} – abschließen oder verwerfen`
            : formatClock(elapsedSec(active, now))}
        </span>
      </span>
      <span className="live-banner-go">
        {stale ? 'Öffnen' : 'Weiter'} <ChevronRight size={18} aria-hidden="true" />
      </span>
    </Link>
  );
}

/** Kopfzeile der Live-Bildschirme: Zurück, Titel, Zeit, Beenden. */
export function LiveHeader({
  title,
  clock,
  onBack,
  onFinish,
  finishLabel = 'Beenden',
  wakeLock,
}: {
  title: string;
  clock?: string;
  onBack: () => void;
  onFinish?: () => void;
  finishLabel?: string;
  wakeLock?: boolean;
}) {
  return (
    <header className="live-head">
      <div className="live-head-row">
        <button type="button" className="back-link live-back" onClick={onBack}>
          <span aria-hidden="true">‹</span> Training
        </button>
        {onFinish && (
          <button type="button" className="btn btn-primary live-finish" onClick={onFinish}>
            {finishLabel}
          </button>
        )}
      </div>
      <h1 className="live-title">{title}</h1>
      {(clock || wakeLock) && (
        <p className="live-meta">
          {clock && <span className="num">{clock}</span>}
          {wakeLock && <span className="live-wake">Bildschirm bleibt an</span>}
        </p>
      )}
    </header>
  );
}
