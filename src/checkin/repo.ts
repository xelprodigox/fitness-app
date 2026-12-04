import type { FitnessDB } from '../db/db';
import type { ProfileData } from '../profile/model';
import { newId } from '../training/model';
import { MEASURE_KEYS, type Checkin, type MeasureKey, type Photo, type PhotoView } from './model';

/*
 * Check-ins und Fotos lesen und speichern.
 */

/** Ein Foto, das noch nicht gespeichert ist (frisch aufgenommen oder aus der Galerie). */
export interface NewPhoto {
  view: PhotoView;
  image: Blob;
  thumb: Blob;
  width: number;
  height: number;
  takenAt: number;
}

const byDateDesc = (a: Checkin, b: Checkin) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

/** Alle Check-ins, neueste zuerst. Schnelle Gewichts-Einträge nur auf Wunsch. */
export async function listCheckins(database: FitnessDB, profileId: string, includeQuick = false): Promise<Checkin[]> {
  const all = await database.checkins.where('[profileId+date]').between([profileId, ''], [profileId, '￿']).toArray();
  return all.filter((c) => includeQuick || !c.quick).sort(byDateDesc);
}

/** Tag des letzten richtigen Check-ins (für "fällig?"). */
export async function lastCheckinDay(database: FitnessDB, profileId: string): Promise<string | undefined> {
  return (await listCheckins(database, profileId))[0]?.date;
}

/** Fotos einer Ansicht, älteste zuerst. */
export async function photosOfView(database: FitnessDB, profileId: string, view: PhotoView): Promise<Photo[]> {
  const list = await database.photos.where('[profileId+view+date]').between([profileId, view, ''], [profileId, view, '￿']).toArray();
  return list.sort((a, b) => a.date.localeCompare(b.date) || a.takenAt - b.takenAt);
}

/** Fotos eines Check-ins. */
export function photosOfCheckin(database: FitnessDB, checkinId: string): Promise<Photo[]> {
  return database.photos.where('checkinId').equals(checkinId).toArray();
}

/** Letztes Foto einer Ansicht (für die Posen-Hilfe), optional ohne die Fotos eines bestimmten Check-ins. */
export async function latestPhoto(database: FitnessDB, profileId: string, view: PhotoView, exceptCheckinId?: string): Promise<Photo | undefined> {
  const list = (await photosOfView(database, profileId, view)).filter((p) => !exceptCheckinId || p.checkinId !== exceptCheckinId);
  return list[list.length - 1];
}

/**
 * Check-in speichern (neu oder geändert) samt neuer Fotos.
 * `replaceViews`: Ansichten, deren bisheriges Foto ersetzt oder entfernt wird.
 */
export async function saveCheckin(
  database: FitnessDB,
  checkin: Omit<Checkin, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<Checkin, 'id' | 'createdAt'>>,
  newPhotos: NewPhoto[] = [],
  replaceViews: PhotoView[] = [],
  now = Date.now(),
): Promise<Checkin> {
  const saved: Checkin = { ...checkin, id: checkin.id ?? newId(), createdAt: checkin.createdAt ?? now, updatedAt: now };
  // Leere Felder nicht mitspeichern.
  for (const key of Object.keys(saved) as (keyof Checkin)[]) {
    if (saved[key] === undefined || saved[key] === '') delete saved[key];
  }
  await database.transaction('rw', database.checkins, database.photos, async () => {
    await database.checkins.put(saved);
    const existing = await database.photos.where('checkinId').equals(saved.id).toArray();
    const drop = new Set<PhotoView>([...replaceViews, ...newPhotos.map((p) => p.view)]);
    const toDelete = existing.filter((p) => drop.has(p.view)).map((p) => p.id);
    if (toDelete.length) await database.photos.bulkDelete(toDelete);
    // Datum der verbliebenen Fotos mitziehen, falls das Datum geändert wurde.
    for (const p of existing.filter((x) => !drop.has(x.view) && x.date !== saved.date)) {
      await database.photos.update(p.id, { date: saved.date });
    }
    if (newPhotos.length) {
      await database.photos.bulkAdd(
        newPhotos.map((p) => ({ id: newId(), profileId: saved.profileId, checkinId: saved.id, date: saved.date, ...p })),
      );
    }
  });
  return saved;
}

/** Check-in samt Fotos löschen. */
export async function deleteCheckin(database: FitnessDB, id: string): Promise<void> {
  await database.transaction('rw', database.checkins, database.photos, async () => {
    await database.photos.where('checkinId').equals(id).delete();
    await database.checkins.delete(id);
  });
}

/** Schnell nur das Gewicht eintragen (zählt nicht als Check-in). */
export function addQuickWeight(database: FitnessDB, profileId: string, date: string, weightKg: number, now = Date.now()): Promise<Checkin> {
  return saveCheckin(database, { profileId, date, weightKg, quick: true }, [], [], now);
}

/* ---------- Vergleichswerte ---------- */

export type ValueKey = MeasureKey | 'weightKg';
export const VALUE_KEYS: ValueKey[] = ['weightKg', ...MEASURE_KEYS];

export interface DatedValue {
  date: string;
  value: number;
}

/**
 * Verlauf eines Werts: Startwert aus dem Profil (falls mit Datum) und alle Check-ins, älteste zuerst.
 * Gibt es am selben Tag mehrere Einträge, zählt der zuletzt gespeicherte.
 */
export function valueSeries(key: ValueKey, checkins: Checkin[], start?: ProfileData['start']): DatedValue[] {
  const byDay = new Map<string, { value: number; at: number }>();
  const startValue = start?.[key];
  if (start?.date && typeof startValue === 'number') byDay.set(start.date, { value: startValue, at: -1 });
  for (const c of checkins) {
    const v = c[key];
    if (typeof v !== 'number') continue;
    const prev = byDay.get(c.date);
    if (!prev || c.updatedAt >= prev.at) byDay.set(c.date, { value: v, at: c.updatedAt });
  }
  return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, value: v.value }));
}

export interface Change {
  /** Unterschied zum Vergleichswert (positiv = mehr). */
  delta: number;
  since: string;
}

/** Veränderung seit dem ersten Wert (Start). Undefined, wenn es nur einen Wert gibt. */
export function changeSinceStart(series: DatedValue[]): Change | undefined {
  if (series.length < 2) return undefined;
  const first = series[0];
  const last = series[series.length - 1];
  return { delta: round1(last.value - first.value), since: first.date };
}

/** Wert direkt vor einem Tag (für "letztes Mal"). */
export function valueBefore(series: DatedValue[], date: string): DatedValue | undefined {
  let found: DatedValue | undefined;
  for (const v of series) if (v.date < date) found = v;
  return found;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
