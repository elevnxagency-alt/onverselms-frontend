'use client';
import { useState } from 'react';
import { inr, inrShort } from '@/lib/format';
import { niceScale, useInView, useWidth } from './hooks';

const H = 280;
const M = { t: 28, r: 8, b: 34, l: 52 };
const short = (k: string) => new Date(k + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' });
const long = (k: string) => new Date(k + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Cash received in each month, net of refunds. */
export default function MonthChart({ data }: { data: { month: string; amount: number }[] }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const [seen, on] = useInView<HTMLDivElement>(0.3);
  const [hot, setHot] = useState<number | null>(null);
  const { lo, hi, ticks } = niceScale(Math.min(...data.map((d) => d.amount), 0), Math.max(...data.map((d) => d.amount), 1), 4);
  const iw = Math.max(w - M.l - M.r, 0), ih = H - M.t - M.b;
  const y = (v: number) => M.t + ih - ((v - lo) / (hi - lo)) * ih;
  const band = data.length ? iw / data.length : 0;
  const bw = Math.min(64, band * 0.52);
  const d = hot == null ? null : data[hot];

  return (
    <div ref={seen} className={`ov-chart ${on ? 'on' : ''}`}>
      <div ref={box} className="ov-chart-box">
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label="Cash collected in each month">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={M.l} x2={w - M.r} y1={y(t)} y2={y(t)} className={t === 0 ? 'ov-axis' : 'ov-grid'} />
                <text x={M.l - 10} y={y(t) + 4} textAnchor="end" className="ov-tick">{t === 0 ? '₹0' : inrShort(t)}</text>
              </g>
            ))}
            {data.map((m, i) => {
              const cx = M.l + band * i + band / 2;
              const y0 = y(0), y1 = y(m.amount);
              const biggest = m.amount === Math.max(...data.map((x) => x.amount));
              return (
                <g key={m.month} className={`ov-group ${hot != null && hot !== i ? 'dim' : ''}`}>
                  <rect
                    className={`ov-bar collected ${m.amount < 0 ? 'neg' : ''}`} x={cx - bw / 2} width={bw}
                    y={Math.min(y0, y1)} height={Math.max(Math.abs(y1 - y0), 2)} rx={4}
                    style={{ transitionDelay: `${i * 80}ms`, transformOrigin: m.amount < 0 ? '50% 0%' : '50% 100%' }}
                  />
                  {(biggest || hot === i) && (
                    <text x={cx} y={Math.min(y0, y1) - 10} textAnchor="middle" className="ov-chip">{inrShort(m.amount)}</text>
                  )}
                  <text x={cx} y={H - 10} textAnchor="middle" className={`ov-cat ${hot === i ? 'hot' : ''}`}>{short(m.month)}</text>
                  <rect
                    x={M.l + band * i} y={M.t - 16} width={band} height={ih + 50} fill="transparent" tabIndex={0}
                    aria-label={`${long(m.month)}: ${inr(m.amount)}`}
                    onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)}
                  />
                </g>
              );
            })}
          </svg>
        )}
        {d && w > 0 && hot != null && (
          <div className="ov-tip glass" style={{ left: M.l + band * hot + band / 2 + (M.l + band * hot + band / 2 < w / 2 ? bw / 2 + 16 : -bw / 2 - 16), top: 4, transform: M.l + band * hot + band / 2 < w / 2 ? 'none' : 'translateX(-100%)' }} role="status">
            <b>{long(d.month)}</b>
            <dl><div><dt>Received</dt><dd className="num">{inr(d.amount)}</dd></div></dl>
          </div>
        )}
      </div>
    </div>
  );
}
