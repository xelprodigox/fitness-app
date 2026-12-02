import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, Plus, Search } from 'lucide-react';
import { Chips, Group, TextField } from '../../components/form';
import { LIMITATION_OPTIONS, labelOf, type LimitationArea } from '../../profile/model';
import {
  EQUIPMENT,
  EXERCISES,
  MUSCLE_FILTERS,
  MUSCLES,
  normalize,
  type Equipment,
  type Exercise,
  type Muscle,
} from '../../training/exercises';

/*
 * Übung auswählen: Suche, Filter nach Muskelgruppe, zuletzt benutzt, eigene Übung anlegen.
 * Liegt als Vollbild über der Einheit.
 */

interface Props {
  custom: Exercise[];
  recentIds: string[];
  limitations: LimitationArea[];
  onPick: (exercise: Exercise) => void;
  onCreate: (fields: { name: string; muscle: Muscle; equipment: Equipment; unit: 'wdh' | 'sek'; hint?: string }) => void;
  onClose: () => void;
}

export function ExercisePicker({ custom, recentIds, limitations, onPick, onCreate, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Seite dahinter nicht mitscrollen.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const all = useMemo(() => [...custom, ...EXERCISES], [custom]);
  const q = normalize(query.trim());
  const muscles = MUSCLE_FILTERS.find((f) => f.id === filter)?.muscles;
  const list = all.filter(
    (e) => (!q || normalize(e.name).includes(q)) && (!muscles || muscles.includes(e.muscle)),
  );
  const recent = !q && !filter ? recentIds.map((id) => all.find((e) => e.id === id)).filter((e): e is Exercise => !!e) : [];

  if (creating) {
    return (
      <CustomExerciseForm
        initialName={query.trim()}
        onCancel={() => setCreating(false)}
        onSave={(fields) => onCreate(fields)}
      />
    );
  }

  return (
    <div className="picker" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <div className="picker-head">
        <button type="button" className="back-link" onClick={onClose}>
          <ChevronLeft size={22} aria-hidden="true" /> Zurück
        </button>
        <h2 id="picker-title" className="section-title">
          Übung hinzufügen
        </h2>
        <label className="picker-search">
          <Search size={20} aria-hidden="true" />
          <span className="visually-hidden">Übung suchen</span>
          <input
            className="input"
            type="search"
            placeholder="Suchen, z. B. Bankdrücken"
            value={query}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="picker-filters">
          <Chips
            label="Muskelgruppe"
            options={MUSCLE_FILTERS.map((f) => ({ id: f.id, label: f.label }))}
            selected={filter ? [filter] : []}
            onToggle={(id) => setFilter(filter === id ? null : id)}
          />
        </div>
      </div>

      {recent.length > 0 && (
        <>
          <h3 className="picker-group">Zuletzt gemacht</h3>
          <ExerciseList items={recent} limitations={limitations} onPick={onPick} />
        </>
      )}
      <h3 className="picker-group">{q || filter ? `${list.length} ${list.length === 1 ? 'Übung' : 'Übungen'}` : 'Alle Übungen'}</h3>
      <ExerciseList items={list} limitations={limitations} onPick={onPick} />
      {list.length === 0 && <p className="section-text picker-empty">Nichts gefunden. Leg die Übung einfach selbst an.</p>}

      <div className="btn-row picker-create">
        <button type="button" className="btn btn-secondary btn-block" onClick={() => setCreating(true)}>
          <Plus size={20} aria-hidden="true" /> Eigene Übung anlegen
        </button>
      </div>
    </div>
  );
}

function ExerciseList({ items, limitations, onPick }: { items: Exercise[]; limitations: LimitationArea[]; onPick: (e: Exercise) => void }) {
  return (
    <ul className="picker-list">
      {items.map((e) => {
        const warn = e.stresses.filter((a) => limitations.includes(a));
        return (
          <li key={e.id}>
            <button type="button" className="picker-item" onClick={() => onPick(e)}>
              <span className="picker-name">{e.name}</span>
              <span className="picker-sub">
                {labelOf(MUSCLES, e.muscle)} · {labelOf(EQUIPMENT, e.equipment)}
                {e.custom ? ' · Eigene' : ''}
              </span>
              {warn.length > 0 && (
                <span className="picker-warn">
                  <AlertTriangle size={15} aria-hidden="true" /> Belastet {warn.map((a) => labelOf(LIMITATION_OPTIONS, a)).join(', ')}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function CustomExerciseForm({
  initialName,
  onCancel,
  onSave,
}: {
  initialName: string;
  onCancel: () => void;
  onSave: (fields: { name: string; muscle: Muscle; equipment: Equipment; unit: 'wdh' | 'sek'; hint?: string }) => void;
}) {
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [unit, setUnit] = useState<'wdh' | 'sek'>('wdh');
  const [hint, setHint] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  const errors = {
    name: name.trim().length < 2 ? 'Bitte gib der Übung einen Namen.' : undefined,
    muscle: !muscle ? 'Bitte wähle die Muskelgruppe.' : undefined,
    equipment: !equipment ? 'Bitte wähle das Gerät.' : undefined,
  };

  const save = () => {
    if (errors.name || errors.muscle || errors.equipment) {
      setShowErrors(true);
      return;
    }
    onSave({ name, muscle: muscle!, equipment: equipment!, unit, hint });
  };

  return (
    <div className="picker" role="dialog" aria-modal="true" aria-labelledby="custom-title">
      <button type="button" className="back-link" onClick={onCancel}>
        <ChevronLeft size={22} aria-hidden="true" /> Zurück
      </button>
      <h2 id="custom-title" className="section-title">
        Eigene Übung
      </h2>
      <TextField label="Name" value={name} onChange={setName} maxLength={60} error={showErrors ? errors.name : undefined} />
      <Group label="Muskelgruppe" error={showErrors ? errors.muscle : undefined}>
        <Chips label="Muskelgruppe" options={MUSCLES} selected={muscle ? [muscle] : []} onToggle={setMuscle} />
      </Group>
      <Group label="Gerät" error={showErrors ? errors.equipment : undefined}>
        <Chips label="Gerät" options={EQUIPMENT} selected={equipment ? [equipment] : []} onToggle={setEquipment} />
      </Group>
      <Group label="Gemessen in">
        <div className="segments" role="radiogroup" aria-label="Gemessen in">
          {(
            [
              ['wdh', 'Wiederholungen'],
              ['sek', 'Sekunden'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="radio" className="segment" aria-checked={unit === id} onClick={() => setUnit(id)}>
              {label}
            </button>
          ))}
        </div>
      </Group>
      <TextField label="Hinweis zur Ausführung" hint="Optional" value={hint} onChange={setHint} multiline maxLength={400} />
      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-block" onClick={save}>
          Übung speichern
        </button>
      </div>
    </div>
  );
}
