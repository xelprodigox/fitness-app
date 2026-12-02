import { Upcoming } from '../components/Upcoming';

export function CheckinScreen() {
  return (
    <main className="screen">
      <h1 className="screen-title">Check-in</h1>
      <p className="screen-intro">Regelmäßig festhalten, wo du stehst: Gewicht, Maße, Gefühl und Fotos.</p>
      <section className="section" aria-label="Was hier hinkommt">
        <Upcoming
          items={[
            { phase: 5, text: 'Rhythmus wählen: wöchentlich oder monatlich' },
            { phase: 5, text: 'Gewicht, Bauch, Brust, Oberarm, Oberschenkel, Gefühl, Energie, Schlaf, Notiz' },
            { phase: 5, text: 'Fotos vorne, Seite, Rücken mit Posen-Hilfe und Selbstauslöser' },
          ]}
        />
      </section>
    </main>
  );
}
