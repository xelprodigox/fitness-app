import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, profileData } from '../db/db';
import { useApp } from '../hooks/useApp';
import { DAY_MS, startOfWeek } from '../lib/dates';
import { unlockAudio } from '../lib/sound';
import { listCustomExercises } from '../training/repo';
import type { Plan, PlannedSession } from './model';
import { getActivePlan, startPlannedSession, weekOverview, workoutsBetween, type DayOverview } from './repo';

/*
 * Gemeinsame Daten für die Plan-Bildschirme: aktiver Plan, diese Woche, eigene Übungen.
 * `plan` ist undefined, solange geladen wird, und null, wenn es noch keinen Plan gibt.
 */
export function usePlan() {
  const { profileId, profile } = useApp();
  const data = profileData(profile);
  const plan = useLiveQuery(async () => (await getActivePlan(db, profileId)) ?? null, [profileId]);
  const weekStart = startOfWeek(Date.now()).getTime();
  const workouts = useLiveQuery(() => workoutsBetween(db, profileId, weekStart, weekStart + 7 * DAY_MS), [profileId, weekStart]);
  const custom = useLiveQuery(() => listCustomExercises(db, profileId), [profileId]) ?? [];
  const week: DayOverview[] | undefined =
    plan !== undefined && workouts ? weekOverview(plan ?? undefined, data.fixedSessions, workouts, weekStart) : undefined;
  return { profileId, data, plan, week, weekStart, custom };
}

/** Einheit aus dem Plan starten und zum Live-Bildschirm wechseln. */
export function useStartSession() {
  const { profileId } = useApp();
  const navigate = useNavigate();
  return useCallback(
    async (plan: Plan, session: PlannedSession) => {
      unlockAudio();
      const custom = await listCustomExercises(db, profileId);
      const w = await startPlannedSession(db, profileId, plan, session, custom);
      navigate(`/training/live/${w.id}`);
    },
    [profileId, navigate],
  );
}
