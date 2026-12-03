'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { inr } from '@/lib/format';
import { Field, Modal } from '@/components/ui';

interface Props {
  student: { _id: string; name: string; code: string; paid: number };
  onClose: () => void;
  onDone: (message: string) => void;
}

const REASONS = ['Quit the course', 'Could not pay the fee', 'Joined another course', 'Personal reasons'];

export default function DropModal({ student, onClose, onDone }: Props) {
  const [reason, setReason] = useState('');
  const [droppedOn, setDroppedOn] = useState(new Date().toISOString().slice(0, 10));
  const [refund, setRefund] = useState<number | string>('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const r = Number(refund) || 0;

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if (r > student.paid) return setErr(`The refund is more than the ${inr(student.paid)} paid so far.`);
    setBusy(true);
    try {
      await api(`/students/${student._id}/drop`, { method: 'POST', body: { reason, droppedOn, refundAmount: r } });
      onDone(`${student.name} is marked as dropped out${r ? `, with a ${inr(r)} refund` : ''}.`);
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Drop out ${student.name}`} onClose={onClose}>
      <form onSubmit={save}>
        <p className="muted" style={{ marginBottom: 16 }}>
          {student.code} will turn red in the lists and stop counting toward the fee still to collect. Payments already taken stay on record.
        </p>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Reason">
          <input list="drop-reasons" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why did they leave?" />
          <datalist id="drop-reasons">{REASONS.map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
        <div className="row2">
          <Field label="Date of drop out"><input type="date" value={droppedOn} onChange={(e) => setDroppedOn(e.target.value)} required /></Field>
          <Field label={`Refund in rupees, ${inr(student.paid)} paid`}>
            <input type="number" min="0" max={student.paid} value={refund} onChange={(e) => setRefund(e.target.value)} placeholder="None" />
          </Field>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" disabled={busy}>Mark as dropped out</button>
        </div>
      </form>
    </Modal>
  );
}
