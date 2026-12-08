import { Link } from 'react-router';
import { Check, ChevronLeft } from 'lucide-react';
import { useMotivation } from '../../motivation/hooks';
import { Ring } from './Cockpit';
import { CHECKIN_MIN_GAP_DAYS, EXTRA_WORKOUTS_PER_WEEK, LEVELS, MAX_WORKOUTS_PER_DAY, XP, xpThisWeek } from '../../motivation/level';

/*
 * Level im Detail: wo du stehst, wie es XP gibt (offen und fair), alle Level.
 */

export function LevelScreen() {
  const m = useMotivation();
  if (!m) return null;
  const { current, next, progress, toNext, xp } = m.level;
  const week = xpThisWeek(m.events);

  return (
    <main className="screen">
      <Link to="/heute" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Heute
      </Link>
      <div className="level-hero">
        <div
          className="level-hero-ring"
          role="progressbar"
          aria-label={next ? `Fortschritt bis ${next.name}` : 'Fortschritt'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={next ? Math.round(progress * 100) : 100}
        >
          <Ring value={next ? progress : 1} color="var(--accent)" size={176} stroke={12} className="ring--big">
            <span className="ring-value num">{xp}</span>
            <span className="ring-unit">XP</span>
          </Ring>
        </div>
        <p className="level-kicker">Level {current.level}</p>
        <h1 className="screen-title level-screen-name">{current.name}</h1>
        <p className="level-meta num">{next ? `noch ${toNext} XP bis ${next.name}` : 'Höchstes Level erreicht'}</p>
      </div>
      <p className="screen-intro level-story">{current.story}</p>
      <dl className="stats">
        <div>
          <dt>Diese Woche</dt>
          <dd className="num">{week} XP</dd>
        </div>
        <div>
          <dt>Einheiten</dt>
          <dd className="num">{m.facts.sessions}</dd>
        </div>
      </dl>

      <section className="section" aria-labelledby="xp-rules">
        <h2 id="xp-rules" className="section-title">
          So sammelst du XP
        </h2>
        <ul className="xp-rules">
          <li>
            <span>Einheit abgeschlossen</span>
            <strong className="num">+{XP.workout}</strong>
          </li>
          <li>
            <span>Wochenziel geschafft (so viele Gym-, Lauf- oder Intervall-Einheiten wie im Profil)</span>
            <strong className="num">+{XP.weekGoal}</strong>
          </li>
          <li>
            <span>Check-in</span>
            <strong className="num">+{XP.checkin}</strong>
          </li>
          <li>
            <span>Check-in mit Fotos</span>
            <strong className="num">+{XP.photos}</strong>
          </li>
          <li>
            <span>Einheit mit Bestleistung</span>
            <strong className="num">+{XP.record}</strong>
          </li>
        </ul>
        <p className="section-text">
          <strong>Fair:</strong> XP gibt es für Regelmäßigkeit, nicht fürs Überlasten. Es zählen höchstens {MAX_WORKOUTS_PER_DAY} Einheiten
          pro Tag und pro Woche höchstens dein Wochenziel plus feste Termine plus {EXTRA_WORKOUTS_PER_WEEK}. Eine Einheit zählt ab 10
          Minuten (Gym: ab einem abgehakten Satz). Check-ins zählen höchstens alle {CHECKIN_MIN_GAP_DAYS} Tage, Bestleistungen einmal pro
          Einheit. Die Punkte rechnet die App aus deinen Einträgen – löschst du eine Einheit, fallen ihre Punkte weg.
          Das sind Faustregeln der App, keine Studie.
        </p>
      </section>

      <section className="section" aria-labelledby="all-levels">
        <h2 id="all-levels" className="section-title">
          Alle Level
        </h2>
        <ol className="level-list">
          {LEVELS.map((l) => {
            const reached = xp >= l.xp;
            return (
              <li key={l.level} className={`${reached ? 'is-reached' : ''}${l.level === current.level ? ' is-current' : ''}`}>
                <span className="level-list-no num">{l.level}</span>
                <span className="level-list-main">
                  <span className="level-list-name">{l.name}</span>
                  <span className="level-list-story">{l.story}</span>
                </span>
                <span className="level-list-xp num">{reached ? <Check size={20} aria-label="erreicht" /> : `${l.xp} XP`}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}
