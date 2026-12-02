import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { db } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { Group, NumberField, Stepper, TextField } from '../../components/form';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDuration } from '../../lib/time';
import { unlockAudio } from '../../lib/sound';
import {
  BUILTIN_TEMPLATES,
  describeConfig,
  describeWarmCool,
  INTERVAL_LIMITS,
  totalDurationSec,
  validateConfig,
} from '../../training/intervals';
import {
  addIntervalTemplate,
  createWorkout,
  deleteIntervalTemplate,
  getActiveWorkout,
  listIntervalTemplates,
  saveWorkout,
} from '../../training/repo';
import type { IntervalConfig, IntervalTemplate } from '../../training/model';
import { DurationField } from '../../training/ui';

/*
 * Intervall-Timer einstellen: Vorlage wählen oder selbst einstellen, optional als Vorlage speichern, starten.
 */

export function IntervalSetup() {
  const { profileId } = useApp();
  const navigate = useNavigate();
  const custom = useLiveQuery(() => listIntervalTemplates(db, profileId), [profileId]) ?? [];
  const [selected, setSelected] = useState<string>(BUILTIN_TEMPLATES[0].id);
  const [name, setName] = useState<string | undefined>(BUILTIN_TEMPLATES[0].name);
  const [config, setConfig] = useState<IntervalConfig>(BUILTIN_TEMPLATES[0].config);
  const [showErrors, setShowErrors] = useState(false);
  const [saveName, setSaveName] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<IntervalTemplate | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const all = [
    ...BUILTIN_TEMPLATES.map((t) => ({ id: t.id, name: t.name, description: t.description, config: t.config, own: false })),
    ...custom.map((t) => ({ id: t.id, name: t.name, description: describeConfig(t.config), config: t.config, own: true })),
  ];

  const choose = (id: string) => {
    const t = all.find((x) => x.id === id);
    if (!t) return;
    setSelected(id);
    setName(t.name);
    setConfig(t.config);
    setShowErrors(false);
    setStatus(null);
  };

  /** Eigene Änderung: Vorlagen-Name passt dann nicht mehr. */
  const change = (patch: Partial<IntervalConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
    setSelected('');
    setName(undefined);
  };

  const errors = showErrors ? validateConfig(config) : {};
  const valid = Object.keys(validateConfig(config)).length === 0;
  const total = totalDurationSec(config);

  const start = async () => {
    unlockAudio();
    if (!valid) {
      setShowErrors(true);
      requestAnimationFrame(() => document.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    const active = await getActiveWorkout(db, profileId);
    if (active) {
      navigate(`/training/live/${active.id}`);
      return;
    }
    const w = createWorkout(profileId, { type: 'intervall', config, templateName: name }, { live: true });
    await saveWorkout(db, w);
    navigate(`/training/live/${w.id}`, { replace: true });
  };

  const saveTemplate = async () => {
    if (!saveName?.trim() || !valid) return;
    const t = await addIntervalTemplate(db, profileId, saveName, config);
    setSaveName(null);
    setSelected(t.id);
    setName(t.name);
    setStatus(`Vorlage „${t.name}“ gespeichert.`);
  };

  const minutes = (sec: number) => (Number.isNaN(sec) ? Number.NaN : sec / 60);

  return (
    <main className="screen">
      <Link to="/training" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Training
      </Link>
      <h1 className="screen-title">Intervalle</h1>
      <p className="screen-intro">Wähl eine Vorlage oder stell den Timer selbst ein. Bei jedem Wechsel gibt es einen Ton.</p>

      <section className="section section--tight" aria-labelledby="tpl-title">
        <h2 id="tpl-title" className="section-title">
          Vorlagen
        </h2>
        <div className="choices" role="radiogroup" aria-label="Vorlagen">
          {all.map((t) => (
            <div key={t.id} className="tpl">
              <button type="button" className="choice" role="radio" aria-checked={selected === t.id} onClick={() => choose(t.id)}>
                <span className="choice-text">
                  <span className="choice-label">{t.name}</span>
                  <span className="choice-desc">{t.description}</span>
                </span>
              </button>
              {t.own && (
                <button
                  type="button"
                  className="icon-btn tpl-delete"
                  aria-label={`Vorlage ${t.name} löschen`}
                  onClick={() => setToDelete(custom.find((c) => c.id === t.id) ?? null)}
                >
                  <Trash2 size={20} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="cfg-title">
        <h2 id="cfg-title" className="section-title">
          Einstellungen
        </h2>
        <NumberField
          label="Aufwärmen"
          unit="Min."
          integer
          value={minutes(config.warmupSec)}
          onChange={(v) => change({ warmupSec: v === undefined ? 0 : v * 60 })}
          error={errors.warmupSec}
          hint="0 = ohne"
        />
        <Group label="Belastung nach">
          <div className="segments" role="radiogroup" aria-label="Belastung nach">
            {(
              [
                ['zeit', 'Zeit'],
                ['strecke', 'Strecke'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="radio" className="segment" aria-checked={config.workMode === id} onClick={() => change({ workMode: id })}>
                {label}
              </button>
            ))}
          </div>
        </Group>
        {config.workMode === 'zeit' ? (
          <DurationField label="Belastung" value={config.workSec} onChange={(v) => change({ workSec: v ?? Number.NaN })} error={errors.workSec} />
        ) : (
          <NumberField
            label="Strecke pro Belastung"
            unit="m"
            integer
            value={config.workDistanceM}
            onChange={(v) => change({ workDistanceM: v ?? Number.NaN })}
            error={errors.workDistanceM}
            hint="Am Ende jeder Strecke tippst du auf „Geschafft“."
          />
        )}
        <DurationField label="Pause" hint="0 = ohne Pause" value={config.restSec} onChange={(v) => change({ restSec: v ?? 0 })} error={errors.restSec} />
        <Group label="Runden" error={errors.rounds}>
          <Stepper label="Runden" unit="Runden" value={config.rounds} min={INTERVAL_LIMITS.roundsMin} max={INTERVAL_LIMITS.roundsMax} onChange={(v) => change({ rounds: v })} />
        </Group>
        <NumberField
          label="Abwärmen"
          unit="Min."
          integer
          value={minutes(config.cooldownSec)}
          onChange={(v) => change({ cooldownSec: v === undefined ? 0 : v * 60 })}
          error={errors.cooldownSec}
          hint="0 = ohne"
        />
        {valid && (
          <p className="interval-total">
            {describeConfig(config)}
            {describeWarmCool(config) && <span>{describeWarmCool(config)}</span>}
            <span>{total ? `Dauer insgesamt: ${formatDuration(total)}` : 'Dauer hängt von deinem Tempo ab.'}</span>
          </p>
        )}
      </section>

      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-block btn-big" onClick={() => void start()}>
          Starten
        </button>
      </div>

      {saveName === null ? (
        <div className="btn-row">
          <button type="button" className="btn btn-quiet" disabled={!valid} onClick={() => setSaveName(name ? `${name} (eigene)` : '')}>
            Als eigene Vorlage speichern
          </button>
        </div>
      ) : (
        <div className="panel">
          <TextField label="Name der Vorlage" value={saveName} onChange={setSaveName} maxLength={40} placeholder="z. B. 6×3 Minuten" />
          <div className="btn-row">
            <button type="button" className="btn btn-primary" disabled={!saveName.trim()} onClick={() => void saveTemplate()}>
              Vorlage speichern
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setSaveName(null)}>
              Abbrechen
            </button>
          </div>
        </div>
      )}
      {status && (
        <p className="status" role="status">
          {status}
        </p>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Vorlage löschen?"
        confirmLabel="Löschen"
        danger
        onConfirm={() => {
          if (toDelete) void deleteIntervalTemplate(db, toDelete.id);
          if (toDelete && selected === toDelete.id) setSelected('');
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      >
        <p className="dialog-text">„{toDelete?.name}“ wird gelöscht. Deine bisherigen Einheiten bleiben erhalten.</p>
      </ConfirmDialog>
    </main>
  );
}
