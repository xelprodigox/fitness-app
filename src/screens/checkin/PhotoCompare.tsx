import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft } from 'lucide-react';
import { db } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { useObjectUrl } from '../../checkin/image';
import { PHOTO_VIEWS, type Photo, type PhotoView } from '../../checkin/model';
import { photosOfView } from '../../checkin/repo';
import { daysUntil, formatDayKey } from '../../lib/dates';

/*
 * Fotos vergleichen: zwei beliebige Tage nebeneinander oder übereinander mit Schieberegler.
 * Standard: erstes Foto (Start) gegen das neueste.
 */

type Mode = 'nebeneinander' | 'regler';

/** "6 Wochen dazwischen" */
function gapText(a: string, b: string): string {
  const days = Math.abs(daysUntil(b, new Date(`${a}T12:00:00`)) ?? 0);
  if (days === 0) return 'am selben Tag';
  if (days < 14) return `${days} ${days === 1 ? 'Tag' : 'Tage'} dazwischen`;
  if (days < 70) return `${Math.round(days / 7)} Wochen dazwischen`;
  return `${Math.round(days / 30.4)} Monate dazwischen`;
}

function photoLabel(p: Photo, index: number): string {
  return `${formatDayKey(p.date)}${index === 0 ? ' (Start)' : ''}`;
}

export function PhotoCompare() {
  const { profileId } = useApp();
  const [view, setView] = useState<PhotoView>('vorne');
  const [mode, setMode] = useState<Mode>('regler');
  const [beforeId, setBeforeId] = useState<string>();
  const [afterId, setAfterId] = useState<string>();
  const [pos, setPos] = useState(50);

  const photos = useLiveQuery(() => photosOfView(db, profileId, view), [profileId, view]);
  const counts = useLiveQuery(async () => {
    const out: Partial<Record<PhotoView, number>> = {};
    for (const v of PHOTO_VIEWS) out[v.id] = (await photosOfView(db, profileId, v.id)).length;
    return out;
  }, [profileId]);

  // Beim Wechsel der Ansicht: wieder Start gegen neuestes.
  useEffect(() => {
    if (!photos?.length) return;
    setBeforeId(photos[0].id);
    setAfterId(photos[photos.length - 1].id);
  }, [photos?.length, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const before = photos?.find((p) => p.id === beforeId) ?? photos?.[0];
  const after = photos?.find((p) => p.id === afterId) ?? photos?.[photos.length - 1];
  const beforeUrl = useObjectUrl(before?.image);
  const afterUrl = useObjectUrl(after?.image);

  return (
    <main className="screen">
      <Link to="/fortschritt" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Fortschritt
      </Link>
      <h1 className="screen-title">Fotos vergleichen</h1>

      <div className="segments" role="radiogroup" aria-label="Ansicht">
        {PHOTO_VIEWS.map((v) => (
          <button key={v.id} type="button" role="radio" className="segment" aria-checked={view === v.id} onClick={() => setView(v.id)}>
            {v.label}
            {counts?.[v.id] ? ` (${counts[v.id]})` : ''}
          </button>
        ))}
      </div>

      {photos && photos.length === 0 && (
        <div className="section section--tight">
          <p className="section-text">Noch kein Foto von dieser Seite. Fotos machst du beim Check-in.</p>
          <div className="btn-row">
            <Link to="/checkin/neu" className="btn btn-primary btn-block">
              Check-in mit Fotos
            </Link>
          </div>
        </div>
      )}

      {photos && photos.length === 1 && before && beforeUrl && (
        <div className="section section--tight">
          <img className="compare-single" src={beforeUrl} alt={`Foto vom ${formatDayKey(before.date)}`} />
          <p className="section-text">Erst ein Foto ({formatDayKey(before.date)}). Ab dem nächsten Check-in kannst du vergleichen.</p>
        </div>
      )}

      {photos && photos.length > 1 && before && after && (
        <>
          <div className="compare-pick">
            <label className="field-label" htmlFor="cmp-before">
              Vorher
            </label>
            <select id="cmp-before" className="input" value={before.id} onChange={(e) => setBeforeId(e.target.value)}>
              {photos.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {photoLabel(p, i)}
                </option>
              ))}
            </select>
            <label className="field-label" htmlFor="cmp-after">
              Nachher
            </label>
            <select id="cmp-after" className="input" value={after.id} onChange={(e) => setAfterId(e.target.value)}>
              {photos.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {photoLabel(p, i)}
                </option>
              ))}
            </select>
          </div>
          <p className="section-text compare-gap">{gapText(before.date, after.date)}</p>

          <div className="segments" role="radiogroup" aria-label="Darstellung">
            <button type="button" role="radio" className="segment" aria-checked={mode === 'regler'} onClick={() => setMode('regler')}>
              Schieberegler
            </button>
            <button type="button" role="radio" className="segment" aria-checked={mode === 'nebeneinander'} onClick={() => setMode('nebeneinander')}>
              Nebeneinander
            </button>
          </div>

          {mode === 'nebeneinander' ? (
            <div className="compare-side">
              {[before, after].map((p, i) => (
                <figure key={i}>
                  {(i === 0 ? beforeUrl : afterUrl) && <img src={i === 0 ? beforeUrl : afterUrl} alt={`Foto ${i === 0 ? 'vorher' : 'nachher'} vom ${formatDayKey(p.date)}`} />}
                  <figcaption className="num">{formatDayKey(p.date)}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="compare-slider" style={{ aspectRatio: `${before.width} / ${before.height}` }}>
              {beforeUrl && <img src={beforeUrl} alt={`Foto vorher vom ${formatDayKey(before.date)}`} />}
              {afterUrl && (
                <img src={afterUrl} alt={`Foto nachher vom ${formatDayKey(after.date)}`} className="compare-after" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
              )}
              <span className="compare-line" style={{ left: `${pos}%` }} aria-hidden="true" />
              <span className="compare-tag compare-tag--left num">{formatDayKey(before.date)}</span>
              <span className="compare-tag compare-tag--right num">{formatDayKey(after.date)}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={pos}
                aria-label="Schieberegler: links vorher, rechts nachher"
                onChange={(e) => setPos(Number(e.target.value))}
              />
            </div>
          )}
          <p className="section-text compare-help">
            {mode === 'regler' ? 'Zieh den Regler nach links und rechts. Links siehst du vorher, rechts nachher.' : 'Links vorher, rechts nachher.'}
          </p>
        </>
      )}
    </main>
  );
}
