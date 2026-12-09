import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { formatRest } from '../lib/time';
import { formatDecimal } from '../profile/model';
import { findExercise, type Exercise } from '../training/exercises';
import { describeConfig } from '../training/intervals';
import { estimateMinutes } from './engine';
import { formatRange, formatRir, type Plan, type PlannedExercise, type PlannedSession } from './model';
import { REGION_BY_ID } from './slots';
import { SOURCES } from './sources';
import { WHY, type Why, type WhyId } from './why';

/*
 * Bausteine für die Plan-Bildschirme: "Warum?"-Knopf, Hinweis zur medizinischen Beratung, Kurztexte.
 */

/** Quellen einer Begründung als kurzer Text. */
export function whySourceLine(why: Why): string {
  const names = why.sources.map((s) => SOURCES[s].short);
  if ('rule' in why && why.rule) return names.length > 0 ? `Faustregel der App · Hintergrund: ${names.join(', ')}` : 'Faustregel der App (keine Studie)';
  return `Quelle: ${names.join(', ')}`;
}

function WhyItem({ id }: { id: WhyId }) {
  const why: Why = WHY[id];
  return (
    <div className="why-item">
      <p className="why-title">{why.title}</p>
      <p className="why-text">{why.text}</p>
      <p className="why-source">{whySourceLine(why)}</p>
    </div>
  );
}

/** Aufklappbarer "Warum?"-Knopf mit 1–3 Begründungen. */
export function WhyButton({ ids, label = 'Warum?', extra }: { ids: WhyId[]; label?: string; extra?: string[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const unique = [...new Set(ids)];
  if (unique.length === 0 && !extra?.length) return null;
  return (
    <div className="why">
      <button type="button" className="why-btn" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
        <HelpCircle size={18} aria-hidden="true" />
        {label}
        <ChevronDown size={16} aria-hidden="true" className="why-chevron" />
      </button>
      {open && (
        <div className="why-panel" id={panelId}>
          {extra?.map((t) => (
            <p key={t} className="why-text">
              {t}
            </p>
          ))}
          {unique.map((id) => (
            <WhyItem key={id} id={id} />
          ))}
          <Link to="/training/quellen" className="why-more">
            Alle Quellen ansehen
          </Link>
        </div>
      )}
    </div>
  );
}

/** Hinweis: keine medizinische Beratung. */
export function Disclaimer() {
  return (
    <p className="disclaimer">
      Keine medizinische Beratung. Bei Schmerzen, Vorerkrankungen oder Unsicherheit frag bitte deine Ärztin oder deinen Arzt.
    </p>
  );
}

/** "3 × 8–12 Wdh. · RIR 2–3 · Pause 2:00" */
export function describePlanned(e: Pick<PlannedExercise, 'sets' | 'repMin' | 'repMax' | 'rirMin' | 'rirMax' | 'restSec'>, exercise: Exercise): string {
  const sec = exercise.unit === 'sek';
  const parts = [`${e.sets} × ${formatRange(e.repMin, e.repMax)} ${sec ? 'Sek.' : 'Wdh.'}`];
  if (!sec) parts.push(formatRir(e));
  parts.push(`Pause ${formatRest(e.restSec)}`);
  return parts.join(' · ');
}

/** Kurzbeschreibung einer geplanten Einheit, z. B. "6 Übungen · ca. 50 Min." */
export function sessionSummary(s: PlannedSession): string {
  if (s.kind === 'kraft') return `${s.exercises.length} Übungen · ca. ${estimateMinutes(s.exercises)} Min.`;
  if (s.kind === 'lauf') return `${s.run?.minutes ?? 30} Min. locker`;
  return s.interval ? describeConfig(s.interval.config) : 'Intervalle';
}

/**
 * Warum diese Übung so geplant ist: Wiederholungen, Reserve, Pause, Steigerung.
 * (Die Auswahl der Übungen erklärt „Warum diese Einheit?“ – so bleibt das Feld kurz.)
 */
export function exerciseWhy(exercise: Exercise, e: PlannedExercise, careful: boolean, short: boolean): WhyId[] {
  const ids: WhyId[] = [];
  if (exercise.unit === 'sek') ids.push('repsTime');
  else if (exercise.equipment === 'koerper') ids.push('repsBodyweight');
  else ids.push(exercise.compound ? 'repsCompound' : 'repsIsolation');
  // Empfehlung für diesen Bereich (z. B. obere Brust: schräg drücken).
  const option = REGION_BY_ID.get(e.slot)?.options.find((o) => o.exerciseId === e.exerciseId);
  if (option?.why) ids.unshift(option.why);
  if (exercise.unit !== 'sek') ids.push(careful ? 'rirBeginner' : 'rir');
  // Kleine Übungen nah an die Grenze (RIR 0–1).
  if (exercise.unit === 'wdh' && !exercise.compound && e.rirMin <= 1) ids.push('rirIsolation');
  ids.push(short ? 'restShort' : 'rest');
  if (e.restSec && exercise.unit !== 'sek') ids.push('progression');
  return ids;
}

/** Name eines Plans; ältere Pläne haben keinen. */
export function planTitle(plan: Pick<Plan, 'name'>): string {
  return plan.name ?? 'Plan ohne Schwerpunkt';
}

/** Name einer Übung im Plan (auch eigene Übungen). */
export function plannedName(e: PlannedExercise, custom: Exercise[]): string {
  return findExercise(e.exerciseId, custom).name;
}

/** "6,8 km" */
export function km(n: number): string {
  return `${formatDecimal(n, 1)} km`;
}
