'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';

export interface KadamLine { _id: string; details: string; amount: number }

export default function KadamForm({ line = null, onClose, onSaved }: { line?: KadamLine | null; onClose: () => void; onSaved: () => void }) {
  const editing = !!line;
  const [details, setDetails] = useState(line?.details ?? '');
  const [amount, setAmount] = useState<number | string>(line?.amount ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const body = { details: details.trim(), amount: Number(amount) };
      await api(editing ? `/accounts/kadam-to-psyra/${line!._id}` : '/accounts/kadam-to-psyra', { method: editing ? 'PATCH' : 'POST', body });
      onSaved();
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit Kadam to Psyra line' : 'Add Kadam to Psyra line'} onClose={onClose}>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Details"><input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="For example, September 4 - rent" required autoFocus /></Field>
        <Field label="Amount in rupees"><input type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{editing ? 'Save line' : 'Add line'}</button>
        </div>
      </form>
    </Modal>
  );
}
