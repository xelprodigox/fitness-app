import { Link } from 'react-router';
import { BackupReminder } from '../components/BackupReminder';
import { InstallHint } from '../components/InstallHint';
import { formatDate, formatWeekday } from '../lib/dates';
import { ActiveWorkoutBanner } from '../training/ui';

export function HeuteScreen() {
  const now = Date.now();

  return (
    <main className="screen">
      <h1 className="visually-hidden">Heute</h1>
      <p className="today-date">
        {formatWeekday(now)}, {formatDate(now)}
      </p>

      <ActiveWorkoutBanner />
      <InstallHint />
      <BackupReminder />

      {/* Platzhalter: In Phase 6 stehen hier Sätze aus deinen echten Daten. */}
      <p className="hero-line">Die anderen sitzen gerade auf der Couch. In 3 Monaten sieht man den Unterschied.</p>
      <p className="hero-note">Beispiel für den Ton. Sätze mit deinen eigenen Zahlen kommen in Phase 6.</p>

      <section className="next-session" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title">
          Nächste Einheit
        </h2>
        <p className="section-text">
          Sobald dein Plan steht, siehst du hier deine nächste Einheit, mit einem großen Knopf zum Starten.
        </p>
        <p className="soon">Kommt in Phase 4</p>
        <div className="btn-row">
          <Link to="/training" className="btn btn-secondary">
            Training starten oder eintragen
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="level-title">
        <h2 id="level-title" className="section-title">
          Level
        </h2>
        <div className="level-track" role="presentation">
          <div className="level-fill" style={{ width: '0%' }} />
        </div>
        <p className="soon">Kommt in Phase 6</p>
      </section>

      <section className="section" aria-labelledby="checkin-title">
        <h2 id="checkin-title" className="section-title">
          Check-in
        </h2>
        <p className="section-text">Fällige Check-ins erscheinen hier, sobald du deinen Rhythmus eingestellt hast.</p>
        <p className="soon">Kommt in Phase 5</p>
      </section>
    </main>
  );
}
