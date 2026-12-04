import { BackupReminder } from '../components/BackupReminder';
import { InstallHint } from '../components/InstallHint';
import { useApp } from '../hooks/useApp';
import { DAY_MS, formatDate, formatWeekday, toDayKey } from '../lib/dates';
import { useMotivation } from '../motivation/hooks';
import { ActiveWorkoutBanner } from '../training/ui';
import { NextSession } from './plan/NextSession';
import { CheckinStatusCard } from './CheckinScreen';
import { Comeback, LevelCard, LevelUp, Quote, WowCard } from './motivation/Motivation';

/*
 * Heute: auf einen Blick, was ansteht – Spruch, Staunen-Moment, nächste Einheit, Level, Check-in.
 * Nach einer Woche ohne Eintrag erscheint zuerst der ehrliche Weckruf.
 */

/** Ab so vielen Tagen ohne Eintrag kommt der Weckruf. */
export const COMEBACK_DAYS = 7;

export function HeuteScreen() {
  const now = Date.now();
  const { settings, profile } = useApp();
  const m = useMotivation();
  // Tage ohne Eintrag (Training oder Check-in). Noch nie etwas eingetragen: seit der Einrichtung.
  const pauseDays = m?.facts.daysSinceActivity ?? (profile.onboardedAt ? Math.floor((now - profile.onboardedAt) / DAY_MS) : undefined);
  const comeback = m && pauseDays !== undefined && pauseDays >= COMEBACK_DAYS && settings.comebackDismissedDay !== toDayKey(now);

  return (
    <main className="screen">
      <h1 className="visually-hidden">Heute</h1>
      <p className="today-date">
        {formatWeekday(now)}, {formatDate(now)}
      </p>

      <ActiveWorkoutBanner />
      <InstallHint />
      <BackupReminder />

      {m && comeback && <Comeback m={m} days={pauseDays!} />}
      {m && !comeback && <LevelUp m={m} />}

      <Quote situation="oeffnen" className="hero-line hero-quote" />
      {m && <WowCard m={m} />}

      <NextSession />

      {m && <LevelCard m={m} />}

      <section className="section" aria-labelledby="checkin-title">
        <h2 id="checkin-title" className="section-title">
          Check-in
        </h2>
        <CheckinStatusCard compact />
      </section>
    </main>
  );
}
