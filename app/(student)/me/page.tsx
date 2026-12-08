'use client';
import { useEffect, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { day, inr, statusLabel } from '@/lib/format';
import type { MyFees } from '@/types/api';

const kind = (p: MyFees['payments'][number]) =>
  p.type === 'BOOKING' ? 'Booking fee' : p.type === 'REFUND' ? 'Refund' : p.full ? 'Full payment' : `Installment${p.installmentNo ? ` ${p.installmentNo}` : ''}`;

export default function MyFeesPage() {
  const [d, setD] = useState<MyFees | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { api<MyFees>('/me/fees').then(setD).catch((x) => setErr(errMsg(x))); }, []);

  if (err) return <p>{err}</p>;
  if (!d) return null;
  const dropped = d.status === 'DROPPED';
  return (
    <>
      <h1>Fee collection</h1>
      <p>{d.name}, {d.code}{d.branch ? `, ${d.branch} branch` : ''}</p>

      <h2>Summary</h2>
      <table>
        <tbody>
          <tr><th>Total fee</th><td className="r">{d.totalFee ? inr(d.totalFee) : 'Not set'}</td></tr>
          <tr><th>Paid so far</th><td className="r">{inr(d.paid)}</td></tr>
          <tr><th>Balance</th><td className="r">{dropped ? 'Closed' : inr(d.balance)}</td></tr>
          <tr><th>Status</th><td className="r">{statusLabel(d.status)}</td></tr>
        </tbody>
      </table>

      <h2>Payments</h2>
      {d.payments.length === 0 ? <p>No payments yet.</p> : (
        <table>
          <thead><tr><th>Date</th><th>Type</th><th className="r">Amount</th></tr></thead>
          <tbody>
            {d.payments.map((p) => (
              <tr key={p._id}><td>{day(p.paidOn)}</td><td>{kind(p)}</td><td className="r">{p.type === 'REFUND' ? '-' : ''}{inr(p.amount)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
