import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft } from 'lucide-react';
import { db, profileData } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { Field, NumberField, TextField } from '../../components/form';
import { ScalePicker } from '../../training/ui';
import { formatDayKey, toDayKey } from '../../lib/dates';
import { formatDecimal, MEASUREMENTS, RANGES } from '../../profile/model';
import { CHECKIN_SCALES, MEASURE_KEYS, PHOTO_VIEWS, scaleWord, type Checkin, type Photo, type PhotoView } from '../../checkin/model';
import { latestPhoto, listCheckins, photosOfCheckin, saveCheckin, valueBefore, valueSeries, type NewPhoto, type ValueKey } from '../../checkin/repo';
import { scheduleOf } from '../../checkin/schedule';
import { Camera } from './Camera';
import { PhotoSlot } from './PhotoParts';

/*
 * Check-in eintragen oder ändern: Gewicht, Maße, Gefühl/Energie/Schlaf, Notiz, Fotos.
 * Alles ist freiwillig – Hauptsache, du trägst überhaupt etwas ein.
 */

type Values = Pick<Checkin, 'date' | 'weightKg' | 'waistCm' | 'chestCm' | 'armCm' | 'thighCm' | 'hipCm' | 'mood' | 'energy' | 'sleep'> & { note: string };

function rangeError(value: number | undefined, key: keyof typeof RANGES, unit: string): string | undefined {
  if (value === undefined) return undefined;
  if (Number.isNaN(value)) return 'Bitte eine Zahl eingeben, z. B. 82,5.';
  const r = RANGES[key];
  if (value < r.min || value > r.max) return `Bitte einen Wert zwischen ${r.min} und ${r.max} ${unit} eingeben.`;
  return undefined;
}

export function CheckinNewScreen() {
  return <CheckinForm />;
}

export function CheckinEditScreen() {
  const { id } = useParams();
  const loaded = useLiveQuery(async () => {
    const c = id ? await db.checkins.get(id) : undefined;
    return c ? { checkin: c, photos: await photosOfCheckin(db, c.id) } : null;
  }, [id]);
  if (loaded === undefined) return null;
  if (loaded === null)
    return (
      <main className="screen">
        <Link to="/checkin" className="back-link">
          <ChevronLeft size={22} aria-hidden="true" /> Check-in
        </Link>
        <p className="screen-intro">Diesen Check-in gibt es nicht mehr.</p>
      </main>
    );
  return <CheckinForm existing={loaded.checkin} existingPhotos={loaded.photos} />;
}

function CheckinForm({ existing, existingPhotos = [] }: { existing?: Checkin; existingPhotos?: Photo[] }) {
  const { profileId, profile, settings } = useApp();
  const navigate = useNavigate();
  const start = profileData(profile).start;
  const schedule = scheduleOf(settings);
  const today = toDayKey(Date.now());

  const [v, setV] = useState<Values>(() => ({
    date: existing?.date ?? today,
    weightKg: existing?.weightKg,
    waistCm: existing?.waistCm,
    chestCm: existing?.chestCm,
    armCm: existing?.armCm,
    thighCm: existing?.thighCm,
    hipCm: existing?.hipCm,
    mood: existing?.mood,
    energy: existing?.energy,
    sleep: existing?.sleep,
    note: existing?.note ?? '',
  }));
  const [pending, setPending] = useState<Partial<Record<PhotoView, NewPhoto>>>({});
  const [removed, setRemoved] = useState<PhotoView[]>([]);
  const [camera, setCamera] = useState<PhotoView | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Values | 'form', string>>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Values>) => setV((old) => ({ ...old, ...patch }));

  const history = useLiveQuery(() => listCheckins(db, profileId, true), [profileId]);
  const isFirst = useLiveQuery(async () => !existing && (await listCheckins(db, profileId)).length === 0, [profileId, existing]);
  const ghosts = useLiveQuery(async () => {
    const out: Partial<Record<PhotoView, Blob>> = {};
    for (const view of PHOTO_VIEWS) out[view.id] = (await latestPhoto(db, profileId, view.id, existing?.id))?.image;
    return out;
  }, [profileId, existing?.id]);

  // "Letztes Mal" pro Wert (ohne diesen Check-in selbst).
  const previous = useMemo(() => {
    const out: Partial<Record<ValueKey, string>> = {};
    if (!history) return out;
    const others = history.filter((c) => c.id !== existing?.id);
    for (const key of ['weightKg', ...MEASURE_KEYS] as ValueKey[]) {
      const before = valueBefore(valueSeries(key, others, start), v.date > today ? today : `${v.date}~`);
      if (before) out[key] = `Letztes Mal: ${formatDecimal(before.value)} ${key === 'weightKg' ? 'kg' : 'cm'} (${formatDayKey(before.date)})`;
    }
    return out;
  }, [history, existing?.id, start, v.date, today]);

  const photoOf = (view: PhotoView): Blob | undefined => {
    if (pending[view]) return pending[view]!.thumb;
    if (removed.includes(view)) return undefined;
    return existingPhotos.find((p) => p.view === view)?.thumb;
  };

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!v.date || v.date > today) e.date = 'Bitte ein Datum bis heute wählen.';
    e.weightKg = rangeError(v.weightKg, 'weightKg', 'kg');
    for (const key of MEASURE_KEYS) e[key] = rangeError(v[key], key, 'cm');
    const anything =
      v.weightKg !== undefined ||
      MEASURE_KEYS.some((k) => v[k] !== undefined) ||
      v.mood !== undefined ||
      v.energy !== undefined ||
      v.sleep !== undefined ||
      v.note.trim() !== '' ||
      PHOTO_VIEWS.some((p) => photoOf(p.id));
    if (!anything) e.form = 'Trag mindestens einen Wert ein oder mach ein Foto.';
    const clean = Object.fromEntries(Object.entries(e).filter(([, msg]) => msg)) as typeof errors;
    setErrors(clean);
    return Object.keys(clean).length === 0;
  };

  const save = async () => {
    if (!validate() || saving) return;
    setSaving(true);
    try {
      const saved = await saveCheckin(
        db,
        { ...existing, profileId, ...v, note: v.note.trim(), quick: undefined },
        Object.values(pending).filter((p): p is NewPhoto => !!p),
        removed,
      );
      navigate(`/checkin/${saved.id}`, { replace: true, state: { saved: true, first: isFirst } });
    } catch (err) {
      console.error(err);
      setErrors({ form: 'Speichern hat nicht geklappt. Ist der Speicher voll? Versuch es noch einmal.' });
      setSaving(false);
    }
  };

  if (camera) {
    return (
      <Camera
        view={camera}
        ghost={ghosts?.[camera]}
        onClose={() => setCamera(null)}
        onDone={(p) => {
          setPending((old) => ({ ...old, [camera]: p }));
          setRemoved((old) => old.filter((x) => x !== camera));
          setCamera(null);
        }}
      />
    );
  }

  return (
    <main className="screen">
      <Link to={existing ? `/checkin/${existing.id}` : '/checkin'} className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> {existing ? 'Zurück' : 'Check-in'}
      </Link>
      <h1 className="screen-title">{existing ? 'Check-in ändern' : isFirst ? 'Start-Check-in' : 'Check-in'}</h1>
      <p className="screen-intro">
        {isFirst
          ? 'Halte fest, wo du startest. In ein paar Wochen bist du froh über jedes Foto und jede Zahl.'
          : 'Alles ist freiwillig. Am besten morgens, vor dem Frühstück, immer unter gleichen Bedingungen.'}
      </p>

      <section className="section section--tight" aria-labelledby="ci-values">
        <h2 id="ci-values" className="section-title">
          Gewicht und Maße
        </h2>
        <Field label="Datum" htmlFor="ci-date" error={errors.date}>
          <input id="ci-date" className="input" type="date" max={today} value={v.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <NumberField label="Gewicht" unit="kg" value={v.weightKg} onChange={(weightKg) => set({ weightKg })} hint={previous.weightKg} error={errors.weightKg} />
        <div className="field-grid">
          {MEASUREMENTS.map((m) => {
            const key = m.key as (typeof MEASURE_KEYS)[number];
            return (
              <NumberField
                key={key}
                label={m.optional ? `${m.label} (optional)` : m.label}
                hint={previous[key] ?? m.hint}
                unit="cm"
                value={v[key]}
                onChange={(val) => set({ [key]: val })}
                error={errors[key]}
              />
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="ci-feel">
        <h2 id="ci-feel" className="section-title">
          Wie geht's dir?
        </h2>
        {CHECKIN_SCALES.map((s) => (
          <ScalePicker
            key={s.key}
            label={s.label}
            hint={s.hint}
            value={v[s.key]}
            onChange={(val) => set({ [s.key]: val })}
            describe={(n) => scaleWord(n, s.low, s.high)}
            rating
          />
        ))}
        <TextField
          label={schedule.rhythm === 'monat' ? 'Wie lief der Monat?' : 'Wie lief die Woche?'}
          hint="Optional. Nur für dich."
          multiline
          value={v.note}
          onChange={(note) => set({ note })}
          maxLength={2000}
        />
      </section>

      <section className="section" aria-labelledby="ci-photos">
        <h2 id="ci-photos" className="section-title">
          Fotos
        </h2>
        <p className="section-text">
          Gleiches Licht, gleiche Stelle, gleiche Kleidung. Die Fotos bleiben in der App und landen nicht in deiner Galerie.
          {ghosts && Object.values(ghosts).some(Boolean) && ' Dein letztes Foto liegt als Posen-Hilfe halb durchsichtig über dem Kamerabild.'}
        </p>
        <div className="photo-slots">
          {PHOTO_VIEWS.map((p) => (
            <PhotoSlot
              key={p.id}
              view={p.id}
              thumb={photoOf(p.id)}
              onTake={() => setCamera(p.id)}
              onRemove={() => {
                setPending((old) => ({ ...old, [p.id]: undefined }));
                setRemoved((old) => (old.includes(p.id) ? old : [...old, p.id]));
              }}
            />
          ))}
        </div>
      </section>

      {errors.form && (
        <p className="field-error form-error" role="alert">
          {errors.form}
        </p>
      )}
      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-block" disabled={saving} onClick={() => void save()}>
          {saving ? 'Speichert …' : 'Speichern'}
        </button>
      </div>
    </main>
  );
}
