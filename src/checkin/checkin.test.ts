import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../db/db';
import { ensureProfile } from '../db/init';
import { createBackup, readBackup, restoreBackup } from '../db/backup';
import { checkinStatus, describeSchedule, lastScheduledDay, nextScheduledDay, scheduleOf } from './schedule';
import {
  addQuickWeight,
  changeSinceStart,
  deleteCheckin,
  lastCheckinDay,
  latestPhoto,
  listCheckins,
  photosOfCheckin,
  photosOfView,
  saveCheckin,
  valueBefore,
  valueSeries,
  type NewPhoto,
} from './repo';
import { toDayKey } from '../lib/dates';

/** Donnerstag, 03.12.2026, 10:00 Uhr */
const THU = new Date(2026, 11, 3, 10, 0).getTime();
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10, 0).getTime();

function photo(view: NewPhoto['view'], text = 'jpeg'): NewPhoto {
  return {
    view,
    image: new Blob([text], { type: 'image/jpeg' }),
    thumb: new Blob([`${text}-klein`], { type: 'image/jpeg' }),
    width: 1200,
    height: 1600,
    takenAt: THU,
  };
}

async function setup() {
  const database = new FitnessDB(`checkin-${Math.random()}`);
  const profileId = await ensureProfile(database, 1000);
  return { database, profileId };
}

describe('Check-in-Rhythmus', () => {
  it('Standard: wöchentlich am Montag', () => {
    expect(scheduleOf({})).toEqual({ rhythm: 'woche', weekday: 0, monthDay: 1 });
    expect(describeSchedule(scheduleOf({}))).toBe('Jeden Montag');
    expect(describeSchedule(scheduleOf({ checkinRhythm: 'monat', checkinMonthDay: 15 }))).toBe('Jeden Monat am 15.');
  });

  it('findet den letzten und nächsten Termin', () => {
    const weekly = scheduleOf({ checkinWeekday: 0 });
    expect(toDayKey(lastScheduledDay(weekly, THU))).toBe('2026-11-30');
    expect(toDayKey(nextScheduledDay(weekly, THU))).toBe('2026-12-07');
    const sameDay = scheduleOf({ checkinWeekday: 3 });
    expect(toDayKey(lastScheduledDay(sameDay, THU))).toBe('2026-12-03');
    const monthly = scheduleOf({ checkinRhythm: 'monat', checkinMonthDay: 15 });
    expect(toDayKey(lastScheduledDay(monthly, THU))).toBe('2026-11-15');
    expect(toDayKey(nextScheduledDay(monthly, THU))).toBe('2026-12-15');
    expect(toDayKey(lastScheduledDay(scheduleOf({ checkinRhythm: 'monat', checkinMonthDay: 20 }), day(2027, 1, 5)))).toBe('2026-12-20');
  });

  it('noch nie eingecheckt: Start-Check-in ist sofort fällig', () => {
    expect(checkinStatus(scheduleOf({}), undefined, THU)).toMatchObject({ due: true, first: true });
  });

  it('wöchentlich: erledigt ab 2 Tage vor dem Termin, sonst fällig', () => {
    const s = scheduleOf({ checkinWeekday: 0 });
    expect(checkinStatus(s, '2026-11-30', THU)).toMatchObject({ due: false, nextDay: '2026-12-07' });
    expect(checkinStatus(s, '2026-11-28', THU).due).toBe(false); // Samstag statt Montag
    expect(checkinStatus(s, '2026-11-27', THU)).toMatchObject({ due: true, dueDay: '2026-11-30', overdueDays: 3 });
  });

  it('monatlich: erledigt ab 5 Tage vorher', () => {
    const s = scheduleOf({ checkinRhythm: 'monat', checkinMonthDay: 1 });
    expect(checkinStatus(s, '2026-11-27', THU).due).toBe(false);
    expect(checkinStatus(s, '2026-11-20', THU)).toMatchObject({ due: true, dueDay: '2026-12-01' });
  });
});

describe('Check-ins speichern', () => {
  it('speichert Werte und Fotos, listet neueste zuerst, schnelle Gewichte zählen nicht als Check-in', async () => {
    const { database, profileId } = await setup();
    const a = await saveCheckin(database, { profileId, date: '2026-11-23', weightKg: 84.2, waistCm: 92, mood: 6 }, [photo('vorne'), photo('seite')], [], THU);
    await addQuickWeight(database, profileId, '2026-11-26', 83.9, THU);
    const b = await saveCheckin(database, { profileId, date: '2026-11-30', weightKg: 83.5, waistCm: 91, note: '' }, [photo('vorne', 'neu')], [], THU);

    expect((await listCheckins(database, profileId)).map((c) => c.id)).toEqual([b.id, a.id]);
    expect(await listCheckins(database, profileId, true)).toHaveLength(3);
    expect(await lastCheckinDay(database, profileId)).toBe('2026-11-30');
    expect(b).not.toHaveProperty('note');

    expect(await photosOfCheckin(database, a.id)).toHaveLength(2);
    expect((await photosOfView(database, profileId, 'vorne')).map((p) => p.date)).toEqual(['2026-11-23', '2026-11-30']);
    expect((await latestPhoto(database, profileId, 'vorne'))?.checkinId).toBe(b.id);
    expect((await latestPhoto(database, profileId, 'vorne', b.id))?.checkinId).toBe(a.id);
  });

  it('Bearbeiten: Foto ersetzen, Foto entfernen, Datum ändern', async () => {
    const { database, profileId } = await setup();
    const c = await saveCheckin(database, { profileId, date: '2026-11-30', weightKg: 80 }, [photo('vorne'), photo('ruecken')], [], THU);
    const edited = await saveCheckin(database, { ...c, date: '2026-12-01' }, [photo('vorne', 'ersatz')], ['ruecken'], THU + 1000);
    expect(edited.createdAt).toBe(c.createdAt);
    const photos = await photosOfCheckin(database, c.id);
    expect(photos.map((p) => p.view)).toEqual(['vorne']);
    expect(photos[0].date).toBe('2026-12-01');
    expect(await photos[0].image.text()).toBe('ersatz');
  });

  it('Löschen entfernt auch die Fotos', async () => {
    const { database, profileId } = await setup();
    const c = await saveCheckin(database, { profileId, date: '2026-11-30' }, [photo('vorne')], [], THU);
    await deleteCheckin(database, c.id);
    expect(await database.checkins.count()).toBe(0);
    expect(await database.photos.count()).toBe(0);
  });

  it('Verlauf eines Werts mit Startwert und Veränderung seit dem Start', async () => {
    const { database, profileId } = await setup();
    await saveCheckin(database, { profileId, date: '2026-11-30', waistCm: 92.5 }, [], [], THU);
    await saveCheckin(database, { profileId, date: '2026-12-07', waistCm: 91 }, [], [], THU);
    const list = await listCheckins(database, profileId, true);
    const series = valueSeries('waistCm', list, { date: '2026-11-01', waistCm: 95 });
    expect(series.map((v) => v.value)).toEqual([95, 92.5, 91]);
    expect(changeSinceStart(series)).toEqual({ delta: -4, since: '2026-11-01' });
    expect(valueBefore(series, '2026-12-07')?.value).toBe(92.5);
    expect(changeSinceStart(valueSeries('armCm', list))).toBeUndefined();
  });

  it('Backup-Rundreise mit Check-ins und Fotos', async () => {
    const { database, profileId } = await setup();
    const c = await saveCheckin(database, { profileId, date: '2026-11-30', weightKg: 80, sleep: 7 }, [photo('vorne', 'foto-bytes')], [], THU);
    const { bytes, manifest } = await createBackup(database, '0.5.0', 5000);
    expect(manifest.counts).toMatchObject({ checkins: 1, photos: 1 });
    const target = new FitnessDB(`checkin-ziel-${Math.random()}`);
    await ensureProfile(target, 2000);
    await restoreBackup(target, readBackup(bytes, target));
    expect(await target.checkins.get(c.id)).toEqual(c);
    const [p] = await photosOfCheckin(target, c.id);
    expect(p.view).toBe('vorne');
    expect(await p.image.text()).toBe('foto-bytes');
    expect(await p.thumb.text()).toBe('foto-bytes-klein');
    await Dexie.delete(target.name);
  });
});
