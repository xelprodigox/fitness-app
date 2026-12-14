import type { Weekday } from '../profile/model';
import type { WhyId } from './why';

/*
 * Der feste Trainingsplan „Sommer 2027 – Brust & Arme“ (ab Version 2.0).
 *
 * Quelle: dein Dokument „Trainingsplan Sommer 2027 – Fokus Brust & Arme“ (Stand 11.12.2026).
 * Übernommen sind die 5 Krafttage mit Übungen, Sätzen × Wiederholungen, RIR, Pausen, Ausführung,
 * die Tauschliste und die Gewichtssprünge. Blöcke, Deload-Woche, Zusatzsätze ab Block 2, Cardio,
 * Ernährung und Messen sind (noch) nicht eingebaut.
 *
 * Wochentage: 0 = Montag … 6 = Sonntag. Pausen in Sekunden.
 * Die `key`-Werte nie ändern – sie stehen in deinem gespeicherten Plan.
 */

export const PROGRAM_ID = 'sommer-2027';
export const PROGRAM_NAME = 'Sommer 2027 – Brust & Arme';
/** Länge des Plans in Wochen (14.12.2026 bis 27.06.2027). */
export const PROGRAM_WEEKS = 28;

export interface ProgramSlot {
  /** Feste ID des Platzes im Plan, z. B. 'oka-1'. */
  key: string;
  /** Übung laut Dokument. */
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
  /** Pause nach jedem Satz (bei einer Spanne der untere Wert). 0 = direkt weiter (Supersatz). */
  restSec: number;
  /** Oberer Wert, wenn das Dokument eine Spanne nennt (z. B. 2–3 Minuten). */
  restMaxSec?: number;
  /** Wiederholungen je Bein bzw. je Arm. */
  perSide?: boolean;
  /** Supersatz: beide Übungen mit derselben Gruppe wechseln sich ab. */
  superset?: string;
  /** Ausführung laut Dokument. */
  note: string;
  /** Tauschliste und die „oder“-Varianten aus dem Dokument (Übungs-IDs, beste zuerst). */
  alternatives: string[];
  /** Zusätzliche Begründungen für diese Übung. */
  why?: WhyId[];
}

export interface ProgramDay {
  key: string;
  weekday: Weekday;
  /** z. B. "Oberkörper A – Brust-Fokus" */
  label: string;
  /** Dauer laut Dokument (ca.). */
  minutes: number;
  /** Beintag (zwischen zwei Beintagen soll mindestens ein Tag liegen). */
  legs: boolean;
  slots: ProgramSlot[];
  /** Hinweis für den ganzen Tag. */
  tip?: string;
  why: WhyId[];
}

const MIN = 60;

export const PROGRAM_DAYS: ProgramDay[] = [
  {
    key: 'oka',
    weekday: 0,
    label: 'Oberkörper A – Brust-Fokus',
    minutes: 70,
    legs: false,
    why: ['upperChest', 'volume', 'perSession'],
    slots: [
      {
        key: 'oka-1',
        exerciseId: 'schraegbank-kh',
        sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 2 * MIN, restMaxSec: 3 * MIN,
        note: 'Bank auf 30°. Unten 1 Sekunde in der Dehnung halten.',
        alternatives: ['schraegbank-multipresse', 'schraeg-brustpresse'],
        why: ['upperChest'],
      },
      {
        key: 'oka-2',
        exerciseId: 'bankdruecken-lh',
        sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 2 * MIN, restMaxSec: 3 * MIN,
        note: 'Schulterblätter zusammen, kontrolliert ablassen.',
        alternatives: ['bankdruecken-kh', 'brustpresse'],
      },
      {
        key: 'oka-3',
        exerciseId: 'kabel-fliegende',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Kabel auf Brusthöhe, leicht vorgebeugt. Weit öffnen; im letzten Satz Teilwiederholungen in der Dehnung anhängen.',
        alternatives: ['butterfly', 'fliegende-kh'],
        why: ['lengthenedPartials'],
      },
      {
        key: 'oka-4',
        exerciseId: 'rudern-maschine',
        sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 2 * MIN,
        note: 'Vorne die Arme ganz strecken.',
        alternatives: ['tbar-rudern'],
      },
      {
        key: 'oka-5',
        exerciseId: 'seitheben-kabel',
        sets: 3, repMin: 12, repMax: 20, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Kabel hinter dem Körper, unten gedehnt starten.',
        alternatives: ['seitheben'],
      },
      {
        key: 'oka-6',
        exerciseId: 'trizeps-ueberkopf-kabel',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Ellbogen neben dem Kopf, tief beugen.',
        alternatives: ['trizeps-ueberkopf', 'french-press-sz'],
        why: ['tricepsOverhead'],
      },
    ],
  },
  {
    key: 'uka',
    weekday: 1,
    label: 'Unterkörper A – Oberschenkel vorne',
    minutes: 60,
    legs: true,
    why: ['legCurlSeated', 'volume'],
    slots: [
      {
        key: 'uka-1',
        exerciseId: 'kniebeuge',
        sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 3 * MIN,
        note: 'Tief, solange der Rücken neutral bleibt.',
        alternatives: ['hackenschmidt', 'pendel-kniebeuge'],
      },
      {
        key: 'uka-2',
        exerciseId: 'rumaenisches-kreuzheben',
        sets: 3, repMin: 8, repMax: 10, rirMin: 2, rirMax: 2, restSec: 2 * MIN, restMaxSec: 3 * MIN,
        note: 'Hüfte nach hinten, Dehnung in der Oberschenkel-Rückseite.',
        alternatives: ['hyperextension-45', 'good-morning'],
      },
      {
        key: 'uka-3',
        exerciseId: 'beinstrecker',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Lehne leicht zurück für mehr Dehnung.',
        alternatives: [],
      },
      {
        key: 'uka-4',
        exerciseId: 'beinbeuger-sitzend',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Sitzend dehnt mehr als liegend.',
        alternatives: [],
        why: ['legCurlSeated'],
      },
      {
        key: 'uka-5',
        exerciseId: 'wadenheben',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Unten 2 Sekunden Pause, am Ende Teilwiederholungen unten.',
        alternatives: [],
        why: ['lengthenedPartials'],
      },
      {
        key: 'uka-6',
        exerciseId: 'kabel-crunch',
        sets: 3, repMin: 10, repMax: 15, rirMin: 1, rirMax: 1, restSec: 1 * MIN,
        note: 'Rumpf einrollen, nicht aus der Hüfte ziehen.',
        alternatives: [],
      },
    ],
  },
  {
    key: 'okb',
    weekday: 3,
    label: 'Oberkörper B – Rücken & Arme',
    minutes: 70,
    legs: false,
    why: ['bicepsRegions', 'volume', 'perSession'],
    slots: [
      {
        key: 'okb-1',
        exerciseId: 'klimmzuege',
        sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 2 * MIN, restMaxSec: 3 * MIN,
        note: 'Mit Zusatzgewicht oder Unterstützung. Unten ganz aushängen.',
        alternatives: ['latzug', 'latzug-einarmig'],
      },
      {
        key: 'okb-2',
        exerciseId: 'rudern-kabel',
        sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 2 * MIN,
        note: 'Enger Griff. Vorne die Schulterblätter nach vorne lassen.',
        alternatives: [],
      },
      {
        key: 'okb-3',
        exerciseId: 'brustpresse',
        sets: 2, repMin: 8, repMax: 12, rirMin: 1, rirMax: 1, restSec: 2 * MIN,
        note: 'Die dritte Brust-Einheit der Woche.',
        alternatives: [],
      },
      {
        key: 'okb-4',
        exerciseId: 'schraegbank-curls',
        sets: 3, repMin: 8, repMax: 12, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Bank auf 45–60°. Die Arme hängen hinter dem Körper, so ist der Bizeps gedehnt.',
        alternatives: ['kabelcurls-hinten', 'spider-curls'],
        why: ['bicepsRegions'],
      },
      {
        key: 'okb-5',
        exerciseId: 'stirndruecken',
        sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Stange hinter die Stirn, Oberarme leicht nach hinten geneigt.',
        alternatives: ['jm-press', 'trizeps-kabel'],
      },
      {
        key: 'okb-6',
        exerciseId: 'hammercurls',
        sets: 2, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1 * MIN,
        note: 'Als Supersatz mit Seitheben möglich.',
        alternatives: [],
      },
      {
        key: 'okb-7',
        exerciseId: 'seitheben',
        sets: 2, repMin: 12, repMax: 20, rirMin: 0, rirMax: 1, restSec: 1 * MIN,
        note: 'Langsam ablassen.',
        alternatives: [],
      },
      {
        key: 'okb-8',
        exerciseId: 'reverse-butterfly',
        sets: 2, repMin: 12, repMax: 20, rirMin: 0, rirMax: 1, restSec: 1 * MIN,
        note: 'Hintere Schulter, gut für die Haltung.',
        alternatives: ['reverse-flys-kabel'],
      },
    ],
  },
  {
    key: 'ukb',
    weekday: 4,
    label: 'Unterkörper B – Hüfte, Gesäß, Rumpf',
    minutes: 60,
    legs: true,
    why: ['volume'],
    slots: [
      {
        key: 'ukb-1',
        exerciseId: 'bulgarische-kniebeuge',
        sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 2 * MIN, perSide: true,
        note: 'Schwaches Bein zuerst.',
        alternatives: [],
      },
      {
        key: 'ukb-2',
        exerciseId: 'beinpresse',
        sets: 3, repMin: 10, repMax: 15, rirMin: 1, rirMax: 1, restSec: 2 * MIN,
        note: 'Füße schulterbreit, tief absenken.',
        alternatives: [],
      },
      {
        key: 'ukb-3',
        exerciseId: 'beinbeuger-liegend',
        sets: 3, repMin: 10, repMax: 12, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Hüfte bleibt am Polster.',
        alternatives: [],
      },
      {
        key: 'ukb-4',
        exerciseId: 'hip-thrust',
        sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 1, restSec: 2 * MIN,
        note: 'Oben 1 Sekunde halten.',
        alternatives: ['hip-thrust-maschine'],
      },
      {
        key: 'ukb-5',
        exerciseId: 'wadenheben-sitzend',
        sets: 3, repMin: 12, repMax: 20, rirMin: 0, rirMax: 1, restSec: 1 * MIN,
        note: 'Unten Pause.',
        alternatives: [],
      },
      {
        key: 'ukb-6',
        exerciseId: 'beinheben-haengend',
        sets: 3, repMin: 8, repMax: 15, rirMin: 1, rirMax: 1, restSec: 1 * MIN,
        note: 'Becken einrollen, nicht schwingen.',
        alternatives: [],
      },
    ],
  },
  {
    key: 'ba',
    weekday: 5,
    label: 'Brust & Arme – Spezialisierung',
    minutes: 60,
    legs: false,
    tip: 'Bei Schulter- oder Ellbogenschmerzen die Übung gegen eine Variante aus der Tauschliste wechseln. Schmerz ist kein Trainingsreiz.',
    why: ['frequency', 'perSession', 'tricepsOverhead'],
    slots: [
      {
        key: 'ba-1',
        exerciseId: 'dips',
        sets: 3, repMin: 6, repMax: 12, rirMin: 1, rirMax: 2, restSec: 2 * MIN,
        note: 'Oberkörper leicht vorgeneigt. Nur so tief, wie die Schulter es angenehm erlaubt.',
        alternatives: ['negativ-bankdruecken', 'brustpresse'],
      },
      {
        key: 'ba-2',
        exerciseId: 'butterfly',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN,
        note: 'Dehnung betonen; im letzten Satz Teilwiederholungen anhängen.',
        alternatives: ['fliegende-kh'],
        why: ['lengthenedPartials'],
      },
      {
        key: 'ba-3a',
        exerciseId: 'kabelcurls-hinten',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 0, superset: 'ba-3',
        note: 'Rücken zum Kabelzug, Arm hinter dem Körper.',
        alternatives: [],
        why: ['bicepsRegions'],
      },
      {
        key: 'ba-3b',
        exerciseId: 'trizeps-ueberkopf-kabel-einarmig',
        sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 1.5 * MIN, superset: 'ba-3',
        note: 'Tiefe Beugung im Ellbogen.',
        alternatives: ['trizeps-ueberkopf-kabel', 'trizeps-ueberkopf', 'french-press-sz'],
        why: ['tricepsOverhead'],
      },
      {
        key: 'ba-4',
        exerciseId: 'scottcurls',
        sets: 2, repMin: 10, repMax: 15, rirMin: 0, rirMax: 0, restSec: 1.5 * MIN,
        note: 'Im letzten Satz Teilwiederholungen unten anhängen.',
        alternatives: ['konzentrationscurls', 'bizeps-kabel'],
        why: ['bicepsRegions', 'lengthenedPartials'],
      },
      {
        key: 'ba-5',
        exerciseId: 'seitheben-kabel',
        sets: 3, repMin: 12, repMax: 20, rirMin: 0, rirMax: 1, restSec: 1 * MIN,
        note: 'Wie am Montag: Kabel hinter dem Körper, unten gedehnt starten.',
        alternatives: ['seitheben'],
      },
    ],
  },
];

const SLOT_BY_KEY = new Map(PROGRAM_DAYS.flatMap((d) => d.slots.map((s) => [s.key, s] as const)));
const DAY_BY_KEY = new Map(PROGRAM_DAYS.map((d) => [d.key, d]));

/** Platz im Plan (oder undefined bei älteren Plänen). */
export function programSlot(key: string): ProgramSlot | undefined {
  return SLOT_BY_KEY.get(key);
}

/** Trainingstag im Plan (oder undefined bei älteren Plänen). */
export function programDay(key: string): ProgramDay | undefined {
  return DAY_BY_KEY.get(key);
}

/** Aufwärmen vor jeder Einheit (laut Dokument). */
export const WARMUP_TEXT = '5 Minuten locker aufwärmen, dann 2–3 Aufwärmsätze bei der ersten Übung für jeden Muskel.';

/** Technik-Regeln aus dem Dokument. */
export const TECHNIQUE_RULES: string[] = [
  'Ablassen kontrolliert in 2–3 Sekunden, hochdrücken zügig.',
  'Volle Bewegung, mit Fokus auf die gedehnte Position. Dort nicht abfedern.',
  'Teilwiederholungen in der Dehnung: Im letzten Satz einer kleinen Übung nach der letzten vollen Wiederholung noch 3–5 halbe Wiederholungen im gedehnten Bereich anhängen.',
  'Reserve (RIR) ehrlich schätzen: Teste alle 2–3 Wochen bei einer Maschinen-Übung, wie viele Wiederholungen bis zum Versagen wirklich gehen.',
];

/** Regeln zur Gewichtssteigerung aus dem Dokument. */
export const PROGRESSION_RULES: string[] = [
  'Starte jede Übung mit einem Gewicht, bei dem du das untere Ende des Wiederholungsbereichs mit der Ziel-Reserve schaffst.',
  'Schaffst du in allen Sätzen das obere Ende (z. B. 3 × 10 bei 6–10), nimm beim nächsten Mal mehr Gewicht.',
  'Oberkörper und kleine Übungen: +1–2,5 kg bzw. die nächste Kurzhantel. Beine und Grundübungen: +2,5–5 kg.',
  'Kommst du bei einer Übung 3 Einheiten lang nicht weiter, obwohl Schlaf und Essen passen: Tausch sie gegen eine aus der Tauschliste.',
];

/**
 * Sätze pro Woche laut Dokument („Gezählt wie in der Forschung: direkte Sätze voll, indirekte halb“).
 * `muscle` verknüpft die Zeile mit der Muskelgruppe der App, wo sie eindeutig passt (für den Test).
 */
export const WEEKLY_SETS: { label: string; direct: number; indirect?: number; total: string; perWeek: number; muscle?: string }[] = [
  { label: 'Brust', direct: 17, total: 'ca. 17', perWeek: 3, muscle: 'brust' },
  { label: 'Trizeps', direct: 9, indirect: 5.5, total: 'ca. 15', perWeek: 3, muscle: 'trizeps' },
  { label: 'Bizeps', direct: 10, indirect: 4.5, total: 'ca. 15', perWeek: 3, muscle: 'bizeps' },
  { label: 'Seitliche Schulter', direct: 8, total: 'ca. 8', perWeek: 3 },
  { label: 'Rücken (Lat, oberer Rücken)', direct: 11, total: 'ca. 11', perWeek: 2 },
  { label: 'Oberschenkel vorne', direct: 12, total: 'ca. 12', perWeek: 2, muscle: 'beine_vorne' },
  { label: 'Oberschenkel hinten', direct: 9, indirect: 1.5, total: 'ca. 10', perWeek: 2, muscle: 'beine_hinten' },
  { label: 'Gesäß', direct: 3, indirect: 6, total: 'ca. 9', perWeek: 2, muscle: 'po' },
  { label: 'Waden', direct: 6, total: 'ca. 6', perWeek: 2, muscle: 'waden' },
  { label: 'Bauch', direct: 6, total: 'ca. 6', perWeek: 2, muscle: 'rumpf' },
];
