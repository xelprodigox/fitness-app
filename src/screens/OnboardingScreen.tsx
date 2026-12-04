import { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { APP_NAME } from '../config/app';
import { db, META_ONBOARDING_DRAFT, profileData } from '../db/db';
import { useApp } from '../hooks/useApp';
import { InstallHint } from '../components/InstallHint';
import { RestoreBackup } from '../components/RestoreBackup';
import { cleanProfileData, SECTIONS } from '../profile/sections';
import { hasErrors, type Errors } from '../profile/validate';
import { GOAL_OPTIONS, labelOf, type ProfileData } from '../profile/model';
import { daysUntil, describeCountdown } from '../lib/dates';

/*
 * Einrichtung beim ersten Start: Willkommen -> Abschnitte (siehe profile/sections.tsx) -> Fertig.
 * Der Zwischenstand wird laufend gespeichert. Wird die App mittendrin geschlossen,
 * geht es beim nächsten Öffnen an derselben Stelle weiter.
 */

interface Draft {
  step: number;
  data: ProfileData;
}

const WELCOME = -1;
const DONE = SECTIONS.length;

export function OnboardingScreen() {
  const { profileId, profile } = useApp();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  // Zwischenstand laden (oder neu beginnen).
  useEffect(() => {
    void db.meta.get(META_ONBOARDING_DRAFT).then((entry) => {
      const saved = entry?.value as Draft | undefined;
      setDraft(saved ?? { step: WELCOME, data: profileData(profile) });
    });
    // Nur beim ersten Anzeigen laden.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zwischenstand bei jeder Änderung sichern.
  useEffect(() => {
    if (draft) void db.meta.put({ key: META_ONBOARDING_DRAFT, value: draft });
  }, [draft]);

  // Bei jedem Schrittwechsel nach oben.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [draft?.step]);

  if (!draft) return null;

  const { step, data } = draft;
  const section = step >= 0 && step < DONE ? SECTIONS[step] : undefined;
  const errors: Errors = section && showErrors ? section.validate(data) : {};

  const set = (patch: Partial<ProfileData>) => setDraft((d) => (d ? { ...d, data: { ...d.data, ...patch } } : d));
  const goTo = (next: number) => {
    setShowErrors(false);
    setDraft((d) => (d ? { ...d, step: next } : d));
  };

  const next = () => {
    if (section && hasErrors(section.validate(data))) {
      setShowErrors(true);
      // Zum ersten Fehler scrollen, sobald er angezeigt wird.
      requestAnimationFrame(() =>
        formRef.current?.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      );
      return;
    }
    goTo(step + 1);
  };

  const finish = async () => {
    setSaving(true);
    try {
      await db.transaction('rw', db.profiles, db.meta, async () => {
        await db.profiles.update(profileId, { ...cleanProfileData(data), onboardedAt: Date.now() });
        await db.meta.delete(META_ONBOARDING_DRAFT);
      });
      window.location.hash = '#/heute';
    } finally {
      setSaving(false);
    }
  };

  /* ---------- Willkommen ---------- */
  if (step === WELCOME) {
    return (
      <main className="screen onb">
        <p className="onb-brand">{APP_NAME}</p>
        <h1 className="onb-question">Schön, dass du da bist.</h1>
        <p className="screen-intro">
          Ein paar Fragen, dann passt die App zu dir. Dauert etwa drei Minuten. Alles bleibt auf deinem iPhone.
        </p>
        <div className="onb-welcome-hint">
          <InstallHint />
        </div>
        <div className="btn-row">
          <button className="btn btn-primary btn-block" onClick={() => goTo(0)}>
            Los geht’s
          </button>
        </div>
        <section className="section" aria-labelledby="restore-title">
          <h2 id="restore-title" className="section-title">
            Neues iPhone?
          </h2>
          <p className="section-text">Du hast schon ein Backup? Dann hol dir einfach alles zurück.</p>
          <RestoreBackup buttonLabel="Backup wiederherstellen" />
        </section>
      </main>
    );
  }

  /* ---------- Fertig ---------- */
  if (step === DONE) {
    const clean = cleanProfileData(data);
    const days = clean.wow ? daysUntil(clean.wow.date) : null;
    return (
      <main className="screen onb">
        <OnbTop step={step} onBack={() => goTo(step - 1)} />
        <h1 className="onb-question">Startklar.</h1>
        <dl className="summary">
          <div>
            <dt>Hauptziel</dt>
            <dd>{labelOf(GOAL_OPTIONS, clean.primaryGoal)}</dd>
            {clean.goals.length > 1 && (
              <dd className="summary-sub">
                Dazu{' '}
                {clean.goals
                  .filter((g) => g !== clean.primaryGoal)
                  .map((g) => labelOf(GOAL_OPTIONS, g))
                  .join(', ')}
              </dd>
            )}
          </div>
          <div>
            <dt>Training</dt>
            <dd>{SECTIONS.find((s) => s.id === 'training')!.summary(clean)}</dd>
          </div>
          {clean.fixedSessions.length > 0 && (
            <div>
              <dt>Feste Termine</dt>
              <dd>{SECTIONS.find((s) => s.id === 'termine')!.summary(clean)}</dd>
            </div>
          )}
          {clean.wow && days !== null && (
            <div>
              <dt>{clean.wow.title}</dt>
              <dd>{describeCountdown(days).replace(/^noch/, 'Noch')}</dd>
            </div>
          )}
        </dl>
        {clean.why && <blockquote className="why-quote">{clean.why}</blockquote>}
        <p className="section-text" style={{ marginTop: 'var(--space-5)' }}>
          Alles kannst du jederzeit im Profil ändern. Deinen Trainingsplan findest du gleich unter „Training“ – mit
          Begründung für jede Übung.
        </p>
        <div className="btn-row">
          <button className="btn btn-primary btn-block" onClick={() => void finish()} disabled={saving}>
            Los geht’s
          </button>
        </div>
        <p className="legal">
          Diese App ist keine medizinische Beratung. Bei Schmerzen, Verletzungen oder Vorerkrankungen sprich vor dem Training
          mit einem Arzt oder Physiotherapeuten.
        </p>
      </main>
    );
  }

  /* ---------- Abschnitt ---------- */
  const Form = section!.Form;
  return (
    <main className="screen onb">
      <OnbTop step={step} onBack={() => goTo(step - 1)} />
      <h1 className="onb-question">{section!.question}</h1>
      {section!.intro && <p className="screen-intro">{section!.intro}</p>}
      <div className="onb-form" ref={formRef}>
        <Form data={data} set={set} errors={errors} />
      </div>
      <div className="btn-row onb-actions">
        <button className="btn btn-primary btn-block" onClick={next}>
          Weiter
        </button>
      </div>
      {section!.optional && <p className="onb-optional">Optional. Du kannst das auch später im Profil ergänzen.</p>}
    </main>
  );
}

/** Zurück-Knopf und Fortschritt "Schritt 3 von 8". */
function OnbTop({ step, onBack }: { step: number; onBack: () => void }) {
  const total = SECTIONS.length;
  const shown = Math.min(step + 1, total);
  return (
    <div className="onb-top">
      <button className="back-link onb-back" onClick={onBack}>
        <ChevronLeft size={22} aria-hidden="true" /> Zurück
      </button>
      <div className="onb-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={shown} aria-label={`Schritt ${shown} von ${total}`}>
        {SECTIONS.map((s, i) => (
          <span key={s.id} className={i <= step ? 'is-done' : undefined} />
        ))}
      </div>
      <p className="onb-step num">{step >= total ? 'Fertig' : `Schritt ${shown} von ${total}`}</p>
    </div>
  );
}
