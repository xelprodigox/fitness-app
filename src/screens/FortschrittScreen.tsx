import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Lightbulb } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { profileData } from '../db/db';
import { MEASURE_KEYS, CHECKIN_SCALES, type MeasureKey } from '../checkin/model';
import { valueSeries, changeSinceStart } from '../checkin/repo';
import { formatDate, formatDayKey } from '../lib/dates';
import { formatClock, formatPace } from '../lib/time';
import { formatDecimal } from '../profile/model';
import { useMotivation, type MotivationState } from '../motivation/hooks';
import { dayTime, insights, runSeries, scaleSeries, strengthExercises, strengthSeries, weeklyBuckets, weightSeries, type ScaleKey } from '../progress/stats';
import { Chips } from '../components/form';
import { BarChart, Legend, LineChart, ValueTable } from './progress/Charts';
import { signed, unitOf, valueLabel } from './checkin/CheckinDetail';

/*
 * Fortschritt: Kurven, Trainings-Statistik und Erkenntnisse in einfachen Sätzen.
 */

const kg = (v: number) => `${formatDecimal(v, 1)} kg`;
const cm = (v: number) => `${formatDecimal(v, 1)} cm`;

function Empty({ children }: { children: string }) {
  return <p className="section-text chart-empty">{children}</p>;
}

export function FortschrittScreen() {
  const m = useMotivation();
  return (
    <main className="screen">
      <h1 className="screen-title">Fortschritt</h1>
      <p className="screen-intro">Hier siehst du schwarz auf weiß, was sich verändert. Tipp auf ein Diagramm oder zieh den Finger seitlich darüber, um einzelne Werte zu sehen.</p>
      {m && (
        <>
          <Insights m={m} />
          <WeightSection m={m} />
          <MeasureSection m={m} />
          <TrainingSection m={m} />
          <StrengthSection m={m} />
          <RunSection m={m} />
          <ScaleSection m={m} />
        </>
      )}
      <section className="section" aria-labelledby="photos-title">
        <h2 id="photos-title" className="section-title">
          Fotos
        </h2>
        <p className="section-text">Start gegen heute – nebeneinander oder mit Schieberegler.</p>
        <div className="btn-row">
          <Link to="/fortschritt/fotos" className="btn btn-secondary btn-block">
            Fotos vergleichen
          </Link>
        </div>
      </section>
    </main>
  );
}

function Insights({ m }: { m: MotivationState }) {
  const { profile } = useApp();
  const list = useMemo(() => insights({ workouts: m.workouts, checkins: m.checkins, profile: profileData(profile), facts: m.facts }), [m, profile]);
  return (
    <section className="section section--tight" aria-labelledby="insights-title">
      <h2 id="insights-title" className="section-title">
        Erkenntnisse
      </h2>
      {list.length ? (
        <ul className="insights">
          {list.map((i) => (
            <li key={i.id} data-insight={i.id}>
              <Lightbulb size={20} className="insight-icon" aria-hidden="true" />
              <span>
                <span className="insight-text">{i.text}</span>
                {i.note && <span className="insight-note">{i.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>
          Noch zu wenig Daten für ehrliche Aussagen. Nach ein paar Wochen Training und Check-ins stehen hier Sätze wie „In den letzten 4
          Wochen: 11 von 12 geplanten Einheiten“ – aber nur, wenn deine Daten das hergeben.
        </Empty>
      )}
    </section>
  );
}

function WeightSection({ m }: { m: MotivationState }) {
  const { profile } = useApp();
  const start = profileData(profile).start;
  const { raw, trend } = useMemo(() => weightSeries(m.checkins, start), [m.checkins, start]);
  const change = changeSinceStart(trend);
  return (
    <section className="section" aria-labelledby="weight-title">
      <h2 id="weight-title" className="section-title">
        Gewicht
      </h2>
      {raw.length < 2 ? (
        <Empty>Trag beim Check-in (oder mit „Nur Gewicht eintragen“) dein Gewicht ein. Ab zwei Werten erscheint hier die Kurve.</Empty>
      ) : (
        <>
          <Legend
            items={[
              { kind: 'line', label: 'Durchschnitt (geglättet)' },
              { kind: 'raw', label: 'Gewogen' },
            ]}
          />
          <LineChart
            title="Gewicht"
            points={raw.map((p) => ({ t: dayTime(p.date), v: p.value }))}
            trend={trend.map((p) => ({ t: dayTime(p.date), v: p.value }))}
            format={kg}
            tick={(v) => formatDecimal(v, 1)}
          />
          {change && (
            <p className="chart-summary num">
              {signed(change.delta)} kg seit {formatDayKey(trend[0].date)} (Durchschnitt)
            </p>
          )}
          <p className="section-text chart-explain">
            Das Gewicht schwankt von Tag zu Tag, z. B. durch Wasser und Essen. Die Linie ist ein geglätteter Durchschnitt: Jeder neue
            Wert zieht sie nur ein Stück in seine Richtung. So siehst du den Trend statt der Tagesform.
          </p>
          <ValueTable head={['Datum', 'Gewogen']} rows={raw.map((p) => [formatDayKey(p.date), kg(p.value)])} />
        </>
      )}
    </section>
  );
}

function MeasureSection({ m }: { m: MotivationState }) {
  const { profile } = useApp();
  const start = profileData(profile).start;
  const available = MEASURE_KEYS.filter((k) => valueSeries(k, m.checkins, start).length > 0);
  const [key, setKey] = useState<MeasureKey>();
  const current = key && available.includes(key) ? key : available[0];
  const series = current ? valueSeries(current, m.checkins, start) : [];
  const change = changeSinceStart(series);
  return (
    <section className="section" aria-labelledby="measure-title">
      <h2 id="measure-title" className="section-title">
        Maße
      </h2>
      {!current ? (
        <Empty>Noch keine Maße eingetragen. Miss beim Check-in z. B. den Bauchumfang – dann siehst du hier, wie er sich verändert.</Empty>
      ) : (
        <>
          {available.length > 1 && <Chips label="Maß wählen" options={available.map((k) => ({ id: k, label: valueLabel(k) }))} selected={[current]} onToggle={setKey} />}
          {series.length < 2 ? (
            <Empty>{`${valueLabel(current)}: bisher ein Wert (${cm(series[0].value)}). Ab dem zweiten Wert erscheint die Kurve.`}</Empty>
          ) : (
            <>
              <LineChart title={valueLabel(current)} points={series.map((p) => ({ t: dayTime(p.date), v: p.value }))} format={cm} tick={(v) => formatDecimal(v, 1)} />
              {change && (
                <p className="chart-summary num">
                  {signed(change.delta)} {unitOf(current)} seit {formatDayKey(series[0].date)}
                </p>
              )}
            </>
          )}
          <ValueTable head={['Datum', valueLabel(current)]} rows={series.map((p) => [formatDayKey(p.date), cm(p.value)])} />
        </>
      )}
    </section>
  );
}

function ScaleSection({ m }: { m: MotivationState }) {
  const [key, setKey] = useState<ScaleKey>('mood');
  const series = scaleSeries(key, m.checkins);
  const scale = CHECKIN_SCALES.find((s) => s.key === key)!;
  const any = CHECKIN_SCALES.some((s) => scaleSeries(s.key, m.checkins).length > 0);
  return (
    <section className="section tone-feel" aria-labelledby="scale-title">
      <h2 id="scale-title" className="section-title">
        Gefühl, Energie, Schlaf
      </h2>
      {!any ? (
        <Empty>Beim Check-in bewertest du Gefühl, Energie und Schlaf von 1 bis 10. Hier siehst du dann den Verlauf.</Empty>
      ) : (
        <>
          <Chips label="Wert wählen" options={CHECKIN_SCALES.map((s) => ({ id: s.key, label: s.label }))} selected={[key]} onToggle={setKey} />
          {series.length < 2 ? (
            <Empty>{series.length ? `${scale.label}: bisher ein Wert (${series[0].value} von 10).` : `${scale.label}: noch kein Wert.`}</Empty>
          ) : (
            <>
              <LineChart
                title={scale.label}
                points={series.map((p) => ({ t: dayTime(p.date), v: p.value }))}
                format={(v) => `${v} von 10`}
                domain={[0, 10]}
                readoutNote={(i) => (series[i].value <= 3 ? scale.low : series[i].value >= 8 ? scale.high : undefined)}
              />
              <p className="section-text chart-explain">
                1 = {scale.low}, 10 = {scale.high}.
              </p>
            </>
          )}
          <ValueTable head={['Datum', scale.label]} rows={series.map((p) => [formatDayKey(p.date), `${p.value} von 10`])} />
        </>
      )}
    </section>
  );
}

function TrainingSection({ m }: { m: MotivationState }) {
  const { profile } = useApp();
  const data = profileData(profile);
  const [mode, setMode] = useState<'sessions' | 'volume'>('sessions');
  const weeks = useMemo(() => weeklyBuckets(m.workouts, m.exerciseOf), [m.workouts, m.exerciseOf]);
  const hasAny = weeks.some((w) => w.sessions > 0);
  const planned = data.sessionsPerWeek + data.fixedSessions.length;
  const label = (start: number, i: number) => (i === weeks.length - 1 ? 'Diese Woche (läuft noch)' : `Woche ab ${formatDate(start)}`);
  const short = (start: number) => {
    const d = new Date(start);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
  };
  const volume = (v: number) => `${v.toLocaleString('de-DE')} kg`;
  const avgSessions = (() => {
    const done = weeks.slice(0, -1);
    return done.length ? done.reduce((s, w) => s + w.sessions, 0) / done.length : 0;
  })();
  return (
    <section className="section tone-train" aria-labelledby="training-title">
      <h2 id="training-title" className="section-title">
        Training pro Woche
      </h2>
      {!hasAny ? (
        <Empty>Noch keine Einheit. Sobald du trainierst, siehst du hier jede Woche als Balken.</Empty>
      ) : (
        <>
          <Chips
            label="Anzeige wählen"
            options={[
              { id: 'sessions', label: 'Einheiten' },
              { id: 'volume', label: 'Bewegtes Gewicht' },
            ]}
            selected={[mode]}
            onToggle={setMode}
          />
          {mode === 'sessions' ? (
            <>
              <Legend items={[{ kind: 'dot', label: 'Einheiten' }, { kind: 'goal', label: `Plan: ${planned} pro Woche` }]} />
              <BarChart
                title="Einheiten pro Woche"
                bars={weeks.map((w, i) => ({ key: w.start, label: short(w.start), full: label(w.start, i), v: w.sessions }))}
                format={(v) => `${v} ${v === 1 ? 'Einheit' : 'Einheiten'}`}
                goal={planned}
                goalLabel={`Plan ${planned}`}
              />
              {weeks.length > 1 && <p className="chart-summary num">Im Schnitt {formatDecimal(Math.round(avgSessions * 10) / 10, 1)} Einheiten pro Woche (ohne diese Woche)</p>}
              <ValueTable head={['Woche', 'Einheiten']} rows={weeks.map((w, i) => [label(w.start, i), String(w.sessions)])} />
            </>
          ) : (
            <>
              <BarChart
                title="Bewegtes Gewicht pro Woche"
                bars={weeks.map((w, i) => ({ key: w.start, label: short(w.start), full: label(w.start, i), v: w.volumeKg }))}
                format={volume}
                tick={(v) => (v >= 10000 ? `${formatDecimal(v / 1000, 0)}k` : v.toLocaleString('de-DE'))}
              />
              <p className="section-text chart-explain">
                Bewegtes Gewicht = Gewicht × Wiederholungen aller abgehakten Sätze im Gym (ohne Körpergewichts-Übungen). Ein grobes Maß für
                die Trainingsmenge.
              </p>
              <ValueTable head={['Woche', 'Bewegtes Gewicht']} rows={weeks.map((w, i) => [label(w.start, i), volume(w.volumeKg)])} />
            </>
          )}
        </>
      )}
    </section>
  );
}

function StrengthSection({ m }: { m: MotivationState }) {
  const exercises = useMemo(() => strengthExercises(m.workouts, m.exerciseOf), [m.workouts, m.exerciseOf]);
  const [id, setId] = useState<string>();
  const [mode, setMode] = useState<'heaviest' | 'e1rm'>('heaviest');
  const current = exercises.find((e) => e.id === id) ?? exercises[0];
  const series = useMemo(() => (current ? strengthSeries(m.workouts, current.id) : []), [m.workouts, current]);
  const points = series
    .map((p) => ({ t: p.t, v: mode === 'heaviest' ? p.heaviestKg : p.e1rmKg }))
    .filter((p): p is { t: number; v: number } => p.v !== undefined);
  return (
    <section className="section tone-train" aria-labelledby="strength-title">
      <h2 id="strength-title" className="section-title">
        Kraft pro Übung
      </h2>
      {!current ? (
        <Empty>Sobald du eine Übung mit Gewicht in mindestens zwei Einheiten gemacht hast, siehst du hier, wie deine Kraft wächst.</Empty>
      ) : (
        <>
          <label className="field-label" htmlFor="strength-exercise">
            Übung
          </label>
          <select id="strength-exercise" className="input" value={current.id} onChange={(e) => setId(e.target.value)}>
            {exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.sessions}×)
              </option>
            ))}
          </select>
          <Chips
            label="Wert wählen"
            options={[
              { id: 'heaviest', label: 'Schwerstes Gewicht' },
              { id: 'e1rm', label: 'Geschätztes Maximum' },
            ]}
            selected={[mode]}
            onToggle={setMode}
          />
          {points.length ? (
            <LineChart key={`${current.id}-${mode}`} title={`${current.name}, ${mode === 'heaviest' ? 'schwerstes Gewicht' : 'geschätztes Maximum'}`} points={points} format={kg} tick={(v) => formatDecimal(v, 1)} />
          ) : (
            <Empty>Für das geschätzte Maximum braucht es Sätze mit 1 bis 12 Wiederholungen.</Empty>
          )}
          <p className="section-text chart-explain">
            {mode === 'heaviest'
              ? 'Pro Einheit das schwerste Gewicht, das du in einem abgehakten Satz bewegt hast.'
              : 'Geschätzt nach der Epley-Formel aus Gewicht und Wiederholungen (nur 1–12 Wiederholungen). Eine Schätzung, kein Test – aber gut, um Sätze mit unterschiedlich vielen Wiederholungen zu vergleichen.'}
          </p>
          <ValueTable head={['Datum', mode === 'heaviest' ? 'Schwerstes Gewicht' : 'Geschätztes Maximum']} rows={points.map((p) => [formatDate(p.t), kg(p.v)])} />
        </>
      )}
    </section>
  );
}

function RunSection({ m }: { m: MotivationState }) {
  const runs = useMemo(() => runSeries(m.workouts), [m.workouts]);
  const [mode, setMode] = useState<'pace' | 'distance'>('pace');
  return (
    <section className="section tone-train" aria-labelledby="run-title">
      <h2 id="run-title" className="section-title">
        Laufen
      </h2>
      {runs.length < 2 ? (
        <Empty>
          {runs.length
            ? `Bisher ein Lauf mit Strecke (${formatDecimal(runs[0].distanceKm, 1)} km, ${formatPace(runs[0].paceSec)}). Ab dem zweiten erscheint die Kurve.`
            : 'Trag bei deinen Läufen die Strecke ein – dann siehst du hier Tempo und Strecke im Verlauf.'}
        </Empty>
      ) : (
        <>
          <Chips
            label="Wert wählen"
            options={[
              { id: 'pace', label: 'Tempo' },
              { id: 'distance', label: 'Strecke' },
            ]}
            selected={[mode]}
            onToggle={setMode}
          />
          {mode === 'pace' ? (
            <>
              <LineChart
                key="pace"
                title="Lauftempo"
                points={runs.map((r) => ({ t: r.t, v: r.paceSec }))}
                format={(v) => formatPace(v)}
                tick={(v) => formatClock(v)}
                invert
                readoutNote={(i) => `${formatDecimal(runs[i].distanceKm, 1)} km in ${formatClock(runs[i].durationSec)}`}
              />
              <p className="section-text chart-explain">Minuten pro Kilometer. Weiter oben = schneller. Tempo hängt stark von der Strecke ab – vergleiche am besten ähnliche Läufe.</p>
            </>
          ) : (
            <LineChart
              key="distance"
              title="Laufstrecke"
              points={runs.map((r) => ({ t: r.t, v: r.distanceKm }))}
              format={(v) => `${formatDecimal(v, 1)} km`}
              tick={(v) => formatDecimal(v, 1)}
              readoutNote={(i) => formatPace(runs[i].paceSec)}
            />
          )}
          <ValueTable head={['Datum', 'Strecke · Tempo']} rows={runs.map((r) => [formatDate(r.t), `${formatDecimal(r.distanceKm, 1)} km · ${formatPace(r.paceSec)}`])} />
        </>
      )}
    </section>
  );
}
