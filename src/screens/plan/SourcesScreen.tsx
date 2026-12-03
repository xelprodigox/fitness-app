import { Link, useNavigate } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { SOURCE_STATUS_LABEL, SOURCES, type Source } from '../../plan/sources';
import { Disclaimer } from '../../plan/ui';

/*
 * Alle Quellen des Plans (wie QUELLEN.md). Links öffnen sich nur, wenn du sie antippst –
 * die App selbst lädt nichts aus dem Internet.
 */

export function SourcesScreen() {
  const navigate = useNavigate();
  const list = (Object.values(SOURCES) as Source[]).sort((a, b) => b.year - a.year || a.short.localeCompare(b.short, 'de'));
  return (
    <main className="screen">
      <button type="button" className="back-link" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/training/plan'))}>
        <ChevronLeft size={22} aria-hidden="true" /> Zurück
      </button>
      <h1 className="screen-title">Quellen</h1>
      <p className="screen-intro">Worauf die Regeln deines Plans beruhen. Neueste zuerst.</p>
      <p className="section-text">
        „geprüft“ heißt: Titel, Zeitschrift und Kernaussage wurden über die Zusammenfassung geprüft. „teilweise geprüft“: einzelne
        Details nur aus Pressemitteilungen oder Zusammenfassungen anderer. Regeln ohne Studie stehen in der App als „Faustregel der App“.
      </p>
      <ul className="sources">
        {list.map((s) => (
          <li key={s.short} className="source">
            <p className="source-head">
              <span className="source-short">{s.short}</span>
              <span className={`source-status is-${s.status}`}>{SOURCE_STATUS_LABEL[s.status]}</span>
            </p>
            <p className="source-title">{s.title}</p>
            <p className="source-meta">
              {s.authors} ({s.year}). {s.journal}.
            </p>
            {s.note && <p className="source-note">{s.note}</p>}
            {s.link && (
              <a className="source-link" href={s.link} target="_blank" rel="noopener noreferrer">
                {s.link.replace(/^https:\/\//, '')}
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className="section-text">
        Die ausführliche Liste mit allen Regeln steht auch in der Datei QUELLEN.md im Projekt.{' '}
        <Link to="/training/plan">Zum Plan</Link>
      </p>
      <Disclaimer />
    </main>
  );
}
