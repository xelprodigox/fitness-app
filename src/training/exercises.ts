import type { LimitationArea } from '../profile/model';

/*
 * Übungsbibliothek: deutsche Namen, Muskelgruppe, Gerät, kurze Ausführungshinweise.
 * Die Hinweise sind allgemeine Technik-Tipps, keine medizinische Beratung.
 *
 * `stresses`: Gelenke/Bereiche, die bei der Übung deutlich mitarbeiten. Hast du dort im Profil
 * eine Einschränkung angegeben, zeigt die App einen Hinweis.
 * Die IDs nie ändern – sie stehen in deinen gespeicherten Einheiten.
 */

export type Muscle =
  | 'brust'
  | 'ruecken'
  | 'schultern'
  | 'bizeps'
  | 'trizeps'
  | 'beine_vorne'
  | 'beine_hinten'
  | 'po'
  | 'waden'
  | 'rumpf';

export type Equipment = 'langhantel' | 'kurzhantel' | 'maschine' | 'kabel' | 'koerper' | 'kettlebell';

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  /** Weitere Muskeln, die mitarbeiten. */
  secondary?: Muscle[];
  equipment: Equipment;
  /** Mehrgelenkige Grundübung (längere Pause vorgeschlagen). */
  compound: boolean;
  /** Gemessen in Wiederholungen oder Sekunden (z. B. Unterarmstütz). */
  unit: 'wdh' | 'sek';
  stresses: LimitationArea[];
  hint: string;
  /** Selbst angelegt. */
  custom?: boolean;
}

/** Eigene Übung, wie sie in der Datenbank liegt. */
export interface CustomExercise extends Exercise {
  profileId: string;
  custom: true;
  createdAt: number;
}

export const MUSCLES: { id: Muscle; label: string }[] = [
  { id: 'brust', label: 'Brust' },
  { id: 'ruecken', label: 'Rücken' },
  { id: 'schultern', label: 'Schultern' },
  { id: 'bizeps', label: 'Bizeps' },
  { id: 'trizeps', label: 'Trizeps' },
  { id: 'beine_vorne', label: 'Oberschenkel vorne' },
  { id: 'beine_hinten', label: 'Oberschenkel hinten' },
  { id: 'po', label: 'Po' },
  { id: 'waden', label: 'Waden' },
  { id: 'rumpf', label: 'Bauch und Rumpf' },
];

/** Grobe Gruppen für den Filter in der Übungsauswahl. */
export const MUSCLE_FILTERS: { id: string; label: string; muscles: Muscle[] }[] = [
  { id: 'brust', label: 'Brust', muscles: ['brust'] },
  { id: 'ruecken', label: 'Rücken', muscles: ['ruecken'] },
  { id: 'schultern', label: 'Schultern', muscles: ['schultern'] },
  { id: 'arme', label: 'Arme', muscles: ['bizeps', 'trizeps'] },
  { id: 'beine', label: 'Beine und Po', muscles: ['beine_vorne', 'beine_hinten', 'po', 'waden'] },
  { id: 'rumpf', label: 'Rumpf', muscles: ['rumpf'] },
];

export const EQUIPMENT: { id: Equipment; label: string }[] = [
  { id: 'langhantel', label: 'Langhantel' },
  { id: 'kurzhantel', label: 'Kurzhanteln' },
  { id: 'maschine', label: 'Maschine' },
  { id: 'kabel', label: 'Kabelzug' },
  { id: 'koerper', label: 'Körpergewicht' },
  { id: 'kettlebell', label: 'Kettlebell' },
];

export const EXERCISES: Exercise[] = [
  /* ---------- Brust ---------- */
  {
    id: 'bankdruecken-lh',
    name: 'Bankdrücken (Langhantel)',
    muscle: 'brust',
    secondary: ['trizeps', 'schultern'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen', 'handgelenk'],
    hint: 'Schulterblätter zusammen und nach unten ziehen, Füße fest auf den Boden. Stange kontrolliert zur unteren Brust senken, dann kraftvoll hochdrücken. Mit Sicherung oder Partner trainieren.',
  },
  {
    id: 'bankdruecken-kh',
    name: 'Bankdrücken (Kurzhanteln)',
    muscle: 'brust',
    secondary: ['trizeps', 'schultern'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen', 'handgelenk'],
    hint: 'Hanteln auf Brusthöhe, Ellbogen leicht schräg zum Körper (nicht seitlich abgespreizt). Langsam senken, bis du eine Dehnung in der Brust spürst, dann hochdrücken.',
  },
  {
    id: 'schraegbank-kh',
    name: 'Schrägbankdrücken (Kurzhanteln)',
    muscle: 'brust',
    secondary: ['schultern', 'trizeps'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen'],
    hint: 'Bank auf etwa 30 Grad stellen. Hanteln über der oberen Brust hochdrücken, kontrolliert absenken. Rücken bleibt an der Lehne.',
  },
  {
    id: 'brustpresse',
    name: 'Brustpresse (Maschine)',
    muscle: 'brust',
    secondary: ['trizeps', 'schultern'],
    equipment: 'maschine',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen'],
    hint: 'Sitz so einstellen, dass die Griffe auf Brusthöhe sind. Nach vorne drücken, ohne die Ellbogen ganz durchzustrecken, langsam zurück.',
  },
  {
    id: 'butterfly',
    name: 'Butterfly (Maschine)',
    muscle: 'brust',
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Arme leicht gebeugt lassen und vor der Brust zusammenführen. Langsam öffnen, nur so weit, wie es in der Schulter angenehm bleibt.',
  },
  {
    id: 'kabel-fliegende',
    name: 'Fliegende am Kabelzug',
    muscle: 'brust',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Leicht vorgebeugt stehen, Arme leicht gebeugt. Griffe in einem Bogen vor dem Körper zusammenführen, kontrolliert zurück.',
  },
  {
    id: 'liegestuetze',
    name: 'Liegestütze',
    muscle: 'brust',
    secondary: ['trizeps', 'schultern', 'rumpf'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'handgelenk', 'ellbogen'],
    hint: 'Hände etwas breiter als die Schultern, Körper bildet eine gerade Linie. Brust bis knapp über den Boden senken. Zu schwer? Hände erhöht auf eine Bank.',
  },
  {
    id: 'dips',
    name: 'Dips (Barren)',
    muscle: 'brust',
    secondary: ['trizeps', 'schultern'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen'],
    hint: 'Leicht nach vorne lehnen, Ellbogen nach hinten führen. Nur so tief, wie es in der Schulter angenehm ist, dann hochdrücken. Zu schwer? Maschine mit Unterstützung nutzen.',
  },

  /* ---------- Rücken ---------- */
  {
    id: 'klimmzuege',
    name: 'Klimmzüge',
    muscle: 'ruecken',
    secondary: ['bizeps'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen'],
    hint: 'Aus dem Hang die Schulterblätter nach unten ziehen, dann Brust zur Stange. Kontrolliert ablassen. Zu schwer? Gummiband oder Maschine mit Unterstützung.',
  },
  {
    id: 'australian-rows',
    name: 'Rudern unter der Stange (Körpergewicht)',
    muscle: 'ruecken',
    secondary: ['bizeps'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['ellbogen', 'schulter'],
    hint: 'Unter eine hüfthohe Stange (z. B. Reck im Park) legen, Körper gerade wie ein Brett. Brust zur Stange ziehen, kurz halten, langsam ablassen. Je flacher du liegst, desto schwerer.',
  },
  {
    id: 'latzug',
    name: 'Latzug',
    muscle: 'ruecken',
    secondary: ['bizeps'],
    equipment: 'kabel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen'],
    hint: 'Aufrecht sitzen, Brust raus. Stange zur oberen Brust ziehen, Ellbogen nach unten. Langsam zurück, bis die Arme fast gestreckt sind.',
  },
  {
    id: 'rudern-lh',
    name: 'Rudern vorgebeugt (Langhantel)',
    muscle: 'ruecken',
    secondary: ['bizeps', 'beine_hinten'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['unterer_ruecken', 'ellbogen'],
    hint: 'Hüfte nach hinten schieben, Rücken gerade, Oberkörper weit vorgebeugt. Stange zum Bauchnabel ziehen. Der Rücken bleibt die ganze Zeit gerade.',
  },
  {
    id: 'rudern-kh',
    name: 'Rudern einarmig (Kurzhantel)',
    muscle: 'ruecken',
    secondary: ['bizeps'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Eine Hand und ein Knie auf der Bank, Rücken gerade. Hantel Richtung Hüfte ziehen, Ellbogen nah am Körper. Werte gelten pro Seite.',
  },
  {
    id: 'rudern-kabel',
    name: 'Rudern am Kabelzug (sitzend)',
    muscle: 'ruecken',
    secondary: ['bizeps'],
    equipment: 'kabel',
    compound: true,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Aufrecht sitzen, Knie leicht gebeugt. Griff zum Bauch ziehen und die Schulterblätter zusammendrücken. Nicht mit dem Oberkörper schwingen.',
  },
  {
    id: 'rudern-maschine',
    name: 'Rudern an der Maschine (brustgestützt)',
    muscle: 'ruecken',
    secondary: ['bizeps'],
    equipment: 'maschine',
    compound: true,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Brust an das Polster, Griffe nach hinten ziehen, Schulterblätter zusammen. Schont den unteren Rücken.',
  },
  {
    id: 'kreuzheben',
    name: 'Kreuzheben (Langhantel)',
    muscle: 'ruecken',
    secondary: ['po', 'beine_hinten', 'beine_vorne'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['unterer_ruecken', 'huefte', 'knie'],
    hint: 'Stange über der Fußmitte, Rücken gerade, Brust raus. Mit den Beinen vom Boden drücken, Stange nah am Körper. Oben aufrecht stehen, nicht nach hinten lehnen. Technik am besten mit leichtem Gewicht zeigen lassen.',
  },
  {
    id: 'rumaenisches-kreuzheben',
    name: 'Rumänisches Kreuzheben',
    muscle: 'beine_hinten',
    secondary: ['po', 'ruecken'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['unterer_ruecken', 'huefte'],
    hint: 'Knie leicht gebeugt, Hüfte weit nach hinten schieben, Stange nah an den Beinen nach unten. Nur so tief, wie der Rücken gerade bleibt. Geht auch mit Kurzhanteln.',
  },
  {
    id: 'rueckenstrecker',
    name: 'Rückenstrecker (Hyperextension)',
    muscle: 'ruecken',
    secondary: ['po', 'beine_hinten'],
    equipment: 'koerper',
    compound: false,
    unit: 'wdh',
    stresses: ['unterer_ruecken'],
    hint: 'Polster unter der Hüfte. Oberkörper langsam senken und wieder heben, bis der Körper eine Linie bildet. Nicht ins Hohlkreuz überstrecken.',
  },
  {
    id: 'face-pulls',
    name: 'Face Pulls (Kabelzug)',
    muscle: 'schultern',
    secondary: ['ruecken'],
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Seil auf Kopfhöhe. Zum Gesicht ziehen und dabei die Hände nach außen drehen, Ellbogen hoch. Leichtes Gewicht, saubere Bewegung.',
  },

  /* ---------- Schultern ---------- */
  {
    id: 'schulterdruecken-kh',
    name: 'Schulterdrücken (Kurzhanteln)',
    muscle: 'schultern',
    secondary: ['trizeps'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen', 'nacken'],
    hint: 'Aufrecht sitzen, Rücken an der Lehne. Hanteln von Schulterhöhe über den Kopf drücken, kontrolliert zurück.',
  },
  {
    id: 'schulterdruecken-lh',
    name: 'Schulterdrücken stehend (Langhantel)',
    muscle: 'schultern',
    secondary: ['trizeps', 'rumpf'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen', 'unterer_ruecken'],
    hint: 'Po und Bauch anspannen, Stange von der Brust gerade über den Kopf drücken. Kopf kurz zurücknehmen, damit die Stange vorbeikommt. Kein Hohlkreuz.',
  },
  {
    id: 'schulterpresse',
    name: 'Schulterpresse (Maschine)',
    muscle: 'schultern',
    secondary: ['trizeps'],
    equipment: 'maschine',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen'],
    hint: 'Sitz so einstellen, dass die Griffe auf Schulterhöhe sind. Nach oben drücken, langsam zurück.',
  },
  {
    id: 'pike-liegestuetze',
    name: 'Pike-Liegestütze (Schultern)',
    muscle: 'schultern',
    secondary: ['trizeps'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'handgelenk', 'nacken'],
    hint: 'Aus dem Liegestütz den Po hoch schieben, sodass dein Körper ein umgedrehtes V bildet. Kopf zwischen den Händen Richtung Boden senken und wieder hochdrücken.',
  },
  {
    id: 'seitheben',
    name: 'Seitheben (Kurzhanteln)',
    muscle: 'schultern',
    equipment: 'kurzhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Arme leicht gebeugt seitlich bis etwa Schulterhöhe heben, langsam senken. Leichtes Gewicht, nicht schwingen.',
  },
  {
    id: 'reverse-butterfly',
    name: 'Reverse Butterfly (Maschine)',
    muscle: 'schultern',
    secondary: ['ruecken'],
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Brust ans Polster, Arme leicht gebeugt nach hinten außen führen. Trainiert die hintere Schulter.',
  },

  /* ---------- Bizeps ---------- */
  {
    id: 'bizeps-kh',
    name: 'Bizepscurls (Kurzhanteln)',
    muscle: 'bizeps',
    equipment: 'kurzhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'handgelenk'],
    hint: 'Ellbogen bleiben am Körper. Hanteln hochbeugen, oben kurz halten, langsam senken. Nicht mit dem Oberkörper schwingen.',
  },
  {
    id: 'bizeps-lh',
    name: 'Bizepscurls (SZ- oder Langhantel)',
    muscle: 'bizeps',
    equipment: 'langhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'handgelenk'],
    hint: 'Schulterbreit greifen, Ellbogen am Körper. Stange hochbeugen und kontrolliert senken. Die SZ-Stange ist für die Handgelenke oft angenehmer.',
  },
  {
    id: 'hammercurls',
    name: 'Hammercurls',
    muscle: 'bizeps',
    equipment: 'kurzhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Daumen zeigen nach oben (wie beim Hammer). Hanteln hochbeugen, Ellbogen bleiben ruhig am Körper.',
  },
  {
    id: 'bizeps-kabel',
    name: 'Bizepscurls am Kabelzug',
    muscle: 'bizeps',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'handgelenk'],
    hint: 'Kabel unten einstellen, Ellbogen am Körper. Hochbeugen, langsam zurück. Der Zug bleibt die ganze Bewegung über gleichmäßig.',
  },

  /* ---------- Trizeps ---------- */
  {
    id: 'trizeps-kabel',
    name: 'Trizepsdrücken am Kabelzug',
    muscle: 'trizeps',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Ellbogen fest am Körper. Griff oder Seil nach unten drücken, bis die Arme gestreckt sind, langsam zurück.',
  },
  {
    id: 'stirndruecken',
    name: 'Stirndrücken (SZ-Stange)',
    muscle: 'trizeps',
    equipment: 'langhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Auf der Bank liegen, Oberarme senkrecht. Nur die Unterarme bewegen: Stange zur Stirn senken und wieder strecken.',
  },
  {
    id: 'trizeps-ueberkopf',
    name: 'Trizepsstrecken über Kopf',
    muscle: 'trizeps',
    equipment: 'kurzhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'schulter'],
    hint: 'Eine Hantel mit beiden Händen über dem Kopf. Hinter den Kopf senken, Ellbogen zeigen nach vorne, wieder strecken. Geht auch am Kabelzug.',
  },
  {
    id: 'enges-bankdruecken',
    name: 'Enges Bankdrücken',
    muscle: 'trizeps',
    secondary: ['brust', 'schultern'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['ellbogen', 'handgelenk', 'schulter'],
    hint: 'Hände etwa schulterbreit, Ellbogen nah am Körper. Stange zur unteren Brust und wieder hoch. Mit Sicherung trainieren.',
  },

  /* ---------- Beine und Po ---------- */
  {
    id: 'kniebeuge',
    name: 'Kniebeuge (Langhantel)',
    muscle: 'beine_vorne',
    secondary: ['po', 'beine_hinten', 'rumpf'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte', 'unterer_ruecken'],
    hint: 'Füße etwa schulterbreit, Fußspitzen leicht nach außen. Hüfte nach hinten unten, Knie zeigen in Richtung Fußspitzen, Rücken gerade. Im Rack mit Sicherungsablagen trainieren.',
  },
  {
    id: 'goblet-squat',
    name: 'Goblet Squat',
    muscle: 'beine_vorne',
    secondary: ['po', 'rumpf'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte'],
    hint: 'Kurzhantel oder Kettlebell vor der Brust halten. Tief in die Hocke, Oberkörper aufrecht, Ellbogen zwischen die Knie. Gut zum Lernen der Kniebeuge.',
  },
  {
    id: 'kniebeuge-koerper',
    name: 'Kniebeuge ohne Gewicht',
    muscle: 'beine_vorne',
    secondary: ['po'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte'],
    hint: 'Füße etwa schulterbreit, Arme nach vorne. Hüfte nach hinten unten, als ob du dich auf einen Stuhl setzt. Knie zeigen in Richtung Zehen, Fersen bleiben am Boden.',
  },
  {
    id: 'beinpresse',
    name: 'Beinpresse',
    muscle: 'beine_vorne',
    secondary: ['po'],
    equipment: 'maschine',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte'],
    hint: 'Füße schulterbreit auf die Platte. Langsam beugen, bis die Knie etwa im rechten Winkel sind, dann wegdrücken. Knie oben nicht durchdrücken, Po bleibt am Polster.',
  },
  {
    id: 'ausfallschritte',
    name: 'Ausfallschritte (Kurzhanteln)',
    muscle: 'beine_vorne',
    secondary: ['po'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte'],
    hint: 'Großer Schritt nach vorne, hinteres Knie fast bis zum Boden senken, Oberkörper aufrecht. Zurückdrücken. Werte gelten pro Bein.',
  },
  {
    id: 'ausfallschritte-koerper',
    name: 'Ausfallschritte ohne Gewicht',
    muscle: 'beine_vorne',
    secondary: ['po'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte'],
    hint: 'Großer Schritt nach vorne, hinteres Knie fast bis zum Boden senken, Oberkörper aufrecht. Über das vordere Bein zurückdrücken. Wiederholungen pro Bein.',
  },
  {
    id: 'bulgarische-kniebeuge',
    name: 'Bulgarische Kniebeuge',
    muscle: 'beine_vorne',
    secondary: ['po'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['knie', 'huefte'],
    hint: 'Hinterer Fuß liegt auf einer Bank. Vorderes Bein beugen, bis der Oberschenkel etwa waagerecht ist, wieder hochdrücken. Werte gelten pro Bein.',
  },
  {
    id: 'step-ups',
    name: 'Step-ups (Aufsteigen)',
    muscle: 'beine_vorne',
    secondary: ['po'],
    equipment: 'kurzhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['knie'],
    hint: 'Ganzen Fuß auf eine stabile Bank oder Box stellen und mit diesem Bein hochdrücken. Langsam wieder runter. Werte gelten pro Bein.',
  },
  {
    id: 'beinstrecker',
    name: 'Beinstrecker (Maschine)',
    muscle: 'beine_vorne',
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['knie'],
    hint: 'Drehpunkt der Maschine auf Höhe der Knie einstellen. Beine strecken, oben kurz halten, langsam zurück.',
  },
  {
    id: 'beinbeuger',
    name: 'Beinbeuger (Maschine)',
    muscle: 'beine_hinten',
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['knie'],
    hint: 'Drehpunkt auf Höhe der Knie. Fersen Richtung Po ziehen, langsam zurück. Hüfte bleibt am Polster.',
  },
  {
    id: 'hip-thrust',
    name: 'Hip Thrust (Langhantel)',
    muscle: 'po',
    secondary: ['beine_hinten'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['huefte', 'unterer_ruecken'],
    hint: 'Oberer Rücken an der Bank, Stange (mit Polster) auf der Hüfte. Hüfte hochdrücken, bis der Körper von Knie bis Schulter gerade ist, Po fest anspannen. Kein Hohlkreuz.',
  },
  {
    id: 'beckenheben',
    name: 'Beckenheben (Glute Bridge)',
    muscle: 'po',
    secondary: ['beine_hinten'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['huefte'],
    hint: 'Auf den Rücken legen, Füße aufgestellt. Becken hochdrücken, bis Knie, Hüfte und Schultern eine Linie bilden, oben den Po fest anspannen. Schwerer: einbeinig.',
  },
  {
    id: 'kettlebell-swing',
    name: 'Kettlebell Swing',
    muscle: 'po',
    secondary: ['beine_hinten', 'ruecken', 'rumpf'],
    equipment: 'kettlebell',
    compound: true,
    unit: 'wdh',
    stresses: ['unterer_ruecken', 'huefte'],
    hint: 'Die Kraft kommt aus der Hüfte, nicht aus den Armen: Hüfte nach hinten, dann explosiv nach vorne strecken. Kettlebell schwingt bis etwa Brusthöhe. Rücken gerade.',
  },
  {
    id: 'wadenheben',
    name: 'Wadenheben stehend',
    muscle: 'waden',
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['sprunggelenk'],
    hint: 'Fußballen auf einer Kante. Fersen tief absenken, dann so hoch wie möglich auf die Zehenspitzen. Oben kurz halten. Geht auch mit Kurzhanteln.',
  },

  /* ---------- Rumpf ---------- */
  {
    id: 'unterarmstuetz',
    name: 'Unterarmstütz (Plank)',
    muscle: 'rumpf',
    equipment: 'koerper',
    compound: false,
    unit: 'sek',
    stresses: ['schulter', 'unterer_ruecken'],
    hint: 'Auf Unterarmen und Zehen, Körper bildet eine gerade Linie. Bauch und Po anspannen, ruhig weiteratmen. Hüfte nicht durchhängen lassen.',
  },
  {
    id: 'seitstuetz',
    name: 'Seitstütz',
    muscle: 'rumpf',
    equipment: 'koerper',
    compound: false,
    unit: 'sek',
    stresses: ['schulter'],
    hint: 'Seitlich auf einem Unterarm, Körper gerade von Kopf bis Fuß. Hüfte oben halten. Zu schwer? Knie ablegen. Werte gelten pro Seite.',
  },
  {
    id: 'crunches',
    name: 'Crunches',
    muscle: 'rumpf',
    equipment: 'koerper',
    compound: false,
    unit: 'wdh',
    stresses: ['nacken'],
    hint: 'Rückenlage, Beine angewinkelt. Oberkörper nur ein Stück einrollen, bis die Schulterblätter abheben. Nicht am Kopf ziehen.',
  },
  {
    id: 'dead-bug',
    name: 'Dead Bug',
    muscle: 'rumpf',
    equipment: 'koerper',
    compound: false,
    unit: 'wdh',
    stresses: [],
    hint: 'Rückenlage, Arme nach oben, Knie im rechten Winkel. Gegenüberliegenden Arm und Bein langsam strecken, unterer Rücken bleibt am Boden. Wiederholungen pro Seite.',
  },
  {
    id: 'beinheben-haengend',
    name: 'Beinheben hängend',
    muscle: 'rumpf',
    equipment: 'koerper',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter', 'unterer_ruecken'],
    hint: 'An einer Stange hängen, Beine (oder angewinkelte Knie) kontrolliert anheben und langsam senken. Nicht schwingen.',
  },
  {
    id: 'pallof-press',
    name: 'Pallof Press (Kabelzug)',
    muscle: 'rumpf',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: [],
    hint: 'Seitlich zum Kabelzug stehen, Griff vor der Brust. Arme gerade nach vorne strecken und dem Zug zur Seite widerstehen. Wiederholungen pro Seite.',
  },
  {
    id: 'bauchroller',
    name: 'Bauchroller (Ab Wheel)',
    muscle: 'rumpf',
    secondary: ['schultern'],
    equipment: 'koerper',
    compound: false,
    unit: 'wdh',
    stresses: ['unterer_ruecken', 'schulter'],
    hint: 'Auf den Knien, Roller nach vorne rollen, nur so weit, wie du kein Hohlkreuz machst. Mit Bauchkraft zurückrollen.',
  },

  /* ---------- Weitere Übungen für Schwerpunkt-Pläne (ab Version 1.2) ---------- */
  {
    id: 'schraegbank-lh',
    name: 'Schrägbankdrücken (Langhantel)',
    muscle: 'brust',
    secondary: ['schultern', 'trizeps'],
    equipment: 'langhantel',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'ellbogen', 'handgelenk'],
    hint: 'Bank auf etwa 30 Grad. Stange kontrolliert zur oberen Brust senken, Ellbogen leicht schräg nach unten, dann hochdrücken. Füße fest am Boden.',
  },
  {
    id: 'schraeg-brustpresse',
    name: 'Schräge Brustpresse (Maschine)',
    muscle: 'brust',
    secondary: ['schultern', 'trizeps'],
    equipment: 'maschine',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Sitz so einstellen, dass die Griffe auf Höhe der oberen Brust sind. Nach vorne oben drücken, langsam zurück, bis die Brust leicht gedehnt ist.',
  },
  {
    id: 'liegestuetze-erhoeht',
    name: 'Liegestütze mit erhöhten Füßen',
    muscle: 'brust',
    secondary: ['schultern', 'trizeps', 'rumpf'],
    equipment: 'koerper',
    compound: true,
    unit: 'wdh',
    stresses: ['schulter', 'handgelenk'],
    hint: 'Füße auf einer Bank oder Stufe, Hände schulterbreit am Boden. Körper bleibt gerade wie ein Brett. Brust bis kurz über den Boden senken, hochdrücken.',
  },
  {
    id: 'kabel-fliegende-unten',
    name: 'Fliegende am Kabelzug von unten',
    muscle: 'brust',
    secondary: ['schultern'],
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Rollen unten einstellen. Arme leicht gebeugt in einem Bogen nach vorne oben zusammenführen, bis etwa auf Kinnhöhe. Langsam zurück, bis die Brust gedehnt ist.',
  },
  {
    id: 'seitheben-kabel',
    name: 'Seitheben am Kabelzug',
    muscle: 'schultern',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['schulter'],
    hint: 'Seitlich zum Kabelzug stehen, Rolle unten, Griff in der Hand, die weiter weg ist. Arm seitlich bis Schulterhöhe heben, langsam zurück.',
  },
  {
    id: 'schraegbank-curls',
    name: 'Schrägbank-Curls (Kurzhanteln)',
    muscle: 'bizeps',
    equipment: 'kurzhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'schulter'],
    hint: 'Bank auf etwa 45–60 Grad, zurücklehnen, Arme hängen gestreckt hinter dem Körper. Hanteln hochbeugen, Oberarme bleiben ruhig. Unten ganz strecken.',
  },
  {
    id: 'kabelcurls-hinten',
    name: 'Kabelcurls mit Arm hinter dem Körper',
    muscle: 'bizeps',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'schulter'],
    hint: 'Mit dem Rücken zum Kabelzug stehen, Rolle unten, einen Schritt nach vorne. Der Arm ist leicht hinter dem Körper. Hand zur Schulter beugen, langsam ganz strecken.',
  },
  {
    id: 'scottcurls',
    name: 'Scottcurls (SZ-Stange oder Maschine)',
    muscle: 'bizeps',
    equipment: 'langhantel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen'],
    hint: 'Oberarme liegen auf dem schrägen Polster. Gewicht hochbeugen und langsam fast ganz strecken – unten nicht fallen lassen.',
  },
  {
    id: 'trizeps-ueberkopf-kabel',
    name: 'Trizepsstrecken über Kopf am Kabelzug',
    muscle: 'trizeps',
    equipment: 'kabel',
    compound: false,
    unit: 'wdh',
    stresses: ['ellbogen', 'schulter'],
    hint: 'Mit dem Rücken zum Kabelzug, Seil hinter dem Kopf, leichter Schritt nach vorne. Ellbogen zeigen nach vorne oben. Arme nach vorne strecken, langsam zurück bis zur Dehnung.',
  },
  {
    id: 'beinbeuger-sitzend',
    name: 'Beinbeuger sitzend (Maschine)',
    muscle: 'beine_hinten',
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['knie'],
    hint: 'Oberschenkelpolster fest schließen, Drehpunkt auf Höhe der Knie. Fersen nach unten hinten ziehen, langsam zurück bis die Beine fast gestreckt sind.',
  },
  {
    id: 'wadenheben-sitzend',
    name: 'Wadenheben sitzend (Maschine)',
    muscle: 'waden',
    equipment: 'maschine',
    compound: false,
    unit: 'wdh',
    stresses: ['sprunggelenk'],
    hint: 'Polster auf den Oberschenkeln, Fußballen auf der Kante. Fersen tief absenken, hochdrücken und oben kurz halten.',
  },
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

/** Übung aus Bibliothek oder eigenen Übungen. Unbekannte (z. B. gelöschte) Übungen bekommen einen Platzhalter. */
export function findExercise(id: string, custom: Exercise[] = []): Exercise {
  return (
    BY_ID.get(id) ??
    custom.find((e) => e.id === id) ?? {
      id,
      name: 'Unbekannte Übung',
      muscle: 'rumpf',
      equipment: 'koerper',
      compound: false,
      unit: 'wdh',
      stresses: [],
      hint: '',
    }
  );
}

/** Gibt es die Übung (Bibliothek oder eigene)? */
export function hasExercise(id: string, custom: Exercise[] = []): boolean {
  return BY_ID.has(id) || custom.some((e) => e.id === id);
}

/** Vorgeschlagene Pause: Grundübungen 2 Minuten, sonst 1,5 Minuten. Anpassbar. */
export function defaultRestSec(exercise: Exercise): number {
  return exercise.compound ? 120 : 90;
}

/** Gewicht ist bei Körpergewichts-Übungen nur Zusatzgewicht. */
export function isBodyweight(exercise: Exercise): boolean {
  return exercise.equipment === 'koerper';
}

/** Suchtext normalisieren (Groß/Klein, Umlaute). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
