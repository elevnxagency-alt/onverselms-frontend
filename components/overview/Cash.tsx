'use client';
import { useRouter } from 'next/navigation';
import type { Dashboard } from '@/types/api';
import { day, inr } from '@/lib/format';
import MonthChart from './MonthChart';

export default function Cash({ d }: { d: Dashboard }) {
  const router = useRouter();
  return (
    <section className="section alt" aria-labelledby="cash-h">
      <div className="section-in ov-cash">
        <div>
          <h2 className="h-sec" id="cash-h">Collected by month</h2>
          {d.byMonth.length === 0 ? <p className="empty">Payments with a date will appear here.</p> : <MonthChart data={d.byMonth} />}
          {d.undated !== 0 && <p className="sub" style={{ marginTop: 16 }}>{inr(d.undated)} was paid without a date and is not in these columns.</p>}
        </div>
        <div>
          <h2 className="h-sec">Latest payments</h2>
          {d.recent.length === 0 ? <p className="empty">No dated payments yet. Add one from the fee collection page.</p> : (
            <ul className="ov-recent">
              {d.recent.map((p) => (
                <li key={p._id} onClick={() => router.push(`/fees/${p.studentId}`)}>
                  <div><b>{p.studentName}</b><span className="sub">{p.type === 'BOOKING' ? 'Booking fee' : p.type === 'REFUND' ? 'Refund' : 'Installment'}, {day(p.paidOn)}</span></div>
                  <span className="num">{p.type === 'REFUND' ? '-' : ''}{inr(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
