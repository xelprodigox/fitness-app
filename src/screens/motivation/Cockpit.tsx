import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { profileData } from '../../db/db';
import { formatDayKey } from '../../lib/dates';
import { scoreColor } from '../../lib/score';
import { WEEKDAYS } from '../../profile/model';
import { usePlan } from '../../plan/hooks';
import type { MotivationState } from '../../motivation/hooks';

/*
 * Heute auf einen Blick: drei Ringe (Woche, Energie, Level) und die Woche Montag bis Sonntag.
 * Farbe hat eine Bedeutung: Blau = Training, Grün/Gelb/Rot = Befinden, Akzent = Level.
 */

/** Ring mit Füllung 0–1. Die Füllung läuft beim Öffnen einmal hoch. */
export function Ring({
  value,
  color,
  children,
  size = 92,
  stroke = 7,
  className = '',
}: {
  value: number;
  color: string;
  children: ReactNode;
  size?: number;
  stroke?: number;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const mid = size / 2;
  return (
    <span className={`ring ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={mid} cy={mid} r={r} strokeWidth={stroke} />
        {v > 0 && (
          <circle
            className="ring-fill"
            cx={mid}
            cy={mid}
            r={r}
            strokeWidth={stroke}
            stroke={color}
            strokeDasharray={`${c} ${c}`}
            style={{ ['--ring-c' as string]: c, ['--ring-off' as string]: c * (1 - v) }}
            transform={`rotate(-90 ${mid} ${mid})`}
          />
        )}
      </svg>
      <span className="ring-center">{children}</span>
    </span>
  );
}

function RingStat({
  to,
  label,
  sub,
  value,
  color,
  big,
  unit,
  aria,
  className = '',
}: {
  to: string;
  label: string;
  sub: string;
  value: number;
  color: string;
  big: string;
  unit?: string;
  aria: string;
  className?: string;
}) {
  return (
    <Link to={to} className={`ring-stat ${className}`} aria-label={aria}>
      <Ring value={value} color={color}>
        <span className="ring-value num">{big}</span>
        {unit && <span className="ring-unit num">{unit}</span>}
      </Ring>
      <span className="ring-label">{label}</span>
      <span className="ring-sub">{sub}</span>
    </Link>
  );
}

const weekdayShort = (d: number) => WEEKDAYS[d].short;

export function Cockpit({ m }: { m: MotivationState }) {
  const { profile } = useApp();
  const data = profileData(profile);
  const planned = Math.max(1, data.sessionsPerWeek + data.fixedSessions.length);
  const week = m.facts.weekSessions;
  const last = m.checkins.find((c) => !c.quick && typeof c.energy === 'number');
  const { current, progress, next } = m.level;
  const pct = Math.round(progress * 100);

  return (
    <section className="cockpit card" aria-label="Deine Woche auf einen Blick">
      <div className="rings">
        <RingStat
          to="/training"
          className="ring-stat--week"
          label="Woche"
          sub={week === 1 ? 'Einheit' : 'Einheiten'}
          value={week / planned}
          color="var(--c-train)"
          big={String(week)}
          unit={`/${planned}`}
          aria={`Diese Woche: ${week} von ${planned} Einheiten`}
        />
        {last ? (
          <RingStat
            to="/checkin"
            className="ring-stat--energy"
            label="Energie"
            sub={`am ${formatDayKey(last.date).slice(0, 6)}`}
            value={last.energy! / 10}
            color={scoreColor(last.energy!)}
            big={String(last.energy)}
            unit="/10"
            aria={`Energie beim letzten Check-in am ${formatDayKey(last.date)}: ${last.energy} von 10`}
          />
        ) : (
          <RingStat
            to="/checkin"
            className="ring-stat--energy"
            label="Energie"
            sub="noch kein Check-in"
            value={0}
            color="var(--c-good)"
            big="–"
            aria="Energie: noch kein Check-in"
          />
        )}
        <RingStat
          to="/level"
          className="ring-stat--level"
          label={`Level ${current.level}`}
          sub={current.name}
          value={next ? progress : 1}
          color="var(--accent)"
          big={next ? String(pct) : '★'}
          unit={next ? '%' : undefined}
          aria={next ? `Level ${current.level}, ${current.name}: ${pct} Prozent bis ${next.name}` : `Level ${current.level}, ${current.name}: höchstes Level`}
        />
      </div>
      <WeekStrip />
    </section>
  );
}

/** Montag bis Sonntag: erledigt (gefüllt), geplant (Ring), Ruhetag (Punkt). */
function WeekStrip() {
  const { week } = usePlan();
  if (!week) return null;
  const todayKey = new Date().setHours(0, 0, 0, 0);
  return (
    <ol className="week-strip" aria-label="Diese Woche">
      {week.map((day) => {
        const done = day.planned.some((p) => p.workoutId) || day.fixed.some((f) => f.workoutId) || day.extra.length > 0;
        const plannedCount = day.planned.length + day.fixed.length;
        const isToday = day.date === todayKey;
        const past = day.date < todayKey;
        const state = done ? 'done' : plannedCount ? (past ? 'missed' : 'planned') : 'rest';
        const text = done ? 'erledigt' : plannedCount ? (past ? 'geplant, nicht erledigt' : 'geplant') : 'frei';
        return (
          <li key={day.weekday} className={`ws-day is-${state}${isToday ? ' is-today' : ''}`} aria-label={`${weekdayShort(day.weekday)}: ${text}${isToday ? ' (heute)' : ''}`}>
            <span className="ws-name">{weekdayShort(day.weekday)}</span>
            <span className="ws-mark" aria-hidden="true">
              {done && <Check size={14} strokeWidth={3} />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
