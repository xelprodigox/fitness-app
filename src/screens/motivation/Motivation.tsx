import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { db, profileData } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { useObjectUrl } from '../../checkin/image';
import { describeCountdown, formatDayKey, daysUntil, toDayKey } from '../../lib/dates';
import { usePlan, useStartSession } from '../../plan/hooks';
import { nextPlannedSession } from '../../plan/repo';
import { formatDecimal } from '../../profile/model';
import { formatClock } from '../../lib/time';
import { useMotivation, type MotivationState } from '../../motivation/hooks';
import { LEVELS, summarySince } from '../../motivation/level';
import { pickQuote, pushHistory, type PickedQuote, type QuoteSituation } from '../../motivation/quotes';

/*
 * Motivation auf dem Bildschirm: Spruch, Level, Level-Feier, Staunen-Moment, Weckruf nach Pausen.
 */

/** Ein Spruch passend zur Situation. Wird einmal pro Anzeige ausgewählt und im Verlauf vermerkt. */
export function Quote({ situation, className }: { situation: QuoteSituation; className?: string }) {
  const m = useMotivation();
  const { profileId, settings } = useApp();
  const [picked, setPicked] = useState<PickedQuote | null>(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current || !m) return;
    done.current = true;
    const p = pickQuote({ situation, vars: m.vars, history: settings.quoteHistory, hidden: settings.hiddenQuotes, custom: settings.customQuotes });
    if (!p) return;
    setPicked(p);
    void db.settings.update(profileId, { quoteHistory: pushHistory(settings.quoteHistory, p.id) });
  }, [m, situation, profileId, settings.quoteHistory, settings.hiddenQuotes, settings.customQuotes]);

  if (!picked) return null;
  return (
    <p className={className} data-quote={picked.id}>
      {picked.text}
    </p>
  );
}

/** Level mit Fortschrittsbalken (Heute). */
export function LevelCard({ m }: { m: MotivationState }) {
  const { current, next, progress, toNext, xp } = m.level;
  return (
    <section className="section" aria-labelledby="level-title">
      <Link to="/level" className="level-card">
        <span className="level-head">
          <span>
            <span className="level-kicker">Level {current.level}</span>
            <span id="level-title" className="level-name">
              {current.name}
            </span>
          </span>
          <ChevronRight size={22} className="row-chevron" aria-hidden="true" />
        </span>
        <span
          className="level-track"
          role="progressbar"
          aria-label={next ? `Fortschritt bis ${next.name}` : 'Höchstes Level'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span className="level-fill" style={{ width: `${Math.max(3, Math.round(progress * 100))}%` }} />
        </span>
        <span className="level-meta num">
          <span>{xp} XP</span>
          <span>{next ? `noch ${toNext} XP bis ${next.name}` : 'Höchstes Level erreicht'}</span>
        </span>
      </Link>
    </section>
  );
}

/** Feier beim Level-Aufstieg: Animation und was seit dem letzten Level passiert ist. */
export function LevelUp({ m }: { m: MotivationState }) {
  const { profileId, settings } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const level = m.level.current;
  const seen = settings.levelSeen;
  const show = level.level > (seen ?? 1);

  // Ganz neu: Level 1 ohne Feier merken.
  useEffect(() => {
    if (seen === undefined && level.level === 1) void db.settings.update(profileId, { levelSeen: 1, levelSeenAt: Date.now() });
  }, [seen, level.level, profileId]);

  useEffect(() => {
    const d = ref.current;
    if (show && d && !d.open) d.showModal();
  }, [show]);

  if (!show) return null;
  const s = summarySince(m.events, settings.levelSeenAt ?? 0);
  const parts = [
    s.workouts && `${s.workouts} ${s.workouts === 1 ? 'Einheit' : 'Einheiten'}`,
    s.weekGoals && `${s.weekGoals} ${s.weekGoals === 1 ? 'Wochenziel' : 'Wochenziele'}`,
    s.checkins && `${s.checkins} ${s.checkins === 1 ? 'Check-in' : 'Check-ins'}`,
    s.records && `${s.records} ${s.records === 1 ? 'Einheit mit Bestleistung' : 'Einheiten mit Bestleistung'}`,
  ].filter(Boolean) as string[];

  const close = () => {
    ref.current?.close();
    void db.settings.update(profileId, { levelSeen: level.level, levelSeenAt: Date.now() });
  };

  return (
    <dialog ref={ref} className="dialog level-up" aria-labelledby="levelup-title" onCancel={close}>
      <div className="level-burst" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>
      <p className="level-up-kicker">Level {level.level}</p>
      <h2 id="levelup-title" className="level-up-name">
        {level.name}
      </h2>
      <p className="level-up-story">{level.story}</p>
      {parts.length > 0 && (
        <p className="dialog-text">
          {seen && seen > 1 ? `Seit ${LEVELS[seen - 1].name}` : 'Bisher'}: {parts.join(', ')}.
        </p>
      )}
      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-block" onClick={close}>
          Weiter
        </button>
      </div>
    </dialog>
  );
}

/** Staunen-Moment mit Countdown. */
export function WowCard({ m }: { m: MotivationState }) {
  const { profile } = useApp();
  const wow = profileData(profile).wow;
  if (!wow?.title.trim()) {
    return (
      <p className="section-text wow-empty">
        Gibt es ein Ereignis, bei dem dich andere sehen werden? <Link to="/profil/staunen">Staunen-Moment eintragen</Link>
      </p>
    );
  }
  const days = daysUntil(wow.date);
  if (days === null) return null;
  if (days < 0) {
    if (days < -30) return null;
    return (
      <div className="wow-card">
        <p className="wow-kicker">Staunen-Moment</p>
        <p className="wow-title">{wow.title.trim()} ist vorbei.</p>
        <p className="section-text">
          Wie war&apos;s? Such dir das nächste Ziel, bei dem man dich sieht. <Link to="/profil/staunen">Neuen Staunen-Moment eintragen</Link>
        </p>
      </div>
    );
  }
  const f = m.facts.wow;
  return (
    <div className="wow-card">
      <p className="wow-kicker">Staunen-Moment · {formatDayKey(wow.date)}</p>
      <p className="wow-title">
        {wow.title.trim()}: {describeCountdown(days)}
      </p>
      {f && f.sessionsLeft >= 1 && (
        <p className="section-text">
          Etwa {f.sessionsLeft} {f.sessionsLeft === 1 ? 'Einheit liegt' : 'Einheiten liegen'} noch dazwischen.
          {f.people && ` Dann sieht dich ${f.people}.`}
        </p>
      )}
    </div>
  );
}

/**
 * Ehrlicher Weckruf nach einer Woche ohne Eintrag: Startfoto, dein Warum, Staunen-Moment,
 * was du schon geschafft hast – und ein großer Knopf für die nächste Einheit.
 */
export function Comeback({ m, days }: { m: MotivationState; days: number }) {
  const { profileId, profile } = useApp();
  const data = profileData(profile);
  const navigate = useNavigate();
  const start = useStartSession();
  const { plan, week } = usePlan();
  const startPhoto = m.photos.find((p) => p.view === 'vorne') ?? m.photos[0];
  const photoUrl = useObjectUrl(startPhoto?.image);
  const never = m.workouts.length === 0 && m.checkins.length === 0;
  const next = plan && week ? nextPlannedSession(plan, week, Date.now()) : undefined;
  const f = m.facts;

  const achieved: string[] = [];
  if (f.sessions > 0) achieved.push(`${f.sessions} ${f.sessions === 1 ? 'Einheit' : 'Einheiten'} seit ${f.firstDay ? formatDayKey(f.firstDay) : 'dem Start'}`);
  if (f.strength) achieved.push(`${f.strength.name}: +${formatDecimal(f.strength.gainKg)} kg`);
  if (f.waistDelta !== undefined) achieved.push(`Bauchumfang: ${formatDecimal(Math.abs(f.waistDelta))} cm weniger`);
  if (f.weightLoss !== undefined) achieved.push(`Gewicht: ${formatDecimal(f.weightLoss)} kg weniger (Durchschnitt)`);
  if (f.armGain !== undefined) achieved.push(`Oberarm +${formatDecimal(f.armGain)} cm`);
  if (f.run)
    achieved.push(
      `${formatDecimal(f.run.distanceKm)} km: ${f.run.fasterSec >= 60 ? `${formatClock(f.run.fasterSec)} min` : `${f.run.fasterSec} Sekunden`} schneller als vor ${f.run.weeksAgo} Wochen`,
    );
  achieved.push(`Level ${m.level.current.level}: ${m.level.current.name}`);

  const dismiss = () => void db.settings.update(profileId, { comebackDismissedDay: toDayKey(Date.now()) });

  // Solange der Weckruf offen ist, scrollt die Seite darunter nicht mit.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div className="comeback" role="dialog" aria-modal="true" aria-labelledby="comeback-title">
      <div className="comeback-inner">
        <p className="comeback-kicker">{days >= 14 ? `${Math.floor(days / 7)} Wochen` : `${days} Tage`} ohne Eintrag</p>
        <h1 id="comeback-title" className="comeback-title">
          {never ? 'Ehrlich: Seit der Einrichtung ist nichts passiert.' : 'Ehrlich: Du hast eine Pause gemacht.'}
        </h1>
        <Quote situation="comeback" className="comeback-quote" />

        {photoUrl && startPhoto && (
          <figure className="comeback-photo">
            <img src={photoUrl} alt={`Dein Startfoto vom ${formatDayKey(startPhoto.date)}`} />
            <figcaption>Dein Start · {formatDayKey(startPhoto.date)}</figcaption>
          </figure>
        )}

        {data.why.trim() && (
          <div className="comeback-block">
            <p className="comeback-label">Dein Warum</p>
            <p className="comeback-why">„{data.why.trim()}“</p>
          </div>
        )}

        {f.wow && (
          <div className="comeback-block">
            <p className="comeback-label">Dein Staunen-Moment</p>
            <p className="comeback-text">
              {f.wow.title}: {describeCountdown(f.wow.days)}.{f.wow.people && ` Dann sieht dich ${f.wow.people}.`}
            </p>
          </div>
        )}

        {!never && (
          <div className="comeback-block">
            <p className="comeback-label">Das hast du schon geschafft</p>
            <ul className="comeback-list">
              {achieved.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <p className="comeback-text">Das soll nicht umsonst gewesen sein.</p>
          </div>
        )}

        {days > 14 && <p className="section-text">Die App plant die Gewichte nach der Pause etwas leichter ein. Steig ruhig ein.</p>}

        <div className="btn-row">
          {next ? (
            <button
              type="button"
              className="btn btn-primary btn-block btn-big"
              onClick={() => {
                dismiss();
                void start(plan!, next.session);
              }}
            >
              Nächste Einheit starten
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-block btn-big"
              onClick={() => {
                dismiss();
                navigate('/training');
              }}
            >
              Plan für diese Woche zeigen
            </button>
          )}
          {next && (
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={() => {
                dismiss();
                navigate('/training');
              }}
            >
              Plan für diese Woche zeigen
            </button>
          )}
          <button type="button" className="btn btn-quiet btn-block" onClick={dismiss}>
            Später
          </button>
        </div>
      </div>
    </div>
  );
}
