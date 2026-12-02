import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { formatDecimal, parseDecimal } from '../profile/model';

/*
 * Bausteine für Eingaben. Groß und gut treffbar, Fehler direkt unter dem Feld.
 */

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, htmlFor, children }: FieldProps) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={htmlFor}>
        {label}
      </label>
      {hint && <p className="field-hint">{hint}</p>}
      {children}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Gruppe ohne einzelnes Eingabefeld (z. B. Auswahl-Knöpfe). */
export function Group({ label, hint, error, children }: Omit<FieldProps, 'htmlFor'>) {
  const id = useId();
  return (
    <div className="field" role="group" aria-labelledby={id}>
      <p className="field-label" id={id}>
        {label}
      </p>
      {hint && <p className="field-hint">{hint}</p>}
      {children}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface NumberFieldProps {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  unit: string;
  hint?: string;
  error?: string;
  /** Nur ganze Zahlen (Zifferntastatur ohne Komma). */
  integer?: boolean;
  placeholder?: string;
}

/** Zahlenfeld mit Einheit. Akzeptiert deutsches Komma ("82,5"). */
export function NumberField({ label, value, onChange, unit, hint, error, integer, placeholder }: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(formatDecimal(value));
  const lastSent = useRef(value);

  // Wert wurde von außen geändert (z. B. Entwurf geladen) -> Anzeige anpassen.
  useEffect(() => {
    if (value !== lastSent.current && !(Number.isNaN(value) && Number.isNaN(lastSent.current))) {
      lastSent.current = value;
      setText(formatDecimal(value));
    }
  }, [value]);

  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <div className={`input-unit${error ? ' has-error' : ''}`}>
        <input
          id={id}
          className="input"
          type="text"
          inputMode={integer ? 'numeric' : 'decimal'}
          autoComplete="off"
          enterKeyHint="next"
          placeholder={placeholder}
          value={text}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            setText(e.target.value);
            const parsed = parseDecimal(e.target.value);
            lastSent.current = parsed;
            onChange(parsed);
          }}
        />
        <span className="input-unit-label" aria-hidden="true">
          {unit}
        </span>
      </div>
    </Field>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
}

export function TextField({ label, value, onChange, hint, error, placeholder, multiline, maxLength = 1000 }: TextFieldProps) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      {multiline ? (
        <textarea
          id={id}
          className="input textarea"
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={5}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          className="input"
          type="text"
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

interface ChoiceOption<T> {
  id: T;
  label: string;
  description?: string;
}

/** Große Auswahl-Karten untereinander (eine oder mehrere). */
export function ChoiceCards<T extends string>({
  options,
  selected,
  onToggle,
  multiple,
}: {
  options: ChoiceOption<T>[];
  selected: T[];
  onToggle: (id: T) => void;
  multiple?: boolean;
}) {
  return (
    <div className="choices" role={multiple ? undefined : 'radiogroup'}>
      {options.map((o) => {
        const isOn = selected.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            className="choice"
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={isOn}
            onClick={() => onToggle(o.id)}
          >
            <span className="choice-text">
              <span className="choice-label">{o.label}</span>
              {o.description && <span className="choice-desc">{o.description}</span>}
            </span>
            <span className={`choice-mark${multiple ? ' is-box' : ''}`} aria-hidden="true">
              {isOn && <Check size={18} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Kleine Auswahl-Knöpfe nebeneinander (z. B. Wochentage, Dauer). */
export function Chips<T extends string | number>({
  options,
  selected,
  onToggle,
  multiple,
  label,
  week,
}: {
  options: { id: T; label: string }[];
  selected: T[];
  onToggle: (id: T) => void;
  multiple?: boolean;
  label?: string;
  /** Sieben Wochentage in einer Reihe. */
  week?: boolean;
}) {
  return (
    <div className={week ? 'chips chips--week' : 'chips'} role={multiple ? undefined : 'radiogroup'} aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          className="chip"
          role={multiple ? 'checkbox' : 'radio'}
          aria-checked={selected.includes(o.id)}
          onClick={() => onToggle(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Große Zahl mit Minus/Plus. */
export function Stepper({
  value,
  min,
  max,
  onChange,
  unit,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  unit: string;
  label: string;
}) {
  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper-btn"
        aria-label={`${label}: weniger`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={28} strokeWidth={2.5} />
      </button>
      <p className="stepper-value" aria-live="polite">
        <span className="stepper-number num">{value}</span>
        <span className="stepper-unit">{unit}</span>
      </p>
      <button
        type="button"
        className="stepper-btn"
        aria-label={`${label}: mehr`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>
    </div>
  );
}

/** Hilfsfunktion: Element in Liste an-/ausschalten. */
export function toggleIn<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}
