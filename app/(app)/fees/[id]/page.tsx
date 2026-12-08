'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import { day, inr } from '@/lib/format';
import { Empty, StatusPill } from '@/components/ui';
import { useMe } from '@/components/layout/MeContext';
import { canEdit } from '@/lib/roles';
import StudentForm from '@/components/students/StudentForm';
import PaymentForm from '@/components/students/PaymentForm';
import DropModal from '@/components/students/DropModal';
import type { Payment, PaymentType, StudentDetail } from '@/types/api';

const label = (p: Payment) =>
  p.type === 'BOOKING' ? 'Booking fee'
  : p.type === 'REFUND' ? 'Refund'
  : p.full ? 'Full payment'
  : `Installment${p.installmentNo ? ` ${p.installmentNo}` : ''}`;
const TYPE: Record<PaymentType, string> = { BOOKING: 'booking fee', INSTALLMENT: 'installment', REFUND: 'refund' };

export default function FeeRecord() {
  const { id } = useParams<{ id: string }>();
  const admin = canEdit(useMe()?.role);
  const [s, setS] = useState<StudentDetail | null>(null);
  const [pay, setPay] = useState<Payment | 'new' | null>(null);
  const [editing, setEditing] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);

  const load = useCallback(
    () => api<StudentDetail>(`/students/${id}`).then((r) => { setS(r); setTimeout(() => setReady(true), 80); }),
    [id],
  );
  useEffect(() => { load(); }, [load]);
  if (!s) return null;

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  const dropped = s.status === 'DROPPED';

  async function remove(p: Payment) {
    if (!window.confirm(`Remove this ${TYPE[p.type]} of ${inr(p.amount)}? It stays in the audit log.`)) return;
    await api(`/payments/${p._id}`, { method: 'DELETE' });
    load();
  }
  async function reinstate() {
    if (!window.confirm(`Bring ${s!.name} back onto the course?`)) return;
    try {
      await api(`/students/${id}/reinstate`, { method: 'POST' });
      say(`${s!.name} is back on the course.`);
      load();
    } catch (x) {
      say(errMsg(x));
    }
  }

  return (
    <>
      <Link href="/fees" className="back">Back to fee collection</Link>
      <div className="head">
        <div>
          <h1>{s.name}</h1>
          <div className="facts">
            <span><b>{s.code}</b>Student ID</span>
            <span><b>{s.phone || 'Not added'}</b>Phone</span>
            <span><b>{s.closer || 'None'}</b>Closer</span>
            <span><b>{s.branch || 'None'}</b>Branch</span>
            <span><b><StatusPill s={s.displayStatus} /></b>Status</span>
            <span><b><Link href={`/students/${s._id}`} className="btn-danger-text">Student details</Link></b>Profile</span>
          </div>
        </div>
        {admin && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => setEditing(true)}>Edit fee details</button>
            {dropped ? (
              <button className="btn" onClick={reinstate}>Reinstate</button>
            ) : (
              <>
                <button className="btn btn-drop" onClick={() => setDropping(true)}>Drop out</button>
                <button className="btn btn-primary" onClick={() => setPay('new')}>Add payment</button>
              </>
            )}
          </div>
        )}
      </div>

      {toast && <p className="err" role="status">{toast}</p>}
      {dropped && (
        <div className="dropbar">
          <span><b>Dropped out{s.droppedOn ? ` on ${day(s.droppedOn)}` : ''}.</b> {s.statusNote || 'No reason added.'}</span>
        </div>
      )}

      <div className="money">
        <div><span className="muted">Total fee</span><b className="num">{s.totalFee ? inr(s.totalFee) : 'Not set'}</b></div>
        <div>
          <span className="muted">Paid so far</span><b className="num">{inr(s.paid)}</b>
          <div className="meter"><i style={{ '--v': ready && s.totalFee ? Math.min(s.paid / s.totalFee, 1) : 0 } as React.CSSProperties} /></div>
        </div>
        <div><span className="muted">Balance</span><b className="num">{dropped ? 'Closed' : inr(s.balance)}</b></div>
      </div>

      {s.remark && !(dropped && s.remark === s.statusNote) && <div className="note"><p>{s.remark}</p></div>}

      <h2 className="h-sec" style={{ marginTop: 48 }}>Payments</h2>
      {s.payments.length === 0 ? <Empty>{admin ? 'No payments yet. Use Add payment to take the booking fee.' : 'No payments yet.'}</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Type</th><th>Note</th><th className="r">Amount</th>{admin && <th />}</tr></thead>
            <tbody>
              {s.payments.map((p) => (
                <tr key={p._id}>
                  <td>{day(p.paidOn)}</td>
                  <td>{label(p)}</td>
                  <td className="muted">{p.note}</td>
                  <td className="r num">{p.type === 'REFUND' ? '-' : ''}{inr(p.amount)}</td>
                  {admin && (
                    <td className="r" style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-quiet" onClick={() => setPay(p)}>Edit</button>
                      <button className="btn btn-quiet" onClick={() => remove(p)}>Remove</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {admin && pay && (
        <PaymentForm
          studentId={s._id}
          student={{ name: s.name, code: s.code, totalFee: s.totalFee, paid: s.paid, balance: s.balance, bookingPaid: s.bookingPaid }}
          payment={pay === 'new' ? null : pay}
          onClose={() => setPay(null)}
          onSaved={(m) => { setPay(null); say(m); load(); }}
        />
      )}
      {admin && dropping && <DropModal student={s} onClose={() => setDropping(false)} onDone={(m) => { setDropping(false); say(m); load(); }} />}
      {admin && editing && <StudentForm student={s} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
    </>
  );
}
