'use client';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Dashboard } from '@/types/api';
import { day, inr } from '@/lib/format';
import StatusPill from '@/components/ui/StatusPill';

export default function Queue({ d, pick, setPick }: { d: Dashboard; pick: string | null; setPick: (c: string | null) => void }) {
  const router = useRouter();
  const rows = pick ? d.queue.filter((r) => r.closer === pick) : d.queue;
  const owed = rows.reduce((a, r) => a + r.balance, 0);
  const count = (c: string) => d.queue.filter((r) => r.closer === c).length;

  return (
    <section className="section" id="queue" aria-labelledby="queue-h">
      <div className="section-in">
        <div className="bar-head">
          <div>
            <h2 className="h-sec" id="queue-h" style={{ marginBottom: 8 }}>{pick ? `Follow-up queue for ${pick}` : 'Follow-up queue'}</h2>
            <p className="lede" style={{ marginBottom: 0 }}>
              {rows.length === 0 ? 'Nothing is owed here.' : `${rows.length} ${rows.length === 1 ? 'account owes' : 'accounts owe'} ${inr(owed)}, largest balance first.`}
            </p>
          </div>
          <div className="seg" role="group" aria-label="Filter by closer">
            <button type="button" className={pick === null ? 'on' : ''} aria-pressed={pick === null} onClick={() => setPick(null)}>All ({d.queue.length})</button>
            {d.closers.map((c) => (
              <button type="button" key={c.name} className={pick === c.name ? 'on' : ''} aria-pressed={pick === c.name} onClick={() => setPick(pick === c.name ? null : c.name)}>
                {c.name} ({count(c.name)})
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="empty">Every account for this closer is paid up, or dropped out.</p>
        ) : (
          <ul className="ov-queue">
            {rows.map((r) => (
              <li key={r._id} onClick={() => router.push(`/fees/${r._id}`)}>
                <div className="q-who">
                  <Link href={`/fees/${r._id}`} onClick={(e: { stopPropagation(): void }) => e.stopPropagation()}>{r.name}</Link>
                  <span className="sub">{r.code}{r.closer ? ` with ${r.closer}` : ''}</span>
                </div>
                {r.phone
                  ? <a className="q-tel" href={`tel:${r.phone}`} onClick={(e: { stopPropagation(): void }) => e.stopPropagation()} aria-label={`Call ${r.name}`}>{r.phone}</a>
                  : <span className="q-tel sub">No phone</span>}
                <div className="q-paid">
                  <span className="sub num">{inr(r.paid)} of {inr(r.fee)}</span>
                  <span className="meter"><i style={{ '--v': r.fee ? Math.min(r.paid / r.fee, 1) : 0 } as CSSProperties} /></span>
                </div>
                <div className="q-last sub">{r.lastPaidOn ? `Last paid ${day(r.lastPaidOn)}` : 'No dated payment'}</div>
                {/* everyone here owes money, so only the exception (on hold) is worth a pill */}
                <div className="q-status">{r.status !== 'PENDING' && <StatusPill s={r.status} />}</div>
                <div className="q-owe num"><b>{inr(r.balance)}</b></div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
