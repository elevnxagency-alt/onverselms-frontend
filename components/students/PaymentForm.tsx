'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { inr } from '@/lib/format';
import { Field, Modal } from '@/components/ui';
import type { Payment, PaymentType } from '@/types/api';

/** What the form needs to know about the student, to offer a full payment and show the balance. */
export interface PayContext {
  name: string;
  code: string;
  totalFee: number;
  paid: number;
  balance: number;
  bookingPaid: boolean;
}

interface Props {
  studentId: string;
  student?: PayContext;
  payment?: Payment | null; // when set, the form edits this payment
  onClose: () => void;
  onSaved: (message: string) => void;
}

type Mode = 'INSTALLMENT' | 'FULL' | 'BOOKING';
const MODES: [Mode, string][] = [['INSTALLMENT', 'Installment'], ['FULL', 'Full payment'], ['BOOKING', 'Booking fee']];
const today = () => new Date().toISOString().slice(0, 10);

export default function PaymentForm({ studentId, student, payment = null, onClose, onSaved }: Props) {
  const editing = !!payment;
  const canFull = !!student && student.totalFee > 0 && student.balance > 0;
  const [mode, setMode] = useState<Mode>(student && student.paid === 0 && !student.bookingPaid ? 'BOOKING' : 'INSTALLMENT');
  const [type, setType] = useState<PaymentType>(payment?.type ?? 'INSTALLMENT');
  const [amount, setAmount] = useState<number | string>(payment?.amount ?? '');
  const [paidOn, setPaidOn] = useState(payment?.paidOn ? payment.paidOn.slice(0, 10) : today());
  const [note, setNote] = useState(payment?.note ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const full = !editing && mode === 'FULL';
  const entered = full ? student?.balance ?? 0 : Number(amount) || 0;
  const signed = editing ? 0 : entered;
  const afterPaid = (student?.paid ?? 0) + signed;
  const afterBalance = Math.max((student?.totalFee ?? 0) - afterPaid, 0);
  const over = !editing && student && student.totalFee > 0 && mode !== 'FULL' && entered > student.balance;

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (editing) {
        await api(`/payments/${payment!._id}`, { method: 'PATCH', body: { type, amount: Number(amount), paidOn: paidOn || null, note } });
        onSaved('Payment saved.');
      } else {
        const body = full
          ? { type: 'INSTALLMENT', full: true, amount: entered, paidOn: paidOn || null, note }
          : { type: mode === 'BOOKING' ? 'BOOKING' : 'INSTALLMENT', amount: entered, paidOn: paidOn || null, note };
        await api(`/students/${studentId}/payments`, { method: 'POST', body });
        const what = full ? 'full payment' : mode === 'BOOKING' ? 'booking fee' : 'installment';
        onSaved(`Added ${inr(entered)} ${what}${student ? ` for ${student.name}` : ''}.`);
      }
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit payment' : 'Add payment'} onClose={onClose}>
      <form onSubmit={save}>
        {student && (
          <div className="ledger">
            <span><b>{student.name}</b>{student.code}</span>
            <span className="num" style={{ textAlign: 'right' }}><b>{inr(student.balance)} left</b>of {student.totalFee ? `${inr(student.totalFee)} fee` : 'a fee that is not set'}</span>
          </div>
        )}
        {err && <p className="err" role="alert">{err}</p>}

        {!editing && (
          <div className="choice" role="radiogroup" aria-label="Payment kind">
            {MODES.map(([m, label]) => (
              <button
                key={m} type="button" role="radio" aria-checked={mode === m}
                disabled={m === 'FULL' && !canFull}
                title={m === 'FULL' && !canFull ? (student && student.totalFee > 0 ? 'Nothing is left to pay.' : 'Set the total fee first.') : undefined}
                onClick={() => setMode(m)}
              >{label}</button>
            ))}
          </div>
        )}

        <div className="row2">
          {editing ? (
            <Field label="Type">
              <select value={type} onChange={(e) => setType(e.target.value as PaymentType)}>
                <option value="BOOKING">Booking fee</option>
                <option value="INSTALLMENT">Installment</option>
                <option value="REFUND">Refund</option>
              </select>
            </Field>
          ) : (
            <Field label="Date paid"><input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></Field>
          )}
          <Field label={full ? 'Amount, the full balance' : 'Amount in rupees'}>
            {full
              ? <input value={inr(entered)} readOnly aria-readonly="true" className="num" />
              : <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus={!editing} />}
          </Field>
        </div>
        {editing && <Field label="Date paid"><input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></Field>}

        {student && !editing && entered > 0 && (
          <p className="after num" aria-live="polite">
            After this: <b>{inr(afterPaid)}</b> paid, <b>{inr(afterBalance)}</b> left.
            {over ? ` That is ${inr(entered - student.balance)} more than the balance.` : ''}
          </p>
        )}
        <Field label="Note"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{editing ? 'Save payment' : 'Add payment'}</button>
        </div>
      </form>
    </Modal>
  );
}
