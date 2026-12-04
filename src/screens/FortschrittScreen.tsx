import { Link } from 'react-router';
import { Upcoming } from '../components/Upcoming';

export function FortschrittScreen() {
  return (
    <main className="screen">
      <h1 className="screen-title">Fortschritt</h1>
      <p className="screen-intro">Hier siehst du schwarz auf weiß, was sich verändert.</p>
      <section className="section section--tight" aria-labelledby="photos-title">
        <h2 id="photos-title" className="section-title">
          Fotos
        </h2>
        <p className="section-text">Start gegen heute – nebeneinander oder mit Schieberegler.</p>
        <div className="btn-row">
          <Link to="/fortschritt/fotos" className="btn btn-secondary btn-block">
            Fotos vergleichen
          </Link>
        </div>
      </section>
      <section className="section" aria-label="Was hier hinkommt">
        <Upcoming
          items={[
            { phase: 7, text: 'Kurven für Gewicht, Maße, Gefühl, Energie und Schlaf' },
            { phase: 7, text: 'Kraft pro Übung, Laufzeiten, Einheiten pro Woche' },
            { phase: 7, text: 'Erkenntnisse in einfachen Sätzen, nur wenn die Daten es hergeben' },
          ]}
        />
      </section>
    </main>
  );
}
