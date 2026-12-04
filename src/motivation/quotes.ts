import { formatDecimal } from '../profile/model';
import { formatClock } from '../lib/time';
import type { Facts } from './facts';

/*
 * Spruch-Bibliothek (Phase 6). Keine Kalendersprüche, sondern zwei Arten, die wirken sollen:
 * - "staunen": ein Bild im Kopf, wie andere dich sehen werden.
 * - "fakt": Zahlen aus deinen eigenen Daten (Platzhalter in {geschweiften Klammern}).
 * Ein Spruch mit Platzhaltern erscheint nur, wenn es für ALLE seine Platzhalter echte Daten gibt.
 * Der gleiche Spruch kommt nicht zu oft hintereinander (Verlauf der zuletzt gezeigten).
 */

export type QuoteSituation = 'oeffnen' | 'training' | 'bestleistung' | 'checkin' | 'comeback';
export type QuoteKind = 'staunen' | 'fakt' | 'comeback';

export interface QuoteTemplate {
  id: string;
  kind: QuoteKind;
  situations: QuoteSituation[];
  text: string;
}

export interface CustomQuote {
  id: string;
  text: string;
  createdAt: number;
}

const O: QuoteSituation = 'oeffnen';
const T: QuoteSituation = 'training';
const B: QuoteSituation = 'bestleistung';
const C: QuoteSituation = 'checkin';
const W: QuoteSituation = 'comeback';

const q = (id: string, kind: QuoteKind, situations: QuoteSituation[], text: string): QuoteTemplate => ({ id, kind, situations, text });

export const QUOTES: QuoteTemplate[] = [
  // ---------- Staunen: allgemein ----------
  q('s01', 'staunen', [O, T], 'Wenn die dich das nächste Mal sehen, werden sie zweimal hinschauen.'),
  q('s02', 'staunen', [O], 'Die anderen sitzen gerade auf der Couch. In 3 Monaten sieht man den Unterschied.'),
  q('s03', 'staunen', [O, T], 'Irgendwann fragt dich jemand: „Was machst du eigentlich anders?“ Die Antwort ist: das hier.'),
  q('s04', 'staunen', [O, T], 'Jede Einheit ist ein Stück von dem Foto, das du in ein paar Monaten neben dein Startfoto legst.'),
  q('s05', 'staunen', [O], 'Du baust gerade etwas, das man auf jedem Foto sehen wird. Nur noch nicht heute.'),
  q('s06', 'staunen', [O, T], 'Das T-Shirt, das jetzt noch spannt, sitzt bald anders.'),
  q('s07', 'staunen', [O], 'Der Moment, in dem jemand sagt „Du siehst anders aus“, kommt näher. Heute auch.'),
  q('s08', 'staunen', [O, T], 'Heute merkt es keiner. In 12 Wochen merkt es jeder.'),
  q('s09', 'staunen', [O], 'Gerade trainiert kaum jemand, den du kennst. Genau deshalb wirst du bald anders aussehen.'),
  q('s10', 'staunen', [O, T], 'Der Unterschied zwischen dir und den anderen entsteht an Tagen wie heute.'),
  q('s11', 'staunen', [O, T], 'Beim nächsten Familienessen fällt es jemandem auf. Vielleicht sagt keiner was. Aber man sieht es.'),
  q('s12', 'staunen', [O, T, C], 'In drei Monaten schaust du auf dein Startfoto und erkennst dich kaum wieder.'),
  q('s13', 'staunen', [O], 'Die Leute, die dich kennen, rechnen nicht damit. Umso besser.'),
  q('s14', 'staunen', [O, T], 'Andere fangen nächsten Montag an. Du bist schon mittendrin.'),
  q('s15', 'staunen', [T], 'Keiner hat diese Einheit gesehen. Aber jeder sieht irgendwann das Ergebnis.'),
  q('s16', 'staunen', [T], 'Wieder eine Einheit, von der die anderen nichts wissen. Noch.'),
  q('s17', 'staunen', [T], 'Erledigt. Genau aus solchen Wochen werden die, nach denen dich Leute fragen, was du machst.'),
  q('s18', 'staunen', [T, C], 'So entsteht ein Vorher-Nachher-Foto: eine Einheit nach der anderen.'),
  q('s19', 'staunen', [T], 'Einheit im Kasten. Dein Ich in drei Monaten weiß, dass es heute weitergegangen ist.'),
  q('s20', 'staunen', [T], 'Gemacht, während andere noch überlegt haben. Genau das sieht man später.'),
  q('s21', 'staunen', [O, T], 'Irgendwann sagt jemand: „Du bist ja richtig fit geworden.“ Heute arbeitest du an diesem Satz.'),
  q('s22', 'staunen', [O], 'Du musst niemandem etwas beweisen. Aber schön wird es trotzdem, wenn sie es sehen.'),
  q('s23', 'staunen', [T], 'Das war Training, das man nicht sieht – bis man es sieht.'),
  q('s24', 'staunen', [O], 'Stell dir das Foto vor, auf dem du in ein paar Monaten einfach nur dastehst. Und es passt.'),

  // ---------- Staunen: Check-in ----------
  q('c01', 'staunen', [C], 'Fotos lügen nicht. In ein paar Wochen legst du dieses neben das erste.'),
  q('c02', 'staunen', [C], 'Heute festgehalten. In ein paar Monaten bist du froh über genau diesen Check-in.'),
  q('c03', 'staunen', [C], 'Der Spiegel zeigt Veränderung zu langsam. Deshalb gibt es diese Fotos.'),
  q('c04', 'staunen', [C], 'Check-in erledigt. Zahlen statt Bauchgefühl – so siehst du, was wirklich passiert.'),
  q('c05', 'staunen', [C], 'Festgehalten. Wer misst, sieht Fortschritt, den der Spiegel noch versteckt.'),
  q('c06', 'staunen', [C], 'Wieder ein Check-in. Mit jedem wird dein Vorher-Nachher-Vergleich ehrlicher.'),

  // ---------- Staunen: Bestleistung ----------
  q('b01', 'staunen', [B], 'Bestleistung. Das sieht man irgendwann auch, wenn du einfach nur dastehst.'),
  q('b02', 'staunen', [B], 'Neue Bestleistung. Die Version von dir, die angefangen hat, hätte das nicht geschafft.'),
  q('b03', 'staunen', [B], 'Mehr als je zuvor. Das merkt man irgendwann auch an deiner Haltung.'),
  q('b04', 'staunen', [B], 'Bestleistung. Die anderen haben heute nicht mal angefangen.'),
  q('b05', 'staunen', [B], 'Neuer Rekord. Schreib ihn dir nicht auf – die App hat ihn schon.'),

  // ---------- Nach einer Pause ----------
  q('w01', 'comeback', [W], 'Eine Pause ist kein Ende. Sie wird erst eins, wenn du nicht zurückkommst.'),
  q('w02', 'comeback', [W], '{pauseDays} Tage Pause. Die nächste Einheit entscheidet, ob es eine Pause war oder das Ende.'),
  q('w03', 'comeback', [W], 'Niemand muss wissen, dass du eine Pause gemacht hast. Man soll nur das Ergebnis sehen.'),
  q('w04', 'comeback', [W], 'Die anderen haben auch aufgehört. Der Unterschied: Du kommst zurück.'),
  q('w05', 'comeback', [W], 'Kein schlechtes Gewissen. Nur die nächste Einheit.'),
  q('w06', 'comeback', [W], 'Was du schon geschafft hast, gehört dir. Lass es nicht verfallen.'),
  q('w07', 'comeback', [W], 'Die Couch hatte dich {pauseDays} Tage. Jetzt bist du wieder dran.'),
  q('w08', 'comeback', [W], 'Fang da an, wo du aufgehört hast – nur etwas leichter. Nach längeren Pausen plant die App die Gewichte niedriger ein.'),

  // ---------- Staunen-Moment ----------
  q('x01', 'staunen', [O, T], 'Noch {wowTime} bis {wow}. {wowSessions} Einheiten liegen noch zwischen dir und den Fotos von dort.'),
  q('x02', 'staunen', [O, T, W], '{wow} in {wowTime}. Wenn du da ankommst, soll man es sehen.'),
  q('x03', 'staunen', [O, T], 'Noch {wowTime} bis {wow}. Jede Einheit bis dahin sieht man auf den Fotos.'),
  q('x04', 'staunen', [O, T, W], 'Noch {wowTime}, dann sieht dich {wowPeople}. Mach, dass es auffällt.'),
  q('x05', 'staunen', [O, T], '{wowSessions} Einheiten bis {wow}. Das ist keine Ewigkeit. Das ist ein Plan.'),
  q('x06', 'staunen', [W], 'Noch {wowTime} bis {wow}. Jede Woche Pause fehlt dir dort. Heute zählt.'),
  q('x07', 'staunen', [O, T], 'Bei {wow} fragt dich jemand, was du gemacht hast. Du hast noch {wowTime}, um die Antwort zu liefern.'),
  q('x08', 'staunen', [C], 'Noch {wowTime} bis {wow}. Mit jedem Check-in siehst du, ob du auf Kurs bist.'),
  q('x09', 'staunen', [O], 'Noch {wowTime}. Dann stehst du bei {wow} – und alle anderen auch. Nur du hast trainiert.'),

  // ---------- Fakten aus deinen Daten ----------
  q('f01', 'fakt', [O, T, B, W], '{exercise}: +{gain} seit {since}. Schwarz auf weiß.'),
  q('f02', 'fakt', [O, T, B], 'Seit {since} hast du bei {exercise} {gain} draufgepackt. Das hast du dir erarbeitet.'),
  q('f03', 'fakt', [O, B], '+{gain} bei {exercise}. Das sieht man irgendwann auch im T-Shirt.'),
  q('f04', 'fakt', [O, T, C, W], 'Bauchumfang −{waist} seit dem Start. Das sieht man.'),
  q('f05', 'fakt', [O, C], '−{waist} am Bauch. Die Hose merkt es zuerst, die anderen kurz danach.'),
  q('f06', 'fakt', [O, C, W], '{weightLoss} weniger seit dem Start – im Durchschnitt, nicht an einem guten Tag.'),
  q('f07', 'fakt', [O, C], '{weightLoss} sind schon runter. Das hast du nicht geträumt, das steht in deinen Daten.'),
  q('f08', 'fakt', [O, T, C], 'Oberarm +{arm} seit dem Start. Die Ärmel merken es als Erstes.'),
  q('f09', 'fakt', [O, T, W], 'Deine {runDist} bist du {runFaster} schneller gelaufen als vor {runWeeks} Wochen.'),
  q('f10', 'fakt', [O, T], '{runFaster} schneller auf {runDist} als vor {runWeeks} Wochen. Das ist kein Zufall, das ist Training.'),
  q('f11', 'fakt', [O, T, W], '{sessions} Einheiten seit dem Start. Jede einzelne davon hättest du auch ausfallen lassen können.'),
  q('f12', 'fakt', [O, T], '{streak} Wochen am Stück trainiert. Lass die Reihe nicht an dieser Woche reißen.'),
  q('f13', 'fakt', [O, T], '{streak} Wochen ohne Lücke. So sieht Dranbleiben aus.'),
  q('f14', 'fakt', [O, T], 'Schon {weekSessions} Einheiten diese Woche. Die Woche gehört dir.'),
  q('f15', 'fakt', [W], '{sessions} Einheiten hast du schon hinter dir. Das soll nicht umsonst gewesen sein.'),
  q('f16', 'fakt', [O, T], 'In {weeks} verschiedenen Wochen hast du trainiert. Das ist keine Phase mehr, das bist du.'),
  q('f17', 'fakt', [O, T], '{sessions} Einheiten geschafft, noch {wowSessions} bis {wow}. Du bist unterwegs.'),
  q('f18', 'fakt', [B], '{exercise}: +{gain} seit {since}. Und heute noch eine Bestleistung obendrauf.'),
];

/** Werte für die Platzhalter. Fehlt ein Wert, erscheinen Sprüche mit diesem Platzhalter nicht. */
export type QuoteVars = Partial<
  Record<
    | 'wow'
    | 'wowPeople'
    | 'wowTime'
    | 'wowSessions'
    | 'sessions'
    | 'streak'
    | 'weeks'
    | 'weekSessions'
    | 'exercise'
    | 'gain'
    | 'since'
    | 'waist'
    | 'weightLoss'
    | 'arm'
    | 'runDist'
    | 'runFaster'
    | 'runWeeks'
    | 'pauseDays',
    string
  >
>;

/** Beschriftung der Platzhalter für die Spruch-Liste im Profil. */
export const VAR_LABELS: Record<keyof QuoteVars, string> = {
  wow: 'Staunen-Moment',
  wowPeople: 'wer dich sieht',
  wowTime: 'Zeit bis dahin',
  wowSessions: 'Anzahl',
  sessions: 'Anzahl',
  streak: 'Anzahl',
  weeks: 'Anzahl',
  weekSessions: 'Anzahl',
  exercise: 'Übung',
  gain: 'x kg',
  since: 'Monat',
  waist: 'x cm',
  weightLoss: 'x kg',
  arm: 'x cm',
  runDist: 'Strecke',
  runFaster: 'Sekunden',
  runWeeks: 'Anzahl',
  pauseDays: 'Anzahl',
};

const monthFmt = new Intl.DateTimeFormat('de-DE', { month: 'long' });
const monthYearFmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

/** Fakten -> Platzhalter-Werte. Nur sinnvolle Werte (z. B. Serie erst ab 2 Wochen). */
export function varsFromFacts(f: Facts, now = Date.now()): QuoteVars {
  const v: QuoteVars = {};
  if (f.wow && f.wow.days > 0) {
    v.wow = f.wow.title;
    if (f.wow.people) v.wowPeople = f.wow.people;
    v.wowTime = f.wow.days >= 14 ? `${f.wow.weeks} Wochen` : f.wow.days === 1 ? '1 Tag' : `${f.wow.days} Tage`;
    if (f.wow.sessionsLeft >= 2) v.wowSessions = String(f.wow.sessionsLeft);
  }
  if (f.sessions >= 3) v.sessions = String(f.sessions);
  if (f.streakWeeks >= 2) v.streak = String(f.streakWeeks);
  if (f.activeWeeks >= 4) v.weeks = String(f.activeWeeks);
  if (f.weekSessions >= 2) v.weekSessions = String(f.weekSessions);
  if (f.strength) {
    v.exercise = f.strength.name;
    v.gain = `${formatDecimal(f.strength.gainKg, 1)} kg`;
    v.since = new Date(f.strength.sinceTs).getFullYear() === new Date(now).getFullYear() ? monthFmt.format(f.strength.sinceTs) : monthYearFmt.format(f.strength.sinceTs);
  }
  if (f.waistDelta !== undefined) v.waist = `${formatDecimal(Math.abs(f.waistDelta), 1)} cm`;
  if (f.weightLoss !== undefined) v.weightLoss = `${formatDecimal(f.weightLoss, 1)} kg`;
  if (f.armGain !== undefined) v.arm = `${formatDecimal(f.armGain, 1)} cm`;
  if (f.run) {
    v.runDist = `${formatDecimal(f.run.distanceKm, 1)} km`;
    v.runFaster = f.run.fasterSec >= 60 ? `${formatClock(f.run.fasterSec)} min` : `${f.run.fasterSec} Sekunden`;
    v.runWeeks = String(f.run.weeksAgo);
  }
  if (f.daysSinceActivity !== undefined && f.daysSinceActivity >= 7) v.pauseDays = String(f.daysSinceActivity);
  return v;
}

const PLACEHOLDER = /\{(\w+)\}/g;

/** Platzhalter füllen. Fehlt einer -> undefined (Spruch nicht zeigen). */
export function render(text: string, vars: QuoteVars): string | undefined {
  let missing = false;
  const out = text.replace(PLACEHOLDER, (_, key: string) => {
    const value = vars[key as keyof QuoteVars];
    if (value === undefined) missing = true;
    return value ?? '';
  });
  return missing ? undefined : out;
}

export function placeholdersOf(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[1]);
}

export interface PickedQuote {
  id: string;
  text: string;
  kind: QuoteKind | 'eigen';
}

/** Wie viele zuletzt gezeigte Sprüche nicht sofort wiederkommen. */
export const HISTORY_SIZE = 30;

/**
 * Spruch für eine Situation auswählen.
 * Fakten-Sprüche (deine Zahlen) bekommen mehr Gewicht als allgemeine, eigene Sprüche kommen dazu.
 * Kürzlich gezeigte und ausgeblendete Sprüche werden übersprungen.
 */
export function pickQuote(opts: {
  situation: QuoteSituation;
  vars: QuoteVars;
  history?: string[];
  hidden?: string[];
  custom?: CustomQuote[];
  random?: () => number;
}): PickedQuote | undefined {
  const hidden = new Set(opts.hidden ?? []);
  const candidates: (PickedQuote & { weight: number })[] = [];
  for (const t of QUOTES) {
    if (!t.situations.includes(opts.situation) || hidden.has(t.id)) continue;
    const text = render(t.text, opts.vars);
    if (!text) continue;
    const personal = placeholdersOf(t.text).length > 0;
    candidates.push({ id: t.id, text, kind: t.kind, weight: t.kind === 'fakt' ? 3 : personal ? 2 : 1 });
  }
  // Eigene Sprüche passen überall außer beim Check-in und bei Bestleistungen.
  if (opts.situation !== 'checkin' && opts.situation !== 'bestleistung') {
    for (const c of opts.custom ?? []) {
      if (hidden.has(c.id)) continue;
      const text = render(c.text, opts.vars);
      if (text?.trim()) candidates.push({ id: c.id, text: text.trim(), kind: 'eigen', weight: 2 });
    }
  }
  if (!candidates.length) return undefined;
  // Zuletzt gezeigte überspringen – aber immer mindestens einen Kandidaten übrig lassen.
  const history = opts.history ?? [];
  const block = new Set(history.slice(-Math.min(HISTORY_SIZE, candidates.length - 1)));
  const pool = candidates.filter((c) => !block.has(c.id));
  const list = pool.length ? pool : candidates;
  const total = list.reduce((s, c) => s + c.weight, 0);
  let r = (opts.random ?? Math.random)() * total;
  for (const c of list) {
    r -= c.weight;
    if (r < 0) return { id: c.id, text: c.text, kind: c.kind };
  }
  const last = list[list.length - 1];
  return { id: last.id, text: last.text, kind: last.kind };
}

/** Neuen Eintrag an den Verlauf hängen (begrenzte Länge). */
export function pushHistory(history: string[] | undefined, id: string): string[] {
  return [...(history ?? []).filter((x) => x !== id), id].slice(-HISTORY_SIZE);
}
