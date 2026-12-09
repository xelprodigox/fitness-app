import type { Muscle } from '../training/exercises';
import type { StrengthFocus } from './model';
import type { WhyId } from './why';

/*
 * Bausteine für Kraft-Einheiten.
 *
 * Ein "Slot" ist ein Bewegungsmuster (z. B. Kniebeuge-Bewegung) mit passenden Übungen in
 * bevorzugter Reihenfolge. Das Regelwerk nimmt die erste Übung, die zu Trainingsort,
 * Erfahrung und Beschwerden passt. Varianten (0, 1, 2) sorgen dafür, dass Einheit A und B
 * unterschiedliche Übungen bekommen.
 */

export interface Slot {
  id: string;
  label: string;
  muscle: Muscle;
  candidates: string[];
}

export const SLOTS: Record<string, Slot> = {
  knie: {
    id: 'knie',
    label: 'Kniebeuge-Bewegung',
    muscle: 'beine_vorne',
    candidates: ['kniebeuge', 'beinpresse', 'goblet-squat', 'kniebeuge-koerper'],
  },
  huefte: {
    id: 'huefte',
    label: 'Hüftstreckung',
    muscle: 'beine_hinten',
    candidates: ['rumaenisches-kreuzheben', 'hip-thrust', 'beckenheben'],
  },
  einbein: {
    id: 'einbein',
    label: 'Einbeinige Übung',
    muscle: 'beine_vorne',
    candidates: ['bulgarische-kniebeuge', 'ausfallschritte', 'step-ups', 'ausfallschritte-koerper'],
  },
  druckH: {
    id: 'druckH',
    label: 'Drücken nach vorne',
    muscle: 'brust',
    candidates: ['bankdruecken-lh', 'bankdruecken-kh', 'brustpresse', 'liegestuetze'],
  },
  druckS: {
    id: 'druckS',
    label: 'Schräg drücken',
    muscle: 'brust',
    candidates: ['schraegbank-kh', 'brustpresse', 'dips', 'liegestuetze'],
  },
  druckV: {
    id: 'druckV',
    label: 'Drücken nach oben',
    muscle: 'schultern',
    candidates: ['schulterdruecken-kh', 'schulterpresse', 'schulterdruecken-lh', 'pike-liegestuetze'],
  },
  zugV: {
    id: 'zugV',
    label: 'Ziehen von oben',
    muscle: 'ruecken',
    candidates: ['latzug', 'klimmzuege', 'australian-rows'],
  },
  zugH: {
    id: 'zugH',
    label: 'Rudern',
    muscle: 'ruecken',
    candidates: ['rudern-kabel', 'rudern-maschine', 'rudern-kh', 'rudern-lh', 'australian-rows'],
  },
  seitheben: { id: 'seitheben', label: 'Seitliche Schulter', muscle: 'schultern', candidates: ['seitheben'] },
  hintereSchulter: {
    id: 'hintereSchulter',
    label: 'Hintere Schulter',
    muscle: 'schultern',
    candidates: ['face-pulls', 'reverse-butterfly'],
  },
  bizeps: { id: 'bizeps', label: 'Bizeps', muscle: 'bizeps', candidates: ['bizeps-kh', 'bizeps-kabel', 'hammercurls', 'bizeps-lh'] },
  trizeps: { id: 'trizeps', label: 'Trizeps', muscle: 'trizeps', candidates: ['trizeps-kabel', 'trizeps-ueberkopf', 'stirndruecken'] },
  beinbeuger: { id: 'beinbeuger', label: 'Beinbeuger', muscle: 'beine_hinten', candidates: ['beinbeuger'] },
  beinstrecker: { id: 'beinstrecker', label: 'Beinstrecker', muscle: 'beine_vorne', candidates: ['beinstrecker'] },
  waden: { id: 'waden', label: 'Waden', muscle: 'waden', candidates: ['wadenheben'] },
  rumpf: {
    id: 'rumpf',
    label: 'Rumpf',
    muscle: 'rumpf',
    candidates: ['unterarmstuetz', 'dead-bug', 'pallof-press', 'seitstuetz', 'crunches'],
  },
};

/** Baustein in einer Einheit: Slot + Variante. Reihenfolge = Wichtigkeit (hinten fällt bei wenig Zeit weg). */
export type SlotRef = [slot: keyof typeof SLOTS, variant: number];

export interface SessionTemplate {
  focus: StrengthFocus;
  name: string;
  slots: SlotRef[];
}

const GK_A: SessionTemplate = {
  focus: 'ganzkoerper',
  name: 'Ganzkörper A',
  slots: [['knie', 0], ['druckH', 0], ['zugH', 0], ['huefte', 0], ['seitheben', 0], ['trizeps', 0], ['bizeps', 0], ['rumpf', 0]],
};
const GK_B: SessionTemplate = {
  focus: 'ganzkoerper',
  name: 'Ganzkörper B',
  slots: [['huefte', 1], ['zugV', 0], ['druckS', 0], ['einbein', 0], ['hintereSchulter', 0], ['bizeps', 1], ['trizeps', 1], ['rumpf', 1]],
};
const GK_C: SessionTemplate = {
  focus: 'ganzkoerper',
  name: 'Ganzkörper C',
  slots: [['knie', 1], ['druckH', 1], ['zugH', 1], ['druckV', 0], ['beinbeuger', 0], ['seitheben', 0], ['bizeps', 2], ['trizeps', 2]],
};
const OK_A: SessionTemplate = {
  focus: 'oberkoerper',
  name: 'Oberkörper A',
  slots: [['druckH', 0], ['zugH', 0], ['druckV', 0], ['zugV', 0], ['seitheben', 0], ['trizeps', 0], ['bizeps', 0], ['hintereSchulter', 0]],
};
const OK_B: SessionTemplate = {
  focus: 'oberkoerper',
  name: 'Oberkörper B',
  slots: [['zugV', 1], ['druckS', 0], ['zugH', 1], ['druckV', 1], ['hintereSchulter', 1], ['bizeps', 1], ['trizeps', 1], ['seitheben', 0]],
};
const UK_A: SessionTemplate = {
  focus: 'unterkoerper',
  name: 'Unterkörper A',
  slots: [['knie', 0], ['huefte', 0], ['einbein', 0], ['beinbeuger', 0], ['waden', 0], ['rumpf', 0], ['rumpf', 1]],
};
const UK_B: SessionTemplate = {
  focus: 'unterkoerper',
  name: 'Unterkörper B',
  slots: [['huefte', 1], ['knie', 1], ['einbein', 1], ['beinstrecker', 0], ['beinbeuger', 0], ['waden', 0], ['rumpf', 2]],
};
const GK_SINGLE: SessionTemplate = { ...GK_A, name: 'Ganzkörper' };
const PUSH_A: SessionTemplate = {
  focus: 'druecken',
  name: 'Drücken A',
  slots: [['druckH', 0], ['druckV', 0], ['druckS', 0], ['seitheben', 0], ['trizeps', 0], ['trizeps', 1]],
};
const PUSH_B: SessionTemplate = {
  focus: 'druecken',
  name: 'Drücken B',
  slots: [['druckV', 1], ['druckH', 1], ['druckS', 1], ['seitheben', 0], ['trizeps', 2], ['rumpf', 0]],
};
const PULL_A: SessionTemplate = {
  focus: 'ziehen',
  name: 'Ziehen A',
  slots: [['zugV', 0], ['zugH', 0], ['hintereSchulter', 0], ['bizeps', 0], ['bizeps', 1], ['rumpf', 1]],
};
const PULL_B: SessionTemplate = {
  focus: 'ziehen',
  name: 'Ziehen B',
  slots: [['zugH', 1], ['zugV', 1], ['zugH', 2], ['hintereSchulter', 1], ['bizeps', 2], ['rumpf', 2]],
};
const LEGS_A: SessionTemplate = { ...UK_A, focus: 'beine', name: 'Beine A' };
const LEGS_B: SessionTemplate = { ...UK_B, focus: 'beine', name: 'Beine B' };

/** Vorlagen je Anzahl Kraft-Einheiten pro Woche. */
export function templatesFor(strengthSessions: number): SessionTemplate[] {
  switch (strengthSessions) {
    case 0:
      return [];
    case 1:
      return [GK_SINGLE];
    case 2:
      return [GK_A, GK_B];
    case 3:
      return [GK_A, GK_B, GK_C];
    case 4:
      return [OK_A, UK_A, OK_B, UK_B];
    case 5:
      return [OK_A, UK_A, { ...GK_C, name: 'Ganzkörper' }, OK_B, UK_B];
    default:
      return [PUSH_A, PULL_A, LEGS_A, PUSH_B, PULL_B, LEGS_B];
  }
}

/** Übungen, die für Anfänger meist zu schwer sind (werden ersetzt, wenn es Alternativen gibt). */
export const NOT_FOR_BEGINNERS = ['klimmzuege', 'dips', 'kreuzheben', 'beinheben-haengend', 'bauchroller', 'schulterdruecken-lh'];

/* ---------- Schwerpunkt-Pläne (ab Version 1.2) ---------- */

/** Muskelgruppen, für die du einen Schwerpunkt wählst. */
export type FocusGroup = 'brust' | 'ruecken' | 'schultern' | 'arme' | 'beine' | 'rumpf';
/** Erhalten = wenige Sätze, Normal = etwa 10 pro Woche, Schwerpunkt = deutlich mehr. */
export type FocusLevel = 'erhalten' | 'normal' | 'schwerpunkt';
export type Focus = Record<FocusGroup, FocusLevel>;
/** Wozu ein Bereich gehört: Drücken, Ziehen, Beine, Rumpf (bestimmt, an welchen Tagen er dran sein darf). */
export type Family = 'push' | 'pull' | 'legs' | 'core';

export const FOCUS_GROUPS: { id: FocusGroup; label: string; hint: string }[] = [
  { id: 'brust', label: 'Brust', hint: 'flach, schräg (obere Brust), Fliegende' },
  { id: 'ruecken', label: 'Rücken', hint: 'Breite (von oben ziehen) und oberer Rücken (rudern)' },
  { id: 'schultern', label: 'Schultern', hint: 'seitlich, hinten; bei Schwerpunkt auch vorne' },
  { id: 'arme', label: 'Arme', hint: 'Bizeps und Trizeps' },
  { id: 'beine', label: 'Beine und Po', hint: 'vorne, hinten, Po, Waden' },
  { id: 'rumpf', label: 'Bauch und Rumpf', hint: 'Halte- und Bauchübungen' },
];

export const FOCUS_LEVELS: { id: FocusLevel; label: string }[] = [
  { id: 'erhalten', label: 'Erhalten' },
  { id: 'normal', label: 'Normal' },
  { id: 'schwerpunkt', label: 'Schwerpunkt' },
];

export const BALANCED: Focus = { brust: 'normal', ruecken: 'normal', schultern: 'normal', arme: 'normal', beine: 'normal', rumpf: 'normal' };

/** Fertige Vorschläge. "Eigene" entsteht, sobald du etwas änderst. */
export const PRESETS: { id: string; label: string; focus: Focus }[] = [
  { id: 'ausgewogen', label: 'Ausgewogen', focus: BALANCED },
  {
    id: 'brust-arme',
    label: 'Brust & Arme',
    focus: { brust: 'schwerpunkt', ruecken: 'normal', schultern: 'normal', arme: 'schwerpunkt', beine: 'erhalten', rumpf: 'erhalten' },
  },
  {
    id: 'oberkoerper',
    label: 'Oberkörper',
    focus: { brust: 'schwerpunkt', ruecken: 'schwerpunkt', schultern: 'schwerpunkt', arme: 'normal', beine: 'erhalten', rumpf: 'normal' },
  },
  {
    id: 'beine-po',
    label: 'Beine & Po',
    focus: { brust: 'erhalten', ruecken: 'normal', schultern: 'erhalten', arme: 'erhalten', beine: 'schwerpunkt', rumpf: 'normal' },
  },
];

export interface RegionOption {
  exerciseId: string;
  /** Kurzer Grund, warum diese Übung empfohlen ist. */
  note?: string;
  /** Begründung mit Quelle, wenn diese Übung im Plan steht. */
  why?: WhyId;
}

export interface Region {
  /** Steht als `slot` in der geplanten Übung (nie ändern). */
  id: string;
  group: FocusGroup;
  family: Family;
  label: string;
  /** Muskel, für den die Sätze zählen. */
  muscle: Muscle;
  /** Sätze pro Woche je Stufe (für Wiedereinsteiger; Anfänger etwas weniger, Fortgeschrittene etwas mehr). */
  sets?: Record<FocusLevel, number>;
  /** Arme: Anteil an den noch fehlenden Sätzen für den Muskel (Rudern und Drücken zählen halb mit). */
  share?: Record<FocusLevel, number>;
  /** Übungen zur Auswahl; die erste passende ist die Empfehlung. */
  options: RegionOption[];
}

export const REGIONS: Region[] = [
  /* Brust */
  {
    id: 'brust_flach',
    group: 'brust',
    family: 'push',
    label: 'Brust (flach drücken)',
    muscle: 'brust',
    sets: { erhalten: 3, normal: 5, schwerpunkt: 6 },
    options: [
      { exerciseId: 'bankdruecken-lh' },
      { exerciseId: 'bankdruecken-kh', note: 'Kurzhanteln: mehr Dehnung unten, jeder Arm arbeitet für sich.' },
      { exerciseId: 'brustpresse', note: 'Maschine: leicht zu lernen, sicher bis nah an die Grenze.' },
      { exerciseId: 'liegestuetze' },
      { exerciseId: 'dips' },
    ],
  },
  {
    id: 'brust_oben',
    group: 'brust',
    family: 'push',
    label: 'Obere Brust (schräg drücken)',
    muscle: 'brust',
    sets: { erhalten: 0, normal: 5, schwerpunkt: 6 },
    options: [
      { exerciseId: 'schraegbank-kh', note: 'Schräg drücken: In einer Studie wuchs damit der obere Brustteil am meisten.', why: 'upperChest' },
      { exerciseId: 'schraegbank-lh', note: 'Gleiche Bewegung mit der Langhantel.', why: 'upperChest' },
      { exerciseId: 'schraeg-brustpresse', note: 'Gleiche Bewegung an der Maschine.', why: 'upperChest' },
      { exerciseId: 'kabel-fliegende-unten', note: 'Ohne Drücken: Fliegende von unten nach oben.' },
      { exerciseId: 'liegestuetze-erhoeht', note: 'Ohne Geräte: Füße erhöht, ähnlicher Winkel wie die Schrägbank.' },
    ],
  },
  {
    id: 'brust_fliegend',
    group: 'brust',
    family: 'push',
    label: 'Brust (Fliegende)',
    muscle: 'brust',
    sets: { erhalten: 0, normal: 0, schwerpunkt: 4 },
    options: [
      { exerciseId: 'kabel-fliegende', note: 'Gleichmäßiger Zug über die ganze Bewegung, gute Dehnung.' },
      { exerciseId: 'butterfly' },
      { exerciseId: 'kabel-fliegende-unten' },
    ],
  },
  /* Rücken */
  {
    id: 'ruecken_breite',
    group: 'ruecken',
    family: 'pull',
    label: 'Rückenbreite (von oben ziehen)',
    muscle: 'ruecken',
    sets: { erhalten: 0, normal: 5, schwerpunkt: 7 },
    options: [
      { exerciseId: 'latzug', note: 'Gewicht frei einstellbar, gut für jedes Niveau.' },
      { exerciseId: 'klimmzuege', note: 'Mit eigenem Körpergewicht – erst, wenn mehrere saubere Wiederholungen gehen.' },
      { exerciseId: 'australian-rows' },
    ],
  },
  {
    id: 'ruecken_rudern',
    group: 'ruecken',
    family: 'pull',
    label: 'Oberer Rücken (rudern)',
    muscle: 'ruecken',
    sets: { erhalten: 3, normal: 5, schwerpunkt: 7 },
    options: [
      { exerciseId: 'rudern-kabel' },
      { exerciseId: 'rudern-maschine', note: 'Brust liegt an: schont den unteren Rücken.' },
      { exerciseId: 'rudern-kh' },
      { exerciseId: 'rudern-lh' },
      { exerciseId: 'australian-rows' },
    ],
  },
  /* Schultern */
  {
    id: 'schulter_vorne',
    group: 'schultern',
    family: 'push',
    label: 'Vordere Schulter (über Kopf drücken)',
    muscle: 'schultern',
    sets: { erhalten: 0, normal: 0, schwerpunkt: 4 },
    options: [
      { exerciseId: 'schulterdruecken-kh' },
      { exerciseId: 'schulterpresse' },
      { exerciseId: 'schulterdruecken-lh' },
      { exerciseId: 'pike-liegestuetze' },
    ],
  },
  {
    id: 'schulter_seite',
    group: 'schultern',
    family: 'push',
    label: 'Seitliche Schulter',
    muscle: 'schultern',
    sets: { erhalten: 2, normal: 4, schwerpunkt: 6 },
    options: [
      { exerciseId: 'seitheben' },
      { exerciseId: 'seitheben-kabel', note: 'Kabel: Zug auch unten, wo Kurzhanteln kaum Widerstand geben.' },
    ],
  },
  {
    id: 'schulter_hinten',
    group: 'schultern',
    family: 'pull',
    label: 'Hintere Schulter',
    muscle: 'schultern',
    sets: { erhalten: 0, normal: 3, schwerpunkt: 4 },
    options: [{ exerciseId: 'reverse-butterfly' }, { exerciseId: 'face-pulls' }],
  },
  /* Arme */
  {
    id: 'bizeps_gedehnt',
    group: 'arme',
    family: 'pull',
    label: 'Bizeps (Arm hinter dem Körper)',
    muscle: 'bizeps',
    share: { erhalten: 1, normal: 1, schwerpunkt: 0.6 },
    options: [
      { exerciseId: 'schraegbank-curls', note: 'Arm hinter dem Körper: In einer Studie wuchs damit eher der obere Teil des Bizeps.', why: 'bicepsRegions' },
      { exerciseId: 'kabelcurls-hinten', note: 'Gleiche Idee am Kabelzug: Arm hinter dem Körper, gleichmäßiger Zug.', why: 'bicepsRegions' },
      { exerciseId: 'bizeps-kh' },
      { exerciseId: 'bizeps-kabel' },
      { exerciseId: 'bizeps-lh' },
      { exerciseId: 'hammercurls' },
    ],
  },
  {
    id: 'bizeps_scott',
    group: 'arme',
    family: 'pull',
    label: 'Bizeps (Arm vor dem Körper)',
    muscle: 'bizeps',
    share: { erhalten: 0, normal: 0, schwerpunkt: 0.4 },
    options: [
      { exerciseId: 'scottcurls', note: 'Arm vor dem Körper: In derselben Studie wuchs damit eher der untere Teil des Bizeps.', why: 'bicepsRegions' },
      { exerciseId: 'hammercurls' },
      { exerciseId: 'bizeps-lh' },
      { exerciseId: 'bizeps-kabel' },
    ],
  },
  {
    id: 'trizeps_ueberkopf',
    group: 'arme',
    family: 'push',
    label: 'Trizeps (über Kopf)',
    muscle: 'trizeps',
    share: { erhalten: 1, normal: 1, schwerpunkt: 0.6 },
    options: [
      { exerciseId: 'trizeps-ueberkopf-kabel', note: 'Über Kopf: In einer Studie wuchs der Trizeps damit deutlich mehr als mit Trizepsdrücken am Kabel.', why: 'tricepsOverhead' },
      { exerciseId: 'trizeps-ueberkopf', note: 'Gleiche Bewegung mit einer Kurzhantel.', why: 'tricepsOverhead' },
      { exerciseId: 'stirndruecken' },
    ],
  },
  {
    id: 'trizeps_druecken',
    group: 'arme',
    family: 'push',
    label: 'Trizeps (drücken)',
    muscle: 'trizeps',
    share: { erhalten: 0, normal: 0, schwerpunkt: 0.4 },
    options: [
      { exerciseId: 'trizeps-kabel' },
      { exerciseId: 'stirndruecken' },
      { exerciseId: 'enges-bankdruecken' },
      { exerciseId: 'dips' },
    ],
  },
  /* Beine und Po */
  {
    id: 'beine_knie',
    group: 'beine',
    family: 'legs',
    label: 'Oberschenkel vorne (Kniebeuge-Bewegung)',
    muscle: 'beine_vorne',
    sets: { erhalten: 3, normal: 5, schwerpunkt: 6 },
    options: [
      { exerciseId: 'kniebeuge' },
      { exerciseId: 'beinpresse', note: 'Maschine: leicht zu lernen, schont den unteren Rücken.' },
      { exerciseId: 'goblet-squat' },
      { exerciseId: 'kniebeuge-koerper' },
    ],
  },
  {
    id: 'beine_huefte',
    group: 'beine',
    family: 'legs',
    label: 'Po und Oberschenkel hinten (Hüfte strecken)',
    muscle: 'beine_hinten',
    sets: { erhalten: 2, normal: 4, schwerpunkt: 5 },
    options: [{ exerciseId: 'rumaenisches-kreuzheben' }, { exerciseId: 'hip-thrust' }, { exerciseId: 'beckenheben' }],
  },
  {
    id: 'beine_beuger',
    group: 'beine',
    family: 'legs',
    label: 'Oberschenkel hinten (Beinbeuger)',
    muscle: 'beine_hinten',
    sets: { erhalten: 0, normal: 3, schwerpunkt: 4 },
    options: [
      { exerciseId: 'beinbeuger-sitzend', note: 'Sitzend: In einer Studie wuchs die Oberschenkel-Rückseite damit mehr als liegend.', why: 'legCurlSeated' },
      { exerciseId: 'beinbeuger' },
    ],
  },
  {
    id: 'beine_strecker',
    group: 'beine',
    family: 'legs',
    label: 'Oberschenkel vorne (Beinstrecker)',
    muscle: 'beine_vorne',
    sets: { erhalten: 0, normal: 0, schwerpunkt: 3 },
    options: [{ exerciseId: 'beinstrecker' }],
  },
  {
    id: 'beine_einbein',
    group: 'beine',
    family: 'legs',
    label: 'Einbeinig',
    muscle: 'beine_vorne',
    sets: { erhalten: 0, normal: 0, schwerpunkt: 3 },
    options: [
      { exerciseId: 'bulgarische-kniebeuge' },
      { exerciseId: 'ausfallschritte' },
      { exerciseId: 'step-ups' },
      { exerciseId: 'ausfallschritte-koerper' },
    ],
  },
  {
    id: 'beine_waden',
    group: 'beine',
    family: 'legs',
    label: 'Waden',
    muscle: 'waden',
    sets: { erhalten: 0, normal: 3, schwerpunkt: 4 },
    options: [{ exerciseId: 'wadenheben' }, { exerciseId: 'wadenheben-sitzend' }],
  },
  /* Rumpf */
  {
    id: 'rumpf_1',
    group: 'rumpf',
    family: 'core',
    label: 'Bauch und Rumpf',
    muscle: 'rumpf',
    sets: { erhalten: 2, normal: 4, schwerpunkt: 4 },
    options: [
      { exerciseId: 'unterarmstuetz' },
      { exerciseId: 'dead-bug' },
      { exerciseId: 'pallof-press' },
      { exerciseId: 'seitstuetz' },
      { exerciseId: 'crunches' },
    ],
  },
  {
    id: 'rumpf_2',
    group: 'rumpf',
    family: 'core',
    label: 'Bauch (zweite Übung)',
    muscle: 'rumpf',
    sets: { erhalten: 0, normal: 0, schwerpunkt: 3 },
    options: [{ exerciseId: 'crunches' }, { exerciseId: 'pallof-press' }, { exerciseId: 'beinheben-haengend' }, { exerciseId: 'seitstuetz' }],
  },
];

export const REGION_BY_ID = new Map(REGIONS.map((r) => [r.id, r]));
