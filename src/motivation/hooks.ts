import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, profileData } from '../db/db';
import { useApp } from '../hooks/useApp';
import { listCheckins } from '../checkin/repo';
import type { Checkin, Photo } from '../checkin/model';
import { findExercise, type Exercise } from '../training/exercises';
import { listCustomExercises } from '../training/repo';
import type { Workout } from '../training/model';
import { computeFacts, type Facts } from './facts';
import { levelFor, xpEvents, type LevelState, type XpEvent } from './level';
import { varsFromFacts, type QuoteVars } from './quotes';

/*
 * Alles für Motivation an einer Stelle: Fakten, Platzhalter für Sprüche, XP und Level.
 * Wird live aus der Datenbank berechnet.
 */

export interface MotivationState {
  facts: Facts;
  vars: QuoteVars;
  events: XpEvent[];
  level: LevelState;
  workouts: Workout[];
  checkins: Checkin[];
  photos: Photo[];
  exerciseOf: (id: string) => Exercise;
}

export function useMotivation(): MotivationState | undefined {
  const { profileId, profile } = useApp();
  const raw = useLiveQuery(async () => {
    const [workouts, checkins, photos, custom] = await Promise.all([
      db.workouts.where('[profileId+startedAt]').between([profileId, 0], [profileId, Number.MAX_SAFE_INTEGER]).toArray(),
      listCheckins(db, profileId, true),
      db.photos.where('[profileId+view+date]').between([profileId, '', ''], [profileId, '￿', '￿']).toArray(),
      listCustomExercises(db, profileId),
    ]);
    return { workouts: workouts.filter((w) => w.status === 'fertig'), checkins, photos, custom };
  }, [profileId]);

  return useMemo(() => {
    if (!raw) return undefined;
    const data = profileData(profile);
    const now = Date.now();
    const exerciseOf = (id: string) => findExercise(id, raw.custom);
    const facts = computeFacts({ workouts: raw.workouts, checkins: raw.checkins, profile: data, exerciseOf, now });
    const events = xpEvents({
      workouts: raw.workouts,
      checkins: raw.checkins,
      photos: raw.photos,
      sessionsPerWeek: data.sessionsPerWeek,
      fixedPerWeek: data.fixedSessions.length,
      exerciseOf,
      now,
    });
    const xp = events.reduce((s, e) => s + e.xp, 0);
    const photos = [...raw.photos].sort((a, b) => a.date.localeCompare(b.date) || a.takenAt - b.takenAt);
    return { facts, vars: varsFromFacts(facts, now), events, level: levelFor(xp), workouts: raw.workouts, checkins: raw.checkins, photos, exerciseOf };
  }, [raw, profile]);
}
