import type { SourceId } from './sources';

/*
 * "Warum?"-Erklärungen für jeden Teil des Plans: 1–3 einfache Sätze plus Quelle.
 * `rule: true` = Faustregel der App (keine Studie dahinter, oder die genaue Zahl ist frei gewählt).
 * Ausführliche Angaben zu den Quellen: QUELLEN.md und src/plan/sources.ts.
 */

export interface Why {
  title: string;
  text: string;
  sources: SourceId[];
  /** Faustregel der App (keine Studie). */
  rule?: boolean;
}

export const WHY = {
  /* ---------- Aufteilung der Woche ---------- */
  splitGk1: {
    title: 'Eine Kraft-Einheit',
    text: 'Mit einer Kraft-Einheit pro Woche kommt jeder Muskel einmal dran. Die WHO empfiehlt Krafttraining an mindestens 2 Tagen pro Woche – wenn es irgendwie passt, plane eine Einheit mehr ein.',
    sources: ['who2020', 'schoenfeld2016freq'],
  },
  splitGk: {
    title: 'Ganzkörper',
    text: 'Jede Kraft-Einheit trainiert den ganzen Körper. So kommt jeder Muskel mindestens 2-mal pro Woche dran. Das empfehlen WHO und ACSM, und es schneidet in Studien besser ab als einmal pro Woche.',
    sources: ['who2020', 'acsm2026', 'schoenfeld2016freq'],
  },
  splitOkUk: {
    title: 'Oberkörper / Unterkörper',
    text: 'Bei 4 oder mehr Kraft-Einheiten wechseln sich Oberkörper- und Unterkörper-Tage ab. Jede Einheit bleibt kürzer, und jeder Muskel kommt trotzdem 2-mal pro Woche dran. Bei gleicher Satzzahl ist die genaue Aufteilung zweitrangig.',
    sources: ['schoenfeld2016freq', 'pelland2025'],
  },
  splitPpl: {
    title: 'Drücken / Ziehen / Beine',
    text: 'Bei 6 Kraft-Einheiten gibt es Drück-Tage (Brust, Schultern, Trizeps), Zieh-Tage (Rücken, Bizeps) und Bein-Tage, jeweils 2-mal. Jeder Muskel kommt so 2-mal pro Woche dran.',
    sources: ['schoenfeld2016freq', 'pelland2025'],
  },
  mixGoal: {
    title: 'Kraft und Ausdauer im Plan',
    text: 'Wie viele Kraft- und Ausdauer-Einheiten du bekommst, richtet sich nach deinem Hauptziel. Die genaue Verteilung ist eine Faustregel der App; Grundlage sind die WHO-Empfehlungen (Kraft an 2 Tagen, dazu Ausdauer).',
    sources: ['who2020'],
    rule: true,
  },
  fatLoss: {
    title: 'Abnehmen mit Muskeln',
    text: 'Beim Abnehmen bleibt Krafttraining der Kern, damit du Muskeln behältst. In Studien hat ein großes Kaloriendefizit (mehr als etwa 500 kcal pro Tag) den Muskelaufbau gebremst, die Kraft aber kaum. Ausdauer kommt dazu und verbraucht zusätzlich Energie.',
    sources: ['murphy2022', 'who2020'],
  },
  who: {
    title: 'Bewegung insgesamt',
    text: 'Die WHO empfiehlt Erwachsenen pro Woche 150–300 Minuten moderate oder 75–150 Minuten intensive Bewegung, dazu Krafttraining an mindestens 2 Tagen. Padel, Fußball und Laufen zählen zur Bewegung.',
    sources: ['who2020'],
  },
  consistency: {
    title: 'Regelmäßig schlägt perfekt',
    text: 'Das neue ACSM-Positionspapier betont: Regelmäßig alle großen Muskeln mindestens 2-mal pro Woche zu trainieren ist wichtiger als ein „perfekter“ Plan. Lieber eine Einheit kürzer als ausfallen lassen.',
    sources: ['acsm2026'],
  },

  /* ---------- Krafttraining ---------- */
  volume: {
    title: 'Anzahl der Sätze',
    text: 'Mehr Sätze pro Muskel und Woche bringen mehr Muskelwachstum, aber jeder zusätzliche Satz bringt etwas weniger. Die App startet mit einer machbaren Menge und erhöht sie nur, wenn du regelmäßig trainierst. Sätze, bei denen ein Muskel nur mithilft, zählen halb.',
    sources: ['schoenfeld2017', 'pelland2025'],
  },
  repsCompound: {
    title: 'Wiederholungen bei Grundübungen',
    text: 'Muskeln wachsen mit leichten und schweren Gewichten ähnlich gut, wenn du nah genug an deine Grenze gehst. Für Kraft sind schwerere Gewichte etwas besser. Darum liegen Grundübungen bei etwa 6–12 Wiederholungen.',
    sources: ['lopez2021', 'acsm2009'],
  },
  repsIsolation: {
    title: 'Wiederholungen bei kleinen Übungen',
    text: 'Bei kleinen Übungen (z. B. Bizepscurls) sind 10–15 Wiederholungen angenehmer für die Gelenke und genauso wirksam fürs Muskelwachstum, solange du nah an die Grenze gehst.',
    sources: ['lopez2021'],
  },
  repsBodyweight: {
    title: 'Übungen mit Körpergewicht',
    text: 'Ohne Zusatzgewicht brauchst du mehr Wiederholungen, um nah an deine Grenze zu kommen. Das wirkt fürs Muskelwachstum ähnlich wie schwerere Gewichte.',
    sources: ['lopez2021'],
  },
  repsTime: {
    title: 'Halteübungen',
    text: 'Bei Halteübungen wie dem Unterarmstütz zählt die Zeit. Die Spanne ist ein Startwert der App; steigere dich in kleinen Schritten.',
    sources: [],
    rule: true,
  },
  rir: {
    title: 'Wiederholungen in Reserve (RIR)',
    text: 'RIR 2 heißt: Hör auf, wenn noch etwa 2 saubere Wiederholungen gegangen wären. Bis zum völligen Versagen zu gehen bringt laut Studien kaum mehr, macht aber müder. Zu weit weg von der Grenze wachsen Muskeln aber schlechter.',
    sources: ['refalo2023', 'robinson2024', 'acsm2026'],
  },
  rirBeginner: {
    title: 'Mehr Reserve am Anfang',
    text: 'RIR heißt „Wiederholungen in Reserve“: RIR 2–3 bedeutet, du hörst auf, wenn noch 2–3 saubere Wiederholungen gegangen wären. Am Anfang lernst du die Technik und wie sich das anfühlt. Darum plant die App hier etwas mehr Reserve ein.',
    sources: [],
    rule: true,
  },
  rest: {
    title: 'Pausen zwischen den Sätzen',
    text: 'Grundübungen: 2 Minuten Pause, kleine Übungen: 1,5 Minuten. Pausen über 1 Minute schneiden beim Muskelaufbau etwas besser ab als ganz kurze; ab etwa 1,5 Minuten gab es kaum noch Unterschiede. Bei schweren Grundübungen hilft eine längere Pause der Kraft.',
    sources: ['singer2024', 'schoenfeld2016rest'],
  },
  restShort: {
    title: 'Kürzere Pausen bei 30 Minuten',
    text: 'Weil deine Einheit nur 30 Minuten hat, sind die Pausen etwas kürzer (1,5 bzw. 1 Minute). Kürzere Pausen bringen etwas weniger, aber eine kurze Einheit ist viel besser als keine.',
    sources: ['singer2024'],
    rule: true,
  },
  progression: {
    title: 'Gewicht steigern (doppelte Progression)',
    text: 'Du bleibst beim gleichen Gewicht, bis du in allen Sätzen die obere Wiederholungszahl schaffst. Dann steigt das Gewicht um etwa 2–10 % und du fängst wieder unten an. Die ACSM empfahl genau diese Steigerung, sobald 1–2 Wiederholungen mehr als geplant gehen.',
    sources: ['acsm2009'],
  },
  comeback: {
    title: 'Nach einer Pause',
    text: 'Nach mehr als 2 Wochen Pause schlägt die App etwas weniger Gewicht vor (10 % bzw. nach 4 Wochen 20 %). In Studien kamen Kraft und Muskeln nach kurzen Pausen schnell zurück. Die genauen Prozente sind eine Faustregel der App.',
    sources: ['ogasawara2013'],
    rule: true,
  },
  exerciseChoice: {
    title: 'Auswahl der Übungen',
    text: 'Jede Einheit beginnt mit großen Grundübungen (mehrere Gelenke, viel Muskulatur), danach kommen kleine Übungen. Übungen, die einen Bereich belasten, bei dem du Beschwerden angegeben hast, werden möglichst ersetzt. Die Zusammenstellung ist eine Faustregel der App.',
    sources: [],
    rule: true,
  },
  swap: {
    title: 'Übung tauschen',
    text: 'Gefällt dir eine Übung nicht oder ist das Gerät besetzt, tausch sie gegen eine andere für dieselbe Muskelgruppe. Wichtig ist, dass der Muskel genug Sätze nah an der Grenze bekommt – nicht die genaue Übung.',
    sources: ['acsm2026'],
  },

  /* ---------- Ausdauer ---------- */
  concurrent: {
    title: 'Kraft und Ausdauer zusammen',
    text: 'Kraft und Ausdauer vertragen sich gut: Muskelaufbau und Maximalkraft leiden in Studien kaum. Die App legt Lauf- und Kraft-Einheiten möglichst auf verschiedene Tage. Machst du doch beides an einem Tag: erst Kraft, dann Ausdauer, und am besten mit einigen Stunden Abstand.',
    sources: ['schumann2022', 'murlasits2018', 'robineau2016'],
  },
  easyRun: {
    title: 'Lockerer Lauf',
    text: 'Locker heißt: Du kannst dabei in ganzen Sätzen reden. Erfahrene Ausdauersportler machen etwa 80 % ihrer Einheiten locker und nur etwa 20 % hart. Am Anfang sind Gehpausen völlig in Ordnung.',
    sources: ['seiler2010'],
  },
  longRun: {
    title: 'Längerer Lauf',
    text: 'Ein Lauf pro Woche ist etwas länger, aber genauso locker. Mach ihn nicht mehr als etwa 10 % länger als deinen längsten Lauf der letzten 30 Tage.',
    sources: ['frandsen2025', 'seiler2010'],
  },
  runSpike: {
    title: 'Nicht zu viel auf einmal',
    text: 'In einer großen Studie mit über 5000 Läufern stieg das Verletzungsrisiko, wenn ein einzelner Lauf mehr als 10 % länger war als der längste Lauf der 30 Tage davor. Darum zeigt die App dir eine Obergrenze für heute.',
    sources: ['frandsen2025'],
  },
  intervals: {
    title: '4×4-Intervalle',
    text: '4 Minuten hart (Sprechen fällt schwer), 3 Minuten locker – das hat in einer Studie die Ausdauer (VO2max) stärker verbessert als gleich viel lockeres Laufen. Eine harte Einheit pro Woche reicht, der Rest bleibt locker.',
    sources: ['helgerud2007', 'seiler2010'],
  },
  intervalsLater: {
    title: 'Erst Grundlage, dann Intervalle',
    text: 'In den ersten 6 Wochen plant die App bei Anfängern und Wiedereinsteigern nur lockere Läufe. Harte Intervalle kommen ab dem nächsten Plan dazu. Das ist eine Faustregel der App.',
    sources: [],
    rule: true,
  },
  noIntervalsHeart: {
    title: 'Keine harten Intervalle',
    text: 'Du hast Herz, Kreislauf oder Atmung als Einschränkung angegeben. Darum plant die App keine harten Intervalle. Sprich mit deiner Ärztin oder deinem Arzt, was für dich passt.',
    sources: [],
    rule: true,
  },

  /* ---------- Wochentage ---------- */
  fixedSport: {
    title: 'Padel, Fußball und andere feste Termine',
    text: 'Deine festen Termine zählen als Training. Am Tag davor plant die App möglichst keine Bein-Einheit und keine harten Intervalle, damit du frisch bist. Nach einem Fußballspiel kann die volle Erholung mehr als 3 Tage dauern.',
    sources: ['nedelec2012'],
    rule: true,
  },
  placement: {
    title: 'Verteilung auf die Woche',
    text: 'Die App verteilt die Einheiten so, dass gleiche Kraft-Einheiten nicht direkt hintereinander liegen, dass möglichst nicht mehr als 3 Trainingstage am Stück kommen und dass deine Wunsch-Tage genutzt werden. Das ist eine Faustregel der App.',
    sources: [],
    rule: true,
  },

  /* ---------- Plan anpassen ---------- */
  review: {
    title: 'Alle 6 Wochen anpassen',
    text: 'Nach 6 Wochen schaut die App mit dir zurück: Wie oft hast du trainiert? Lief es gut, gibt es etwas mehr Sätze oder längere Läufe. Die 6 Wochen sind eine Faustregel der App.',
    sources: [],
    rule: true,
  },
  deload: {
    title: 'Leichtere Woche',
    text: 'In einer leichteren Woche machst du weniger Sätze mit mehr Reserve, um Müdigkeit abzubauen. Trainer setzen das oft ein; in Studien ist es aber kaum geprüft. Darum ist die leichtere Woche freiwillig.',
    sources: ['bell2023'],
  },
  /* ---------- Schwerpunkt-Pläne ---------- */
  focusVolume: {
    title: 'Schwerpunkt, normal, erhalten',
    text: 'Mehr Sätze pro Muskel und Woche bringen mehr Muskelwachstum, jeder weitere Satz aber etwas weniger. Darum bekommen Schwerpunkt-Muskeln etwa 16 Sätze pro Woche, normale etwa 10 – das ACSM nennt rund 10 als Richtwert. Die genauen Zahlen (am Anfang etwas weniger) sind Faustregeln der App.',
    sources: ['pelland2025', 'schoenfeld2017', 'acsm2026'],
  },
  maintain: {
    title: 'Muskeln erhalten',
    text: 'Um Muskeln zu halten, reicht deutlich weniger Training: In einer Studie behielten jüngere Erwachsene ihre Muskeln 32 Wochen lang mit einem Drittel des vorherigen Trainings. Wichtig ist, dass die Sätze anstrengend bleiben. Darum bekommen Bereiche mit „Erhalten“ nur wenige, aber echte Sätze.',
    sources: ['bickel2011', 'spiering2021'],
  },
  frequency: {
    title: 'Wie oft pro Woche?',
    text: 'Ob ein Muskel 1-, 2- oder 3-mal pro Woche drankommt, macht fürs Wachstum kaum einen Unterschied, wenn die Sätze pro Woche gleich sind. Die App verteilt die Sätze trotzdem auf mindestens 2 Tage: So bleibt jede Einheit kürzer, und das ACSM empfiehlt 2-mal pro Woche.',
    sources: ['pelland2025', 'acsm2026'],
  },
  perSession: {
    title: 'Nicht zu viel auf einmal',
    text: 'Eine Auswertung vieler Studien deutet an: Ab etwa 11 Sätzen für einen Muskel in einer Einheit bringt jeder weitere Satz deutlich weniger. Die App plant darum höchstens etwa 10 pro Muskel und Einheit und verteilt den Rest auf andere Tage. Die Arbeit ist noch nicht von Fachleuten begutachtet.',
    sources: ['remmert2025'],
  },
  rirIsolation: {
    title: 'Kleine Übungen näher an die Grenze',
    text: 'Je näher ein Satz am Muskelversagen endet, desto mehr wächst der Muskel im Schnitt – bis zum völligen Versagen zu gehen brachte aber nicht mehr als 1–2 Wiederholungen davor aufzuhören und ermüdet stärker. Darum: große Übungen 1–2 in Reserve, kleine Übungen wie Curls 0–1 (der letzte Satz darf bis zum Versagen gehen). Am Anfang plant die App überall mehr Reserve ein.',
    sources: ['robinson2024', 'refalo2024', 'refalo2023'],
  },
  lengthened: {
    title: 'Muskel in der Dehnung trainieren',
    text: 'Eine Übersichtsarbeit fand: Bewegungen über den ganzen Weg oder im gedehnten Bereich ließen Muskeln meist mehr wachsen als nur im verkürzten Bereich. Darum steht bei jedem Bereich eine Übung mit guter Dehnung oben. Trotzdem gilt: Die beste Übung ist die, die du gerne und sauber machst.',
    sources: ['kassiano2023'],
  },
  upperChest: {
    title: 'Obere Brust: schräg drücken',
    text: 'In einer Studie mit 72 untrainierten jungen Männern wuchs der obere Teil der Brust beim Schrägbankdrücken am meisten, verglichen mit flachem Bankdrücken. Die Studie ist klein und lief nur 8 Wochen.',
    sources: ['chaves2020'],
  },
  tricepsOverhead: {
    title: 'Trizeps über Kopf',
    text: 'Über Kopf wird der lange Teil des Trizeps stärker gedehnt. In einer Studie wuchs er mit Strecken über Kopf etwa 1,5-mal so stark wie mit Trizepsdrücken am Kabel (21 Personen, ein Arm je Übung).',
    sources: ['maeo2023'],
  },
  bicepsRegions: {
    title: 'Bizeps: zwei Arten Curls',
    text: 'In einer Studie mit 63 jungen Frauen wuchs der Bizeps bei Schrägbank-Curls (Arm hinter dem Körper) eher im oberen Teil, bei Scottcurls eher im unteren. Bei Schwerpunkt Arme plant die App darum beide Arten ein.',
    sources: ['curls2025'],
  },
  legCurlSeated: {
    title: 'Beinbeuger sitzend',
    text: 'Im Sitzen ist die Oberschenkel-Rückseite stärker gedehnt. In einer Studie wuchs sie sitzend um etwa 14 %, liegend um etwa 9 % (20 Personen, ein Bein je Variante).',
    sources: ['maeo2021'],
  },
  ownChoice: {
    title: 'Deine Übung',
    text: 'Fürs Wachstum zählt vor allem, dass der Muskel genug anstrengende Sätze bekommt – nicht eine bestimmte Übung. Darum wählst du pro Bereich selbst; oben steht die Empfehlung der App mit Begründung. Wer eine Übung gerne macht, bleibt eher dran.',
    sources: ['acsm2026'],
  },
} satisfies Record<string, Why>;

export type WhyId = keyof typeof WHY;
