import { Upcoming } from '../components/Upcoming';

export function TrainingScreen() {
  return (
    <main className="screen">
      <h1 className="screen-title">Training</h1>
      <p className="screen-intro">Hier schreibst du dein Training live mit und siehst deinen Wochenplan.</p>
      <section className="section" aria-label="Was hier hinkommt">
        <Upcoming
          items={[
            { phase: 3, text: 'Gym: Sätze abhaken, Werte vom letzten Mal, Pausentimer, Bestleistungen' },
            { phase: 3, text: 'Laufen mit Stoppuhr, Intervall-Timer, Padel und Fußball' },
            { phase: 3, text: 'Verlauf aller Einheiten, nachträglich änderbar' },
            { phase: 4, text: 'Dein Wochenplan mit „Warum?“-Erklärungen' },
          ]}
        />
      </section>
    </main>
  );
}
