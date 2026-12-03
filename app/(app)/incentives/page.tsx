'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { inr } from '@/lib/format';
import { Empty } from '@/components/ui';
import IncentiveForm, { IncentiveFormEntry } from '@/components/incentives/IncentiveForm';
import type { CloserOverview, IncentiveEntry } from '@/types/api';

export default function Incentives() {
  const [list, setList] = useState<CloserOverview[] | null>(null);
  const [form, setForm] = useState<IncentiveFormEntry | null>(null);
  const load = () => api<CloserOverview[]>('/incentives').then(setList);
  useEffect(() => { load(); }, []);

  async function remove(e: IncentiveEntry) {
    if (!window.confirm(`Remove the ${e.period || 'incentive'} record for ${e.closer}? It stays in the audit log.`)) return;
    await api(`/incentives/${e._id}`, { method: 'DELETE' });
    load();
  }

  return (
    <>
      <h1 className="h-page">Incentives</h1>
      <p className="lede">Counts come from the students each closer signed. Amounts are entered by you, so what was owed, what was paid and any extra stay visible side by side.</p>
      {!list ? null : list.length === 0 ? <Empty>No closers yet. Add a student with a closer name to start.</Empty> : list.map((c) => (
        <section className="closer" key={c.closer}>
          <div className="bar-head" style={{ marginBottom: 0 }}>
            <h2 className="h-sec" style={{ marginBottom: 0 }}>{c.closer}</h2>
            <button className="btn" onClick={() => setForm({ closer: c.closer })}>Add payout record</button>
          </div>
          <div className="counts">
            <div><b className="num">{c.studentsClosed}</b><span className="muted">Students closed</span></div>
            <div><b className="num">{c.bookingPaidCount}</b><span className="muted">Booking fee paid</span></div>
            <div><b className="num">{c.installmentStartedCount}</b><span className="muted">Installments started</span></div>
            <div><b className="num">{inr(c.totalGiven - c.totalNeed)}</b><span className="muted">Given beyond need</span></div>
          </div>
          {c.entries.length === 0 ? <Empty>No payout records for {c.closer} yet.</Empty> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Period</th><th className="r">Booking incentive</th><th className="r">Full incentive</th><th className="r">Actual need</th><th className="r">Given</th><th className="r">Extra</th><th>Remark</th><th /></tr>
                </thead>
                <tbody>
                  {c.entries.map((e) => (
                    <tr key={e._id}>
                      <td>{e.period || 'No period'}</td>
                      <td className="r num">{inr(e.bookingIncentive)}</td>
                      <td className="r num">{inr(e.fullIncentive)}</td>
                      <td className="r num">{inr(e.actualNeed)}</td>
                      <td className="r num">{inr(e.given)}</td>
                      <td className="r num">{inr(e.extra)}</td>
                      <td className="muted">{e.remark}</td>
                      <td className="r" style={{ whiteSpace: 'nowrap' }}>
                        <button className="btn btn-quiet" onClick={() => setForm(e)}>Edit</button>
                        <button className="btn btn-quiet" onClick={() => remove(e)}>Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      {form && <IncentiveForm entry={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
    </>
  );
}
