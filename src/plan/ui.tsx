import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { formatRest } from '../lib/time';
import { formatDecimal } from '../profile/model';
import type { Exercise, Muscle } from '../training/exercises';
import { describeConfig } from '../training/intervals';
import { formatRange, formatRir, type PlannedExercise, type PlannedSession } from './model';
import { programSlot } from './program';
import { SOURCES } from './sources';
import { WHY, type Why, type WhyId } from './why';

/*
 * Bausteine für die Plan-Bildschirme: "Warum?"-Knopf, Hinweis zur medizinischen Beratung, Kurztexte.
 */

/** Quellen einer Begründung als kurzer Text. */
export function whySourceLine(why: Why): string {
  const names = why.sources.map((s) => SOURCES[s].short);
  if (why.rule) {
    const label = why.rule === 'plan' ? 'Regel aus deinem Plan' : 'Faustregel der App';
    return names.length > 0 ? `${label} · Hintergrund: ${names.join(', ')}` : `${label} (keine Studie)`;
  }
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

/** Minuten wie im Plan-Dokument: "2", "1,5". */
function minutes(sec: number): string {
  return formatDecimal(sec / 60, 1);
}

/** Pause als Text: "2–3 Min.", "1,5 Min.", "45 Sek." oder "ohne Pause" (Supersatz). */
export function formatRestRange(restSec: number, restMaxSec?: number): string {
  if (restSec <= 0) return 'ohne Pause';
  if (restMaxSec && restMaxSec > restSec) return `${minutes(restSec)}–${minutes(restMaxSec)} Min.`;
  if (restSec < 60) return `${restSec} Sek.`;
  return restSec % 30 === 0 ? `${minutes(restSec)} Min.` : formatRest(restSec);
}

const LEGS: Muscle[] = ['beine_vorne', 'beine_hinten', 'po', 'waden'];

/** "je Bein" oder "je Arm" (bei einseitigen Übungen). */
export function sideLabel(exercise: Pick<Exercise, 'muscle'>): string {
  return LEGS.includes(exercise.muscle) ? 'je Bein' : 'je Arm';
}

/** Teile des Ziels: ["3 × 8–12 Wdh. je Bein", "RIR 1–2", "Pause 2 Min."] */
export function targetParts(
  e: Pick<PlannedExercise, 'sets' | 'repMin' | 'repMax' | 'rirMin' | 'rirMax' | 'restSec' | 'restMaxSec' | 'perSide'>,
  exercise: Exercise,
): string[] {
  const sec = exercise.unit === 'sek';
  const side = e.perSide ? ` ${sideLabel(exercise)}` : '';
  const parts = [`${e.sets} × ${formatRange(e.repMin, e.repMax)} ${sec ? 'Sek.' : 'Wdh.'}${side}`];
  if (!sec) parts.push(formatRir(e));
  parts.push(e.restSec > 0 ? `Pause ${formatRestRange(e.restSec, e.restMaxSec)}` : 'Supersatz');
  return parts;
}

/** "3 × 8–12 Wdh. · RIR 1–2 · Pause 2 Min." */
export function describePlanned(
  e: Pick<PlannedExercise, 'sets' | 'repMin' | 'repMax' | 'rirMin' | 'rirMax' | 'restSec' | 'restMaxSec' | 'perSide'>,
  exercise: Exercise,
): string {
  return targetParts(e, exercise).join(' · ');
}

/** Kurzbeschreibung einer geplanten Einheit, z. B. "6 Übungen · ca. 70 Min." */
export function sessionSummary(s: PlannedSession): string {
  if (s.kind === 'kraft') return `${s.exercises.length} Übungen${s.minutes ? ` · ca. ${s.minutes} Min.` : ''}`;
  if (s.kind === 'lauf') return `${s.run?.minutes ?? 30} Min. locker`;
  return s.interval ? describeConfig(s.interval.config) : 'Intervalle';
}

/** Nummern wie im Plan-Dokument: 1, 2, 3a, 3b, 4 … (Supersätze teilen sich eine Nummer). */
export function exerciseNumbers(exercises: Pick<PlannedExercise, 'id' | 'superset'>[]): Map<string, string> {
  const numbers = new Map<string, string>();
  let n = 0;
  for (let i = 0; i < exercises.length; i++) {
    const e = exercises[i];
    const prev = exercises[i - 1];
    if (e.superset && prev?.superset === e.superset) {
      const letter = String.fromCharCode('a'.charCodeAt(0) + exercises.slice(0, i).filter((x) => x.superset === e.superset).length);
      numbers.set(e.id, `${n}${letter}`);
      continue;
    }
    n++;
    numbers.set(e.id, e.superset ? `${n}a` : String(n));
  }
  return numbers;
}

/**
 * Warum diese Übung so geplant ist: Wiederholungen, Reserve, Pause, Steigerung,
 * dazu die besonderen Gründe aus dem Plan (z. B. obere Brust, Trizeps über Kopf).
 */
export function exerciseWhy(exercise: Exercise, e: PlannedExercise): WhyId[] {
  const ids: WhyId[] = [];
  const slot = programSlot(e.slot);
  if (slot?.why && slot.exerciseId === exercise.id) ids.push(...slot.why);
  if (exercise.equipment === 'koerper') ids.push('repsBodyweight');
  else ids.push(exercise.compound ? 'repsCompound' : 'repsIsolation');
  if (exercise.unit !== 'sek') ids.push(e.rirMin <= 0 ? 'rirIsolation' : 'rir');
  ids.push('rest', 'progression');
  return [...new Set(ids)];
}
