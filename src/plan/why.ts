import type { SourceId } from './sources';

/*
 * "Warum?"-Erklärungen für jeden Teil des Plans: 1–3 einfache Sätze plus Quelle.
 * `rule` = Regel ohne eigene Studie: 'plan' = aus deinem Plan-Dokument, 'app' = Faustregel der App.
 * Ausführliche Angaben zu den Quellen: QUELLEN.md und src/plan/sources.ts.
 */

export interface Why {
  title: string;
  text: string;
  sources: SourceId[];
  /** Regel ohne eigene Studie: aus deinem Plan-Dokument ('plan') oder eine Faustregel der App ('app'). */
  rule?: 'plan' | 'app';
}

export const WHY = {
  /* ---------- Menge und Verteilung ---------- */
  volume: {
    title: 'Anzahl der Sätze',
    text: 'Mehr Sätze pro Muskel und Woche bringen mehr Muskelwachstum, aber jeder zusätzliche Satz bringt etwas weniger. Dein Plan gibt Brust und Armen darum etwa 15–17 Sätze pro Woche, den übrigen Muskeln etwa 6–12. Sätze, bei denen ein Muskel nur mithilft, zählen halb.',
    sources: ['pelland2025', 'schoenfeld2017'],
  },
  frequency: {
    title: 'Brust und Arme 3-mal pro Woche',
    text: 'Ob ein Muskel 1-, 2- oder 3-mal pro Woche drankommt, macht fürs Wachstum kaum einen Unterschied, wenn die Sätze pro Woche gleich sind. Bei vielen Sätzen hilft das Verteilen aber, damit jede Einheit machbar bleibt. Darum kommen Brust und Arme an 3 Tagen dran.',
    sources: ['pelland2025', 'remmert2025'],
  },
  perSession: {
    title: 'Nicht zu viel auf einmal',
    text: 'Eine Auswertung vieler Studien deutet an: Ab etwa 11 Sätzen für einen Muskel in einer Einheit bringt jeder weitere Satz deutlich weniger. Darum hat dein Plan höchstens etwa 10 Sätze pro Muskel und Tag. Die Arbeit ist noch nicht von Fachleuten begutachtet.',
    sources: ['remmert2025'],
  },

  /* ---------- Wiederholungen, Reserve, Pausen ---------- */
  repsCompound: {
    title: 'Wiederholungen bei Grundübungen',
    text: 'Muskeln wachsen mit leichten und schweren Gewichten ähnlich gut, wenn du nah genug an deine Grenze gehst. Für Kraft sind schwerere Gewichte etwas besser. Darum liegen die Grundübungen in deinem Plan meist bei 6–12 Wiederholungen.',
    sources: ['lopez2021', 'acsm2009'],
  },
  repsIsolation: {
    title: 'Wiederholungen bei kleinen Übungen',
    text: 'Bei kleinen Übungen wie Curls oder Seitheben sind 10–20 Wiederholungen angenehmer für die Gelenke und genauso wirksam fürs Muskelwachstum, solange du nah an die Grenze gehst.',
    sources: ['lopez2021'],
  },
  repsBodyweight: {
    title: 'Übungen mit Körpergewicht',
    text: 'Ohne Zusatzgewicht brauchst du oft mehr Wiederholungen, um nah an deine Grenze zu kommen. Das wirkt fürs Muskelwachstum ähnlich wie schwerere Gewichte. Schaffst du überall das obere Ende, nimm Zusatzgewicht.',
    sources: ['lopez2021'],
  },
  rir: {
    title: 'Wiederholungen in Reserve (RIR)',
    text: 'RIR 2 heißt: Hör auf, wenn noch etwa 2 saubere Wiederholungen gegangen wären. Bis zum völligen Versagen zu gehen bringt laut Studien kaum mehr, macht aber müder. Zu weit weg von der Grenze wachsen Muskeln aber schlechter.',
    sources: ['refalo2023', 'robinson2024', 'acsm2026'],
  },
  rirIsolation: {
    title: 'Kleine Übungen näher an die Grenze',
    text: 'Je näher ein Satz am Muskelversagen endet, desto mehr wächst der Muskel im Schnitt. Bis zum völligen Versagen zu gehen brachte aber nicht mehr als 1–2 Wiederholungen davor aufzuhören und ermüdet stärker. Darum: Grundübungen 1–2 in Reserve, kleine Übungen 0–1.',
    sources: ['robinson2024', 'refalo2024', 'refalo2023'],
  },
  rest: {
    title: 'Pausen zwischen den Sätzen',
    text: 'Pausen über 1 Minute schnitten beim Muskelaufbau etwas besser ab als ganz kurze; über 1,5 Minuten hinaus gab es kaum noch Unterschiede. Darum hat dein Plan bei Grundübungen 2–3 Minuten (gut für die Kraft) und bei kleinen Übungen meist 1–1,5 Minuten. Brauchst du länger, verlängere die Pause im Live-Modus.',
    sources: ['singer2024', 'schoenfeld2016rest'],
  },
  progression: {
    title: 'Gewicht steigern (doppelte Progression)',
    text: 'Du bleibst beim gleichen Gewicht, bis du in allen Sätzen die obere Wiederholungszahl schaffst. Dann nimmst du mehr: laut deinem Plan +1–2,5 kg bei Oberkörper- und kleinen Übungen, +2,5–5 kg bei Bein-Grundübungen. Die ACSM empfahl eine Steigerung um 2–10 %, sobald 1–2 Wiederholungen mehr als geplant gehen.',
    sources: ['acsm2009'],
  },
  stall: {
    title: 'Keine Fortschritte bei einer Übung',
    text: 'Dein Plan rät: Kommst du bei einer Übung 3 Einheiten lang nicht weiter, obwohl Schlaf und Essen passen, tausch sie gegen eine aus der Tauschliste. Das ist eine Regel aus deinem Plan, keine Studie.',
    sources: [],
    rule: 'plan',
  },
  comeback: {
    title: 'Nach einer Pause',
    text: 'Nach mehr als 2 Wochen Pause schlägt die App etwas weniger Gewicht vor (10 % bzw. nach 4 Wochen 20 %). In Studien kamen Kraft und Muskeln nach kurzen Pausen schnell zurück. Die genauen Prozente sind eine Faustregel der App.',
    sources: ['ogasawara2013'],
    rule: 'app',
  },

  /* ---------- Übungen ---------- */
  lengthened: {
    title: 'Muskel in der Dehnung trainieren',
    text: 'Eine Auswertung von 8 Studien fand: Training im gedehnten Bereich ließ Muskeln etwas mehr wachsen als im verkürzten Bereich. Darum setzt dein Plan auf Übungen mit tiefer Dehnung wie Schrägbankdrücken mit Kurzhanteln, Kabelflys, Schrägbank-Curls und Trizeps über Kopf. Ganz einig ist sich die Forschung dabei noch nicht.',
    sources: ['strey2026', 'kassiano2023'],
  },
  lengthenedPartials: {
    title: 'Teilwiederholungen in der Dehnung',
    text: 'In einer Studie mit 30 trainierten Personen brachten halbe Wiederholungen im gedehnten Bereich ähnlich viel Muskelwachstum wie volle Wiederholungen. Dein Plan hängt sie darum im letzten Satz an die vollen Wiederholungen an. Ob dieses Anhängen zusätzlich etwas bringt, hat die Studie nicht geprüft.',
    sources: ['wolf2025'],
  },
  upperChest: {
    title: 'Obere Brust: schräg drücken',
    text: 'In einer Studie mit 72 untrainierten jungen Männern wuchs der obere Teil der Brust beim Schrägbankdrücken am meisten, verglichen mit flachem Bankdrücken. Die Studie ist klein und lief nur 8 Wochen.',
    sources: ['chaves2020'],
  },
  tricepsOverhead: {
    title: 'Trizeps über Kopf',
    text: 'Über Kopf wird der lange Teil des Trizeps stärker gedehnt. In einer Studie (21 Personen, 12 Wochen, ein Arm je Übung) wuchs der Trizeps mit Strecken über Kopf insgesamt etwa 1,4-mal so stark wie mit Trizepsdrücken am Kabel. Darum steht Trizeps über Kopf 2-mal pro Woche im Plan.',
    sources: ['maeo2023'],
  },
  bicepsRegions: {
    title: 'Bizeps: verschiedene Curls',
    text: 'In einer Studie mit 63 jungen Frauen wuchs der Bizeps bei Schrägbank-Curls (Arm hinter dem Körper) eher im oberen Teil, bei Scott-Curls eher im unteren. Dein Plan hat darum beide Arten.',
    sources: ['curls2025'],
  },
  legCurlSeated: {
    title: 'Beinbeuger sitzend',
    text: 'Im Sitzen ist die Oberschenkel-Rückseite stärker gedehnt. In einer Studie wuchs sie sitzend um etwa 14 %, liegend um etwa 9 % (20 Personen, ein Bein je Variante).',
    sources: ['maeo2021'],
  },
  swap: {
    title: 'Übung tauschen',
    text: 'Dein Plan hat eine Tauschliste mit Alternativen. Tausch, wenn ein Gerät besetzt ist, eine Übung Schulter oder Ellbogen wehtut oder sie 3 Einheiten lang nicht besser wird. Wichtig ist, dass der Muskel genug Sätze nah an der Grenze bekommt – nicht die genaue Übung.',
    sources: ['acsm2026'],
  },

  /* ---------- Woche ---------- */
  placement: {
    title: 'Tage verschieben',
    text: 'Die Tage sind verschiebbar. Wichtig sind laut deinem Plan die Reihenfolge und mindestens ein Tag Abstand zwischen den beiden Beintagen. Das ist eine Regel aus deinem Plan, keine Studie.',
    sources: [],
    rule: 'plan',
  },
  fixedSport: {
    title: 'Padel, Fußball und andere feste Termine',
    text: 'Deine festen Termine zählen als Training und stehen mit in deiner Woche. Leg möglichst keinen Beintag direkt davor, damit du frisch bist. Nach einem Fußballspiel kann die volle Erholung mehr als 3 Tage dauern.',
    sources: ['nedelec2012'],
    rule: 'app',
  },
  deload: {
    title: 'Leichtere Woche',
    text: 'In einer leichteren Woche machst du weniger Sätze mit mehr Reserve, um Müdigkeit abzubauen. Trainer setzen das oft ein; in Studien ist es aber kaum geprüft. Darum ist die leichtere Woche freiwillig.',
    sources: ['bell2023'],
  },
} satisfies Record<string, Why>;

export type WhyId = keyof typeof WHY;
