import type { Muscle } from '../training/exercises';
import type { StrengthFocus } from './model';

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
