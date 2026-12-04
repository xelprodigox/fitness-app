import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Image as ImageIcon } from 'lucide-react';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { Chips, Group, NumberField, Stepper } from '../components/form';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatDayKey, formatWeekday, parseDayKey, toDayKey } from '../lib/dates';
import { formatDecimal, RANGES, WEEKDAYS, type Weekday } from '../profile/model';
import { useCheckinStatus } from '../checkin/hooks';
import { addQuickWeight, listCheckins } from '../checkin/repo';
import { describeSchedule, scheduleOf } from '../checkin/schedule';
import type { Checkin } from '../checkin/model';

/*
 * Check-in-Tab: Was ist fällig, Rhythmus einstellen, alle bisherigen Check-ins.
 */

function dayWithWeekday(key: string): string {
  const d = parseDayKey(key);
  return d ? `${formatWeekday(d)}, ${formatDayKey(key)}` : key;
}

function summary(c: Checkin, photoCount: number): string {
  const parts: string[] = [];
  if (c.weightKg !== undefined) parts.push(`${formatDecimal(c.weightKg)} kg`);
  if (c.waistCm !== undefined) parts.push(`Bauch ${formatDecimal(c.waistCm)} cm`);
  if (photoCount) parts.push(`${photoCount} ${photoCount === 1 ? 'Foto' : 'Fotos'}`);
  if (!parts.length && c.mood !== undefined) parts.push(`Gefühl ${c.mood}`);
  return parts.join(' · ') || 'Notiz';
}

/** Hinweis "Check-in fällig" bzw. "Nächster Check-in" (auch auf Heute). */
export function CheckinStatusCard({ compact }: { compact?: boolean }) {
  const status = useCheckinStatus();
  if (!status) return null;
  if (status.due) {
    return (
      <div className="notice checkin-due">
        <p className="notice-title">{status.first ? 'Start-Check-in' : 'Check-in fällig'}</p>
        <p className="notice-text">
          {status.first
            ? 'Halte fest, wo du startest: Gewicht, Maße und Fotos von vorne, von der Seite und vom Rücken. Dauert 5 Minuten.'
            : status.overdueDays > 0
              ? `Seit ${dayWithWeekday(status.dueDay!)}. Gewicht, Maße, Gefühl und Fotos – dauert 5 Minuten.`
              : 'Heute ist Check-in-Tag. Gewicht, Maße, Gefühl und Fotos – dauert 5 Minuten.'}
        </p>
        <div className="btn-row">
          <Link to="/checkin/neu" className="btn btn-primary">
            {status.first ? 'Start-Check-in machen' : 'Check-in starten'}
          </Link>
        </div>
      </div>
    );
  }
  return (
    <p className={compact ? 'section-text' : 'checkin-next'}>
      Nächster Check-in: <strong>{dayWithWeekday(status.nextDay)}</strong>
    </p>
  );
}

export function CheckinScreen() {
  const { profileId, settings } = useApp();
  const status = useCheckinStatus();
  const schedule = scheduleOf(settings);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickKg, setQuickKg] = useState<number | undefined>();
  const [quickError, setQuickError] = useState<string>();

  const list = useLiveQuery(async () => {
    const checkins = await listCheckins(db, profileId, true);
    const photos = await db.photos.where('[profileId+view+date]').between([profileId, '', ''], [profileId, '￿', '￿']).toArray();
    const counts = new Map<string, number>();
    for (const p of photos) if (p.checkinId) counts.set(p.checkinId, (counts.get(p.checkinId) ?? 0) + 1);
    return { checkins, counts, photoCount: photos.length };
  }, [profileId]);

  const setSchedule = (patch: Partial<{ checkinRhythm: 'woche' | 'monat'; checkinWeekday: Weekday; checkinMonthDay: number }>) =>
    void db.settings.update(profileId, patch);

  const saveQuick = async () => {
    const r = RANGES.weightKg;
    if (quickKg === undefined || Number.isNaN(quickKg) || quickKg < r.min || quickKg > r.max) {
      setQuickError(`Bitte ein Gewicht zwischen ${r.min} und ${r.max} kg eingeben.`);
      return;
    }
    await addQuickWeight(db, profileId, toDayKey(Date.now()), quickKg);
    setQuickOpen(false);
    setQuickKg(undefined);
  };

  return (
    <main className="screen">
      <h1 className="screen-title">Check-in</h1>
      <p className="screen-intro">Regelmäßig festhalten, wo du stehst. Zahlen und Fotos zeigen, was der Spiegel übersieht.</p>

      <section className="section section--tight" aria-label="Status">
        <CheckinStatusCard />
        {status && !status.due && (
          <div className="btn-row">
            <Link to="/checkin/neu" className="btn btn-secondary btn-block">
              Jetzt eintragen
            </Link>
          </div>
        )}
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-quiet btn-block"
            onClick={() => {
              setQuickError(undefined);
              setQuickOpen(true);
            }}
          >
            Nur Gewicht eintragen
          </button>
        </div>
      </section>

      <section className="section" aria-labelledby="rhythm-title">
        <h2 id="rhythm-title" className="section-title">
          Rhythmus
        </h2>
        <p className="section-text">{describeSchedule(schedule)}. Ist ein Check-in fällig, siehst du es beim Öffnen der App.</p>
        <div className="segments" role="radiogroup" aria-label="Rhythmus">
          <button type="button" role="radio" className="segment" aria-checked={schedule.rhythm === 'woche'} onClick={() => setSchedule({ checkinRhythm: 'woche' })}>
            Wöchentlich
          </button>
          <button type="button" role="radio" className="segment" aria-checked={schedule.rhythm === 'monat'} onClick={() => setSchedule({ checkinRhythm: 'monat' })}>
            Monatlich
          </button>
        </div>
        {schedule.rhythm === 'woche' ? (
          <Group label="An welchem Tag?">
            <Chips
              label="Wochentag"
              week
              options={WEEKDAYS.map((d) => ({ id: d.id, label: d.short }))}
              selected={[schedule.weekday]}
              onToggle={(checkinWeekday) => setSchedule({ checkinWeekday })}
            />
          </Group>
        ) : (
          <Group label="An welchem Tag im Monat?" hint="Höchstens der 28., den gibt es in jedem Monat.">
            <Stepper label="Tag im Monat" unit=". des Monats" min={1} max={28} value={schedule.monthDay} onChange={(checkinMonthDay) => setSchedule({ checkinMonthDay })} />
          </Group>
        )}
      </section>

      <section className="section" aria-labelledby="ci-list-title">
        <h2 id="ci-list-title" className="section-title">
          Bisher
        </h2>
        {list && list.photoCount > 0 && (
          <div className="btn-row">
            <Link to="/fortschritt/fotos" className="btn btn-secondary btn-block">
              <ImageIcon size={20} aria-hidden="true" /> Fotos vergleichen
            </Link>
          </div>
        )}
        {list && list.checkins.length === 0 && <p className="section-text">Noch kein Check-in. Dein erster ist der wichtigste: der Start.</p>}
        {list && list.checkins.length > 0 && (
          <ul className="rows">
            {list.checkins.map((c) => (
              <li key={c.id}>
                <Link to={`/checkin/${c.id}`} className="row checkin-row">
                  <span>
                    <span className="row-label num">{formatDayKey(c.date)}</span>
                    <span className="row-sub num">{c.quick ? `Nur Gewicht · ${formatDecimal(c.weightKg)} kg` : summary(c, list.counts.get(c.id) ?? 0)}</span>
                  </span>
                  <ChevronRight size={20} className="row-chevron" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={quickOpen}
        title="Gewicht eintragen"
        confirmLabel="Speichern"
        onConfirm={() => void saveQuick()}
        onCancel={() => setQuickOpen(false)}
      >
        <p className="dialog-text">Für zwischendurch. Zählt in der Gewichtskurve, ersetzt aber keinen Check-in.</p>
        <NumberField label="Gewicht heute" unit="kg" value={quickKg} onChange={setQuickKg} error={quickError} />
      </ConfirmDialog>
    </main>
  );
}
