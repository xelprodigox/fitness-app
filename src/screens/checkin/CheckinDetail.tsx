import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft } from 'lucide-react';
import { db, profileData } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDayKey, parseDayKey, formatWeekday } from '../../lib/dates';
import { formatDecimal, MEASUREMENTS } from '../../profile/model';
import { CHECKIN_SCALES, PHOTO_VIEWS, scaleWord, type Photo } from '../../checkin/model';
import { deleteCheckin, listCheckins, photosOfCheckin, round1, valueBefore, valueSeries, VALUE_KEYS, type ValueKey } from '../../checkin/repo';
import { PhotoViewer, Thumb, viewLabel } from './PhotoParts';
import { Quote } from '../motivation/Motivation';

/*
 * Ein Check-in im Detail: Werte mit Veränderung zum letzten Mal und zum Start, Fotos, Ändern, Löschen.
 */

export function valueLabel(key: ValueKey): string {
  return key === 'weightKg' ? 'Gewicht' : (MEASUREMENTS.find((m) => m.key === key)?.label ?? key);
}

export function unitOf(key: ValueKey): string {
  return key === 'weightKg' ? 'kg' : 'cm';
}

/** "−0,5" / "+1" / "±0" */
export function signed(n: number): string {
  if (n === 0) return '±0';
  return `${n > 0 ? '+' : '−'}${formatDecimal(Math.abs(n))}`;
}

export function CheckinDetail() {
  const { id } = useParams();
  const { profileId, profile } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as { saved?: boolean; first?: boolean };
  const [viewing, setViewing] = useState<Photo | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const data = useLiveQuery(async () => {
    const checkin = id ? await db.checkins.get(id) : undefined;
    if (!checkin) return null;
    const [photos, all] = await Promise.all([photosOfCheckin(db, checkin.id), listCheckins(db, profileId, true)]);
    return { checkin, photos, all };
  }, [id, profileId]);

  if (data === undefined) return null;
  if (data === null)
    return (
      <main className="screen">
        <Link to="/checkin" className="back-link">
          <ChevronLeft size={22} aria-hidden="true" /> Check-in
        </Link>
        <p className="screen-intro">Diesen Check-in gibt es nicht mehr.</p>
      </main>
    );

  const { checkin, photos, all } = data;
  const start = profileData(profile).start;
  const day = parseDayKey(checkin.date);
  const others = all.filter((c) => c.id !== checkin.id);

  const rows = VALUE_KEYS.filter((k) => checkin[k] !== undefined).map((key) => {
    const value = checkin[key]!;
    const series = valueSeries(key, others, start);
    const before = valueBefore(series, checkin.date) ?? valueBefore(series, `${checkin.date}~`);
    const first = series.find((s) => s.date <= checkin.date);
    const parts: string[] = [];
    if (before && first && before.date === first.date) parts.push(`${signed(round1(value - before.value))} seit dem Start (${formatDayKey(before.date)})`);
    else {
      if (before) parts.push(`${signed(round1(value - before.value))} seit ${formatDayKey(before.date)}`);
      if (first && first.date !== before?.date) parts.push(`${signed(round1(value - first.value))} seit dem Start`);
    }
    return { key, value, sub: parts.join(' · ') };
  });
  const scales = CHECKIN_SCALES.filter((s) => checkin[s.key] !== undefined);
  const sortedPhotos = PHOTO_VIEWS.map((v) => photos.find((p) => p.view === v.id)).filter((p): p is Photo => !!p);

  if (viewing) return <PhotoViewer photo={viewing} onClose={() => setViewing(null)} />;

  return (
    <main className="screen">
      <Link to="/checkin" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Check-in
      </Link>
      <h1 className="screen-title">{checkin.quick ? 'Gewicht' : state.first ? 'Start-Check-in' : 'Check-in'}</h1>
      <p className="detail-when">{day ? `${formatWeekday(day)}, ${formatDayKey(checkin.date)}` : checkin.date}</p>

      {state.saved && (
        <div className="notice" role="status">
          <p className="notice-title">{state.first ? 'Dein Start ist festgehalten.' : 'Gespeichert.'}</p>
          {!checkin.quick && <Quote situation="checkin" className="notice-text notice-quote" />}
        </div>
      )}

      {rows.length > 0 && (
        <ul className="ci-values">
          {rows.map((r) => (
            <li key={r.key}>
              <span className="ci-label">{valueLabel(r.key)}</span>
              <span className="ci-value num">
                {formatDecimal(r.value)} <small>{unitOf(r.key)}</small>
              </span>
              {r.sub && <span className="ci-sub num">{r.sub}</span>}
            </li>
          ))}
        </ul>
      )}

      {scales.length > 0 && (
        <dl className="stats">
          {scales.map((s) => (
            <div key={s.key}>
              <dt>{s.label}</dt>
              <dd className="num">
                {checkin[s.key]} <small>{scaleWord(checkin[s.key]!, s.low, s.high)}</small>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {checkin.note && <p className="detail-note">{checkin.note}</p>}

      {sortedPhotos.length > 0 && (
        <section className="section section--tight" aria-labelledby="ci-photos-title">
          <h2 id="ci-photos-title" className="section-title">
            Fotos
          </h2>
          <div className="photo-grid">
            {sortedPhotos.map((p) => (
              <button key={p.id} type="button" className="photo-grid-item" onClick={() => setViewing(p)}>
                <Thumb blob={p.thumb} alt={`Foto ${viewLabel(p.view)}`} className="photo-grid-img" />
                <span>{viewLabel(p.view)}</span>
              </button>
            ))}
          </div>
          <div className="btn-row">
            <Link to="/fortschritt/fotos" className="btn btn-secondary btn-block">
              Fotos vergleichen
            </Link>
          </div>
        </section>
      )}

      <div className="btn-row section">
        {!checkin.quick && (
          <Link to={`/checkin/${checkin.id}/bearbeiten`} className="btn btn-secondary btn-block">
            Bearbeiten
          </Link>
        )}
        <button type="button" className="btn btn-danger btn-block" onClick={() => setConfirmDelete(true)}>
          {checkin.quick ? 'Eintrag löschen' : 'Check-in löschen'}
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={checkin.quick ? 'Eintrag löschen?' : 'Check-in löschen?'}
        confirmLabel="Löschen"
        danger
        onConfirm={() => {
          setConfirmDelete(false);
          void deleteCheckin(db, checkin.id).then(() => navigate('/checkin', { replace: true }));
        }}
        onCancel={() => setConfirmDelete(false)}
      >
        <p className="dialog-text">
          {photos.length > 0 ? `Die Werte und ${photos.length === 1 ? 'das Foto' : `alle ${photos.length} Fotos`} werden gelöscht.` : 'Die Werte werden gelöscht.'} Das
          geht nur mit einem Backup wieder rückgängig.
        </p>
      </ConfirmDialog>
    </main>
  );
}
