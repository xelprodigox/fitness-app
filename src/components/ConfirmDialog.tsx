import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** Beschriftung des Abbrechen-Knopfs. */
  cancelLabel?: string;
  /** Gefährliche Aktion: roter Knopf. */
  danger?: boolean;
  /** Wenn gesetzt, muss genau dieses Wort eingetippt werden, bevor der Knopf aktiv wird. */
  requireText?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Bestätigungs-Fenster (nutzt das eingebaute <dialog> des Browsers). */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = 'Abbrechen', danger, requireText, busy, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState('');
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setTyped('');
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const blocked = busy || (requireText !== undefined && typed.trim().toUpperCase() !== requireText.toUpperCase());

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id={titleId} className="dialog-title">
        {title}
      </h2>
      {children}
      {requireText && (
        <label>
          <span className="visually-hidden">Zur Bestätigung „{requireText}“ eintippen</span>
          <input
            className="input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={requireText}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
      )}
      <div className="btn-row">
        <button className="btn btn-secondary btn-block" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button className={`btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={blocked}>
          {busy ? 'Einen Moment …' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
