'use client';
import type { PlanKey, PlanRow } from '@/types/api';
import { inr, inrShort, pct } from '@/lib/format';
import { niceScale, useInView, useWidth } from './hooks';

const SHORT: Record<PlanKey, string> = {
  ONE_TIME: 'One-time',
  INSTALLMENT: 'Installment',
  ADVANCE: 'Advance',
  DISCONTINUED: 'Discontinued',
  OTHER: 'Other',
};

// when the columns get narrow the labels shrink instead of running into each other
const TINY: Record<PlanKey, string> = { ONE_TIME: 'One-time', INSTALLMENT: 'Instal.', ADVANCE: 'Advance', DISCONTINUED: 'Dropped', OTHER: 'Other' };

const H = 320;
const M = { t: 40, r: 8, b: 40, l: 52 };

/** Committed against collected for each plan. The row you point at in the table is the group lit here, and the other way round. */
export default function PlanChart({ plans, hot, setHot }: { plans: PlanRow[]; hot: PlanKey | null; setHot: (k: PlanKey | null) => void }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const [seen, on] = useInView<HTMLDivElement>(0.3);
  const { hi, ticks } = niceScale(0, Math.max(...plans.flatMap((p) => [p.committed, p.collected]), 1), 5);
  const iw = Math.max(w - M.l - M.r, 0), ih = H - M.t - M.b;
  const y = (v: number) => M.t + ih - (v / hi) * ih;
  const band = plans.length ? iw / plans.length : 0;
  const bw = Math.min(36, band * 0.26);
  const active = plans.find((p) => p.key === hot);
  const ai = active ? plans.indexOf(active) : -1;
  const tipX = ai < 0 ? 0 : M.l + band * ai + band / 2;
  // beside the group, never on top of its bars
  const right = tipX < w / 2;
  const tipStyle = { left: right ? tipX + bw + 20 : tipX - bw - 20, top: 8, transform: right ? 'none' : 'translateX(-100%)' };

  return (
    <div ref={seen} className={`ov-chart ${on ? 'on' : ''}`}>
      <div className="ov-key" aria-hidden="true">
        <span><i className="sw committed" />Committed</span>
        <span><i className="sw collected" />Collected</span>
      </div>
      <div ref={box} className="ov-chart-box">
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label="Committed and collected fees for each payment plan">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={M.l} x2={w - M.r} y1={y(t)} y2={y(t)} className={t === 0 ? 'ov-axis' : 'ov-grid'} />
                <text x={M.l - 10} y={y(t) + 4} textAnchor="end" className="ov-tick">{t === 0 ? '₹0' : inrShort(t)}</text>
              </g>
            ))}
            {plans.map((p, i) => {
              const cx = M.l + band * i + band / 2;
              const dim = hot && hot !== p.key;
              const top = Math.min(y(p.committed), y(p.collected));
              return (
                <g key={p.key} className={`ov-group ${dim ? 'dim' : ''}`}>
                  {hot === p.key && <rect x={M.l + band * i + 6} y={M.t - 12} width={band - 12} height={ih + 12} rx={10} className="ov-hl" />}
                  <rect
                    className="ov-bar committed" x={cx - bw - 3} width={bw} y={y(p.committed)} height={Math.max(ih - (y(p.committed) - M.t), p.committed > 0 ? 2 : 0)}
                    rx={4} style={{ transitionDelay: `${i * 70}ms` }}
                  />
                  <rect
                    className="ov-bar collected" x={cx + 3} width={bw} y={y(p.collected)} height={Math.max(ih - (y(p.collected) - M.t), p.collected > 0 ? 2 : 0)}
                    rx={4} style={{ transitionDelay: `${i * 70 + 90}ms` }}
                  />
                  <text x={cx} y={Math.max(top - 12, M.t - 14)} textAnchor="middle" className="ov-chip">{p.students ? pct(p.realization, 0) : '—'}</text>
                  <text x={cx} y={H - 14} textAnchor="middle" className={`ov-cat ${hot === p.key ? 'hot' : ''}`}>{band < 92 ? TINY[p.key] : SHORT[p.key]}</text>
                  <rect
                    x={M.l + band * i} y={M.t - 20} width={band} height={ih + 60} fill="transparent"
                    onMouseEnter={() => setHot(p.key)} onMouseLeave={() => setHot(null)}
                  />
                </g>
              );
            })}
          </svg>
        )}
        {active && w > 0 && (
          <div className="ov-tip glass" style={tipStyle} role="status">
            <b>{active.label}</b>
            <dl>
              <div><dt>Committed</dt><dd className="num">{inr(active.committed)}</dd></div>
              <div><dt>Collected</dt><dd className="num">{inr(active.collected)}</dd></div>
              <div><dt>Balance due</dt><dd className="num">{inr(active.balance)}</dd></div>
              <div><dt>Students</dt><dd className="num">{active.students}</dd></div>
            </dl>
          </div>
        )}
      </div>
      <p className="sr">Percentages above each group are realization, collected divided by committed.</p>
    </div>
  );
}
