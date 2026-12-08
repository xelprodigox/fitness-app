import { NumberField, TextField } from '../../components/form';
import { formatPace, paceSecPerKm } from '../../lib/time';
import { FEELING_HINT, rpeLabel, RPE_HINT } from '../../training/model';
import { DurationField, feelingLabel, ScalePicker } from '../../training/ui';

/*
 * Eingabefelder, die beim Abschließen und beim Nachtragen gleich sind.
 */

export interface RunValues {
  durationSec?: number;
  distanceKm?: number;
  avgHr?: number;
  feeling?: number;
}

export interface CommonValues {
  rpe?: number;
  note: string;
}

export type FieldErrors = Partial<Record<'durationSec' | 'distanceKm' | 'avgHr' | 'date' | 'sportName' | 'rounds' | 'template', string>>;

/** Prüft Dauer, Strecke und Puls. */
export function validateRun(v: RunValues, durationRequired = true): FieldErrors {
  const e: FieldErrors = {};
  if (v.durationSec === undefined) {
    if (durationRequired) e.durationSec = 'Bitte die Zeit eintragen.';
  } else if (Number.isNaN(v.durationSec) || v.durationSec < 1 || v.durationSec > 24 * 3600) {
    e.durationSec = 'Bitte eine gültige Zeit eingeben (Sekunden bis 59).';
  }
  if (v.distanceKm !== undefined && (Number.isNaN(v.distanceKm) || v.distanceKm < 0.1 || v.distanceKm > 300)) {
    e.distanceKm = 'Bitte eine Strecke zwischen 0,1 und 300 km eingeben.';
  }
  if (v.avgHr !== undefined && (Number.isNaN(v.avgHr) || !Number.isInteger(v.avgHr) || v.avgHr < 40 || v.avgHr > 230)) {
    e.avgHr = 'Bitte einen Puls zwischen 40 und 230 eingeben.';
  }
  return e;
}

/** Prüft eine Dauer in Sekunden (1 Minute bis 12 Stunden). */
export function validateDuration(sec: number | undefined): string | undefined {
  if (sec === undefined) return 'Bitte die Dauer eintragen.';
  if (Number.isNaN(sec) || sec < 60 || sec > 12 * 3600) return 'Bitte eine Dauer zwischen 1 Minute und 12 Stunden eingeben.';
  return undefined;
}

export function RunFields({
  values,
  set,
  errors,
}: {
  values: RunValues;
  set: (patch: Partial<RunValues>) => void;
  errors: FieldErrors;
}) {
  const pace = paceSecPerKm(
    values.durationSec && !Number.isNaN(values.durationSec) ? values.durationSec : undefined,
    values.distanceKm && !Number.isNaN(values.distanceKm) ? values.distanceKm : undefined,
  );
  return (
    <>
      <NumberField label="Strecke" unit="km" value={values.distanceKm} onChange={(v) => set({ distanceKm: v })} error={errors.distanceKm} />
      <DurationField label="Zeit" value={values.durationSec} onChange={(v) => set({ durationSec: v })} error={errors.durationSec} />
      <p className="pace" aria-live="polite">
        <span>Tempo</span> <strong className="num">{formatPace(pace)}</strong>
      </p>
      <NumberField
        label="Durchschnittspuls"
        hint="Optional, Schläge pro Minute, z. B. von deiner Uhr"
        unit="/Min."
        integer
        value={values.avgHr}
        onChange={(v) => set({ avgHr: v })}
        error={errors.avgHr}
      />
      <ScalePicker label="Gefühl" hint={FEELING_HINT} value={values.feeling} onChange={(v) => set({ feeling: v })} describe={feelingLabel} rating />
    </>
  );
}

export function CommonFields({ values, set }: { values: CommonValues; set: (patch: Partial<CommonValues>) => void }) {
  return (
    <>
      <ScalePicker label="Anstrengung" hint={RPE_HINT} value={values.rpe} onChange={(v) => set({ rpe: v })} describe={rpeLabel} />
      <TextField label="Notiz" hint="Optional" value={values.note} onChange={(v) => set({ note: v })} multiline maxLength={500} />
    </>
  );
}
