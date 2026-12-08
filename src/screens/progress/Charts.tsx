import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { formatDate } from '../../lib/dates';
import { niceTicks } from '../../progress/ticks';

/*
 * Eigene, schlanke Diagramme als SVG (keine Fremd-Bibliothek, funktionieren offline).
 * - Linie: Verlauf über die Zeit. Antippen oder mit dem Finger seitlich ziehen zeigt einzelne Werte.
 * - Balken: ein Wert pro Woche.
 * Unter jedem Diagramm lassen sich alle Werte als Liste aufklappen.
 */

const H = 200;
const PAD = { top: 12, right: 12, bottom: 26, left: 40 };

/** Breite des Elements (passt sich an Drehen/Größe an). */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    setWidth(Math.round(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

const shortDate = (t: number, withYear: boolean) => {
  const d = new Date(t);
  const s = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
  return withYear ? `${s}${String(d.getFullYear()).slice(2)}` : s;
};

/** Gemeinsame Bedienung: antippen/ziehen und Pfeiltasten wählen einen Wert. */
function usePicker(n: number) {
  const [active, setActive] = useState<number | null>(null);
  const index = active === null || active >= n ? n - 1 : active;
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') setActive(Math.max(0, index - 1));
    else if (e.key === 'ArrowRight') setActive(Math.min(n - 1, index + 1));
    else return;
    e.preventDefault();
  };
  return { index, setActive, onKeyDown };
}

export interface LinePoint {
  t: number;
  v: number;
}

export function LineChart({
  title,
  points,
  trend,
  format,
  tick = (v) => String(v),
  domain,
  invert,
  readoutNote,
}: {
  title: string;
  points: LinePoint[];
  /** Geglättete Linie (gleiche Zeitpunkte wie `points`). Dann sind die Punkte zurückhaltend. */
  trend?: LinePoint[];
  format: (v: number) => string;
  tick?: (v: number) => string;
  domain?: [number, number];
  /** Kleiner Wert oben (z. B. Lauftempo: oben = schneller). */
  invert?: boolean;
  readoutNote?: (i: number) => string | undefined;
}) {
  const [ref, width] = useWidth();
  const { index, setActive, onKeyDown } = usePicker(points.length);
  if (!points.length) return null;

  const all = [...points, ...(trend ?? [])].map((p) => p.v);
  const ticks = domain ? niceTicks(domain[0], domain[1], 3, true) : niceTicks(Math.min(...all), Math.max(...all), 3);
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  const plotW = Math.max(10, width - PAD.left - PAD.right);
  const plotH = H - PAD.top - PAD.bottom;
  const x = (t: number) => (t1 === t0 ? PAD.left + plotW / 2 : PAD.left + ((t - t0) / (t1 - t0)) * plotW);
  const y = (v: number) => {
    const f = (v - lo) / (hi - lo || 1);
    return PAD.top + (invert ? f : 1 - f) * plotH;
  };
  const path = (ps: LinePoint[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  /** Zarte Fläche unter der Linie bis zur Grundlinie. */
  const area = (ps: LinePoint[]) => `${path(ps)}L${x(ps[ps.length - 1].t).toFixed(1)},${PAD.top + plotH}L${x(ps[0].t).toFixed(1)},${PAD.top + plotH}Z`;
  const withYear = new Date(t0).getFullYear() !== new Date(t1).getFullYear();
  const active = points[index];
  const activeTrend = trend?.[index];

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(points[i].t) - px) < Math.abs(x(points[best].t) - px)) best = i;
    setActive(best);
  };

  return (
    <div className="chart" ref={ref}>
      <p className="chart-readout" aria-live="polite">
        <span className="chart-readout-value num">{trend && activeTrend ? format(activeTrend.v) : format(active.v)}</span>
        <span className="chart-readout-sub">
          {formatDate(active.t)}
          {trend && activeTrend ? ` · gewogen ${format(active.v)}` : ''}
          {readoutNote?.(index) ? ` · ${readoutNote(index)}` : ''}
        </span>
      </p>
      {width > 0 && (
        <svg
          className="chart-svg"
          width={width}
          height={H}
          role="img"
          aria-label={`${title}: ${points.length} Werte vom ${formatDate(t0)} bis ${formatDate(t1)}. Mit den Pfeiltasten einzelne Werte wählen.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={pick}
          onPointerMove={(e) => (e.pointerType !== 'mouse' || e.buttons ? pick(e) : undefined)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line className="chart-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} />
              <text className="chart-tick" x={PAD.left - 8} y={y(v)} dy="0.35em" textAnchor="end">
                {tick(v)}
              </text>
            </g>
          ))}
          <text className="chart-tick" x={x(t0)} y={H - 6} textAnchor={t1 === t0 ? 'middle' : 'start'}>
            {shortDate(t0, withYear)}
          </text>
          {t1 !== t0 && (
            <text className="chart-tick" x={x(t1)} y={H - 6} textAnchor="end">
              {shortDate(t1, withYear)}
            </text>
          )}
          <line className="chart-cursor" x1={x(active.t)} x2={x(active.t)} y1={PAD.top} y2={H - PAD.bottom} />
          {trend ? (
            <>
              {points.map((p) => (
                <circle key={p.t} className="chart-dot chart-dot--raw" cx={x(p.t)} cy={y(p.v)} r={4} />
              ))}
              {trend.length > 1 && <path className="chart-area" d={area(trend)} />}
              {trend.length > 1 && <path className="chart-line" d={path(trend)} />}
              {activeTrend && <circle className="chart-dot chart-dot--active" cx={x(activeTrend.t)} cy={y(activeTrend.v)} r={6} />}
            </>
          ) : (
            <>
              {points.length > 1 && !invert && <path className="chart-area" d={area(points)} />}
              {points.length > 1 && <path className="chart-line" d={path(points)} />}
              {points.length <= 40 && points.map((p) => <circle key={p.t} className="chart-dot" cx={x(p.t)} cy={y(p.v)} r={4} />)}
              <circle className="chart-dot chart-dot--active" cx={x(active.t)} cy={y(active.v)} r={6} />
            </>
          )}
        </svg>
      )}
    </div>
  );
}

export interface Bar {
  key: string | number;
  /** Kurz für die Achse, z. B. "03.11." */
  label: string;
  /** Lang für die Anzeige, z. B. "Woche ab 03.11.2026" */
  full: string;
  v: number;
}

export function BarChart({
  title,
  bars,
  format,
  tick = (v) => String(v),
  goal,
  goalLabel,
}: {
  title: string;
  bars: Bar[];
  format: (v: number) => string;
  tick?: (v: number) => string;
  goal?: number;
  goalLabel?: string;
}) {
  const [ref, width] = useWidth();
  const { index, setActive, onKeyDown } = usePicker(bars.length);
  if (!bars.length) return null;

  const max = Math.max(1, goal ?? 0, ...bars.map((b) => b.v));
  const ticks = niceTicks(0, max, 3);
  const hi = ticks[ticks.length - 1];
  const plotW = Math.max(10, width - PAD.left - PAD.right);
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / bars.length;
  const bw = Math.min(24, slot * 0.62);
  const y = (v: number) => PAD.top + (1 - v / hi) * plotH;
  const base = y(0);
  const every = Math.ceil(bars.length / 6);
  const active = bars[index];

  /** Balken mit runder Oberkante (4 px), unten gerade. */
  const barPath = (cx: number, v: number) => {
    const top = y(v);
    const r = Math.min(4, bw / 2, base - top);
    const l = cx - bw / 2;
    return `M${l},${base}V${top + r}Q${l},${top} ${l + r},${top}H${l + bw - r}Q${l + bw},${top} ${l + bw},${top + r}V${base}Z`;
  };

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left;
    setActive(Math.max(0, Math.min(bars.length - 1, Math.floor(px / slot))));
  };

  return (
    <div className="chart" ref={ref}>
      <p className="chart-readout" aria-live="polite">
        <span className="chart-readout-value num">{format(active.v)}</span>
        <span className="chart-readout-sub">{active.full}</span>
      </p>
      {width > 0 && (
        <svg
          className="chart-svg"
          width={width}
          height={H}
          role="img"
          aria-label={`${title}: ${bars.length} Wochen. Mit den Pfeiltasten einzelne Wochen wählen.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={pick}
          onPointerMove={(e) => (e.pointerType !== 'mouse' || e.buttons ? pick(e) : undefined)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line className="chart-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} />
              <text className="chart-tick" x={PAD.left - 8} y={y(v)} dy="0.35em" textAnchor="end">
                {tick(v)}
              </text>
            </g>
          ))}
          {bars.map((b, i) => {
            const cx = PAD.left + slot * (i + 0.5);
            return (
              <g key={b.key}>
                {b.v > 0 && <path className={i === index ? 'chart-bar is-active' : 'chart-bar'} d={barPath(cx, b.v)} />}
                {(bars.length - 1 - i) % every === 0 && (
                  <text className={i === index ? 'chart-tick is-active' : 'chart-tick'} x={cx} y={H - 6} textAnchor="middle">
                    {b.label}
                  </text>
                )}
              </g>
            );
          })}
          {goal !== undefined && goal > 0 && (
            <g>
              <line className="chart-goal" x1={PAD.left} x2={width - PAD.right} y1={y(goal)} y2={y(goal)} />
              <text className="chart-goal-label" x={width - PAD.right} y={y(goal) - 6} textAnchor="end">
                {goalLabel}
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  );
}

/** Legende für Diagramme mit zwei Arten von Markierungen. */
export function Legend({ items }: { items: { kind: 'dot' | 'line' | 'raw' | 'goal'; label: string }[] }) {
  return (
    <ul className="chart-legend">
      {items.map((it) => (
        <li key={it.label}>
          <span className={`chart-key chart-key--${it.kind}`} aria-hidden="true" />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** Alle Werte als Liste (neueste zuerst) – für genaues Nachlesen und für Bildschirmleser. */
export function ValueTable({ head, rows }: { head: [string, string]; rows: [string, ReactNode][] }) {
  if (!rows.length) return null;
  return (
    <details className="chart-table">
      <summary>Alle Werte als Liste ({rows.length})</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">{head[0]}</th>
            <th scope="col">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map(([a, b], i) => (
            <tr key={i}>
              <td>{a}</td>
              <td className="num">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
