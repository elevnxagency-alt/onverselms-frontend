'use client';
import { useState } from 'react';
import type { Dashboard, PlanKey } from '@/types/api';
import { inr, pct } from '@/lib/format';
import PlanChart from './PlanChart';
import { useInView } from './hooks';

export default function Plans({ d }: { d: Dashboard }) {
  const [hot, setHot] = useState<PlanKey | null>(null);
  const [ref, on] = useInView<HTMLTableElement>(0.2);
  const hasInstallment = d.plans.some((p) => p.key === 'INSTALLMENT');

  return (
    <section className="section" aria-labelledby="plans-h">
      <div className="section-in">
        <h2 className="h-sec" id="plans-h">Payment plan performance</h2>
        <p className="lede">What each plan has committed, how much has come in, and what is still due. Point at a row or a column group to see the same plan in the other.</p>

        <div className="ov-plans">
          <div>
            <div className="table-wrap">
              <table ref={ref} className={`ov-table ${on ? 'on' : ''}`}>
                <thead>
                  <tr>
                    <th>Payment plan</th><th className="r">Committed fee</th><th className="r">Amount collected</th>
                    <th className="r">Balance due</th><th className="r">Realization</th><th className="r">Students</th>
                  </tr>
                </thead>
                <tbody>
                  {d.plans.map((p) => (
                    <tr
                      key={p.key} className={hot === p.key ? 'hot' : hot ? 'dim' : ''} tabIndex={0}
                      onMouseEnter={() => setHot(p.key)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(p.key)} onBlur={() => setHot(null)}
                    >
                      <td>{p.key === 'DISCONTINUED' && <i className="ov-dot drop" aria-hidden="true" />}{p.label}</td>
                      <td className="r num">{inr(p.committed)}</td>
                      <td className="r num">{inr(p.collected)}</td>
                      <td className="r num">{inr(p.balance)}</td>
                      <td className="r num">
                        {pct(p.realization)}
                        <span className="meter"><i style={{ '--v': p.realization ?? 0 } as React.CSSProperties} /></span>
                      </td>
                      <td className="r num">{p.students}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td><b>Pipeline total</b></td>
                    <td className="r num"><b>{inr(d.pipeline.committed)}</b></td>
                    <td className="r num"><b>{inr(d.pipeline.collected)}</b></td>
                    <td className="r num"><b>{inr(d.pipeline.balance)}</b></td>
                    <td className="r num"><b>{pct(d.pipeline.realization)}</b></td>
                    <td className="r num"><b>{d.pipeline.students}</b></td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="ov-note">
              Ledger note: the ₹59k plan is ₹20k for term 1 (booking included) and three terms of ₹13k each, ₹59,000 in all.
              {!hasInstallment && ' No student is on it yet.'}
            </p>
          </div>
          <PlanChart plans={d.plans} hot={hot} setHot={setHot} />
        </div>
      </div>
    </section>
  );
}
