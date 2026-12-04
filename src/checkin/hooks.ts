import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { lastCheckinDay } from './repo';
import { checkinStatus, scheduleOf, type CheckinStatus } from './schedule';

/** Ist gerade ein Check-in fällig? (undefined, solange die Daten laden) */
export function useCheckinStatus(): CheckinStatus | undefined {
  const { profileId, settings } = useApp();
  const last = useLiveQuery(async () => (await lastCheckinDay(db, profileId)) ?? null, [profileId]);
  if (last === undefined) return undefined;
  return checkinStatus(scheduleOf(settings), last ?? undefined, Date.now());
}
