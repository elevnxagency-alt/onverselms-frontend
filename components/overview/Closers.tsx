'use client';
import type { CSSProperties } from 'react';
import type { Dashboard } from '@/types/api';
import { inr, pct } from '@/lib/format';
import { useInView } from './hooks';

export default function Closers({ d, pick, setPick }: { d: Dashboard; pick: string | null; setPick: (c: string | null) => void }) {
  const [ref, on] = useInView<HTMLDivElement>(0.2);
  const widest = Math.max(...d.closers.map((c) => c.contracted), 1);

  return (
    <section className="section alt" aria-labelledby="closers-h">
      <div className="section-in">
        <h2 className="h-sec" id="closers-h">Closer performance and incentive tracker</h2>
        <p className="lede">Collected against contracted fees for each closer. Choose a closer to see their open accounts in the follow-up queue.</p>

        <div ref={ref} className={`ov-lanes ${on ? 'on' : ''}`}>
          {d.closers.map((c) => {
            const sel = pick === c.name;
            return (
              <article key={c.name} className={`ov-lane ${sel ? 'sel' : ''}`} onClick={() => setPick(sel ? null : c.name)}>
                <div className="ov-lane-top">
                  <div>
                    <h3><button type="button" className="ov-lane-btn" aria-pressed={sel} onClick={(e: { stopPropagation(): void }) => { e.stopPropagation(); setPick(sel ? null : c.name); }}>{c.name}</button></h3>
                    <span className="sub">{c.students} students assigned{sel ? ', open accounts shown in the queue' : ''}</span>
                  </div>
                  <div className="ov-eff"><b className="num">{pct(c.efficiency)}</b><span>collection efficiency</span></div>
                </div>

                <div className="ov-bullet" style={{ '--w': Math.max(c.contracted / widest, 0.04) } as CSSProperties} role="img"
                  aria-label={`${c.name}: ${inr(c.collected)} collected of ${inr(c.contracted)} contracted`}>
                  <i style={{ '--v': c.contracted ? Math.min(c.collected / c.contracted, 1) : 0 } as CSSProperties} />
                </div>

                <dl className="ov-stats">
                  <div><dt>Contracted fee</dt><dd className="num">{inr(c.contracted)}</dd></div>
                  <div><dt>Total collected</dt><dd className="num">{inr(c.collected)}</dd></div>
                  <div><dt>Balance due</dt><dd className="num">{inr(c.balance)}</dd></div>
                  <div><dt>Incentive due</dt><dd className="num">{inr(c.incentiveDue)}<span className="sub">{inr(c.incentiveGiven)} given</span></dd></div>
                </dl>
                {c.remarks.length > 0 && <p className="ov-note">Ledger remark: {c.remarks.join('; ')}</p>}
              </article>
            );
          })}

          <div className="ov-lane team">
            <div className="ov-lane-top">
              <div><h3>Total and team</h3><span className="sub">{d.team.students} students across all closers</span></div>
              <div className="ov-eff"><b className="num">{pct(d.team.efficiency)}</b><span>overall</span></div>
            </div>
            <dl className="ov-stats">
              <div><dt>Contracted fee</dt><dd className="num">{inr(d.team.contracted)}</dd></div>
              <div><dt>Total collected</dt><dd className="num">{inr(d.team.collected)}</dd></div>
              <div><dt>Balance due</dt><dd className="num">{inr(d.team.balance)}</dd></div>
              <div><dt>Incentive due</dt><dd className="num">{inr(d.team.incentiveDue)}<span className="sub">{inr(d.team.incentiveGiven)} given</span></dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
