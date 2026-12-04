import { useState } from 'react';
import { Camera as CameraIcon, Share, Trash2, X } from 'lucide-react';
import { useObjectUrl } from '../../checkin/image';
import { PHOTO_VIEWS, type Photo, type PhotoView } from '../../checkin/model';
import { formatDayKey } from '../../lib/dates';
import { deliverFile } from '../../lib/share';

/*
 * Bausteine für Fotos: Vorschaubild, Platz im Check-in-Formular, Großansicht mit "Teilen".
 */

export function viewLabel(view: PhotoView): string {
  return PHOTO_VIEWS.find((v) => v.id === view)?.label ?? view;
}

/** Kleines Vorschaubild aus einem Blob. */
export function Thumb({ blob, alt, className = 'thumb' }: { blob: Blob | undefined; alt: string; className?: string }) {
  const url = useObjectUrl(blob);
  return url ? <img className={className} src={url} alt={alt} /> : <span className={`${className} thumb--empty`} aria-hidden="true" />;
}

/** Ein Foto-Platz im Check-in-Formular (vorne, Seite, Rücken). */
export function PhotoSlot({
  view,
  thumb,
  onTake,
  onRemove,
}: {
  view: PhotoView;
  thumb: Blob | undefined;
  onTake: () => void;
  onRemove: () => void;
}) {
  const label = viewLabel(view);
  return (
    <div className="photo-slot">
      <button type="button" className="photo-slot-btn" onClick={onTake} aria-label={thumb ? `Foto ${label} neu aufnehmen` : `Foto ${label} aufnehmen`}>
        {thumb ? (
          <Thumb blob={thumb} alt={`Foto ${label}`} className="photo-slot-img" />
        ) : (
          <span className="photo-slot-empty">
            <CameraIcon size={28} aria-hidden="true" />
          </span>
        )}
      </button>
      <p className="photo-slot-label">{label}</p>
      {thumb && (
        <button type="button" className="photo-slot-remove" onClick={onRemove} aria-label={`Foto ${label} entfernen`}>
          <Trash2 size={16} aria-hidden="true" /> Entfernen
        </button>
      )}
    </div>
  );
}

/** Großansicht eines Fotos. "Teilen" ist der einzige Weg, auf dem ein Foto die App verlässt – und nur, wenn du es antippst. */
export function PhotoViewer({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const url = useObjectUrl(photo.image);
  const [msg, setMsg] = useState<string | null>(null);
  const label = viewLabel(photo.view);

  const share = async () => {
    const file = new File([photo.image], `keepgoing-${photo.view}-${photo.date}.jpg`, { type: 'image/jpeg' });
    const result = await deliverFile(file);
    if (result === 'downloaded') setMsg('Foto gespeichert.');
  };

  return (
    <div className="photo-viewer" role="dialog" aria-modal="true" aria-label={`Foto ${label}`}>
      <div className="cam-top">
        <button type="button" className="cam-icon" aria-label="Schließen" onClick={onClose}>
          <X size={26} />
        </button>
        <p className="cam-title">
          {label} · {formatDayKey(photo.date)}
        </p>
        <span className="cam-icon" aria-hidden="true" />
      </div>
      <div className="cam-stage">{url && <img className="cam-media" src={url} alt={`Foto ${label} vom ${formatDayKey(photo.date)}`} />}</div>
      <div className="cam-bottom">
        <p className="cam-hint">Das Foto bleibt in der App. Nur wenn du hier auf „Teilen“ tippst, gibst du es bewusst heraus.</p>
        <div className="cam-actions">
          <button type="button" className="btn btn-secondary" onClick={() => void share()}>
            <Share size={20} aria-hidden="true" /> Teilen / Sichern
          </button>
        </div>
        {msg && <p className="cam-hint">{msg}</p>}
      </div>
    </div>
  );
}
