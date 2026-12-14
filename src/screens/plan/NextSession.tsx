import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { formatWeekday } from '../../lib/dates';
import { usePlan, useStartSession } from '../../plan/hooks';
import { PROGRAM_NAME } from '../../plan/program';
import { nextPlannedSession } from '../../plan/repo';
import { sessionSummary } from '../../plan/ui';
import { getActiveWorkout } from '../../training/repo';

/*
 * Heute: "Nächste Einheit" aus dem Plan mit großem Start-Knopf.
 */

function whenLabel(inDays: number): string {
  if (inDays === 0) return 'Heute';
  if (inDays === 1) return 'Morgen';
  return formatWeekday(Date.now() + inDays * 24 * 60 * 60 * 1000);
}

export function NextSession() {
  const { profileId, plan, week } = usePlan();
  const start = useStartSession();
  const active = useLiveQuery(() => getActiveWorkout(db, profileId), [profileId]);
  const [busy, setBusy] = useState(false);

  if (plan === undefined) return null;

  if (plan === null) {
    return (
      <section className="next-session" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title">
          Nächste Einheit
        </h2>
        <div className="card">
          <p className="section-text">Dein Plan „{PROGRAM_NAME}“ ist noch nicht gestartet. Du startest ihn im Training-Tab.</p>
          <div className="btn-row">
            <Link to="/training" className="btn btn-primary btn-block">
              Zum Training
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const next = week ? nextPlannedSession(plan, week, Date.now()) : undefined;
  if (!next) return null;
  const { session, inDays } = next;

  return (
    <section className="next-session" aria-labelledby="next-title">
      <h2 id="next-title" className="section-title">
        Nächste Einheit
      </h2>
      <div className="card next-card">
      <p className="next-when">{whenLabel(inDays)}</p>
      <p className="next-label">{session.label}</p>
      <p className="section-text num">{sessionSummary(session)}</p>
      <div className="btn-row">
        {!active && (
          <button
            type="button"
            className="btn btn-primary btn-block btn-big"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void start(plan, session).finally(() => setBusy(false));
            }}
          >
            {inDays === 0 ? 'Starten' : 'Trotzdem heute starten'}
          </button>
        )}
        <Link to={`/training/plan/${session.id}`} className="btn btn-secondary btn-block">
          Ansehen
        </Link>
      </div>
      </div>
    </section>
  );
}
