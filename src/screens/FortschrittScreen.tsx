import { Upcoming } from '../components/Upcoming';

export function FortschrittScreen() {
  return (
    <main className="screen">
      <h1 className="screen-title">Fortschritt</h1>
      <p className="screen-intro">Hier siehst du schwarz auf weiß, was sich verändert.</p>
      <section className="section" aria-label="Was hier hinkommt">
        <Upcoming
          items={[
            { phase: 5, text: 'Fotovergleich: Start gegen heute, nebeneinander oder mit Schieberegler' },
            { phase: 7, text: 'Kurven für Gewicht, Maße, Gefühl, Energie und Schlaf' },
            { phase: 7, text: 'Kraft pro Übung, Laufzeiten, Einheiten pro Woche' },
            { phase: 7, text: 'Erkenntnisse in einfachen Sätzen, nur wenn die Daten es hergeben' },
          ]}
        />
      </section>
    </main>
  );
}
