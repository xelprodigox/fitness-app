import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { db } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { TextField } from '../../components/form';
import { newId } from '../../training/model';
import { QUOTES, VAR_LABELS, type QuoteKind, type QuoteVars } from '../../motivation/quotes';

/*
 * Sprüche verwalten: eigene hinzufügen, einzelne ausblenden.
 */

const GROUPS: { kind: QuoteKind; title: string; text: string }[] = [
  { kind: 'fakt', title: 'Fakten aus deinen Daten', text: 'Erscheinen nur, wenn deine Einträge die Zahlen wirklich hergeben.' },
  { kind: 'staunen', title: '„Die werden staunen“', text: 'Bilder im Kopf, wie andere dich sehen werden.' },
  { kind: 'comeback', title: 'Nach einer Pause', text: 'Direkt, aber ohne dich fertigzumachen.' },
];

/** "{exercise}" -> "[Übung]" */
function readable(text: string): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => `[${VAR_LABELS[key as keyof QuoteVars] ?? key}]`);
}

export function QuotesScreen() {
  const { profileId, settings } = useApp();
  const hidden = new Set(settings.hiddenQuotes ?? []);
  const custom = settings.customQuotes ?? [];
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();

  const toggle = (id: string) => {
    const next = hidden.has(id) ? [...hidden].filter((x) => x !== id) : [...hidden, id];
    void db.settings.update(profileId, { hiddenQuotes: next });
  };

  const add = () => {
    const text = draft.trim();
    if (text.length < 5) {
      setError('Schreib mindestens ein paar Wörter.');
      return;
    }
    void db.settings.update(profileId, { customQuotes: [...custom, { id: `eigen-${newId()}`, text, createdAt: Date.now() }] });
    setDraft('');
    setError(undefined);
  };

  const remove = (id: string) =>
    void db.settings.update(profileId, {
      customQuotes: custom.filter((c) => c.id !== id),
      hiddenQuotes: [...hidden].filter((x) => x !== id),
    });

  return (
    <main className="screen">
      <Link to="/profil" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Profil
      </Link>
      <h1 className="screen-title">Sprüche</h1>
      <p className="screen-intro">
        {QUOTES.length} Sprüche in der App{hidden.size ? `, ${hidden.size} ausgeblendet` : ''}. Füg eigene hinzu oder schalte aus, was bei dir
        nicht zieht. Wörter in [eckigen Klammern] füllt die App mit deinen echten Zahlen – solche Sprüche erscheinen erst, wenn es die Zahlen
        gibt.
      </p>

      <section className="section section--tight" aria-labelledby="own-title">
        <h2 id="own-title" className="section-title">
          Eigene Sprüche
        </h2>
        <TextField
          label="Neuer Spruch"
          hint="Erscheint beim Öffnen der App, nach dem Training und nach Pausen."
          value={draft}
          onChange={setDraft}
          error={error}
          maxLength={200}
          placeholder="z. B. Im Sommer will ich ohne T-Shirt am Strand stehen."
        />
        <div className="btn-row">
          <button type="button" className="btn btn-primary btn-block" onClick={add}>
            Hinzufügen
          </button>
        </div>
        {custom.length > 0 && (
          <ul className="quote-list">
            {custom.map((c) => (
              <li key={c.id} className={hidden.has(c.id) ? 'is-hidden' : ''}>
                <p className="quote-text">{c.text}</p>
                <div className="quote-actions">
                  <button
                    type="button"
                    className="quote-toggle"
                    aria-pressed={!hidden.has(c.id)}
                    aria-label={`${hidden.has(c.id) ? 'Einblenden' : 'Ausblenden'}: ${c.text}`}
                    onClick={() => toggle(c.id)}
                  >
                    {hidden.has(c.id) ? 'Aus' : 'An'}
                  </button>
                  <button type="button" className="quote-toggle" aria-label={`Löschen: ${c.text}`} onClick={() => remove(c.id)}>
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {GROUPS.map((g) => (
        <section key={g.kind} className="section" aria-labelledby={`q-${g.kind}`}>
          <h2 id={`q-${g.kind}`} className="section-title">
            {g.title}
          </h2>
          <p className="section-text">{g.text}</p>
          <ul className="quote-list">
            {QUOTES.filter((t) => t.kind === g.kind).map((t) => (
              <li key={t.id} className={hidden.has(t.id) ? 'is-hidden' : ''}>
                <p className="quote-text">{readable(t.text)}</p>
                <div className="quote-actions">
                  <button
                    type="button"
                    className="quote-toggle"
                    aria-pressed={!hidden.has(t.id)}
                    aria-label={`${hidden.has(t.id) ? 'Einblenden' : 'Ausblenden'}: ${readable(t.text)}`}
                    onClick={() => toggle(t.id)}
                  >
                    {hidden.has(t.id) ? 'Aus' : 'An'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
