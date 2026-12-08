'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import type { AccountEntry, AccountType } from '@/types/api';

interface Props {
  entry?: AccountEntry | null; // when set, the form edits this entry
  categories: string[];
  onClose: () => void;
  onSaved: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);
const TYPES: [AccountType, string][] = [['EXPENSE', 'Expense'], ['INCOME', 'Income']];

export default function AccountForm({ entry = null, categories, onClose, onSaved }: Props) {
  const editing = !!entry;
  const [type, setType] = useState<AccountType>(entry?.type ?? 'EXPENSE');
  const [date, setDate] = useState(entry ? (entry.date ? entry.date.slice(0, 10) : '') : today());
  const [amount, setAmount] = useState<number | string>(entry?.amount ?? '');
  const [details, setDetails] = useState(entry?.details ?? '');
  const [category, setCategory] = useState(entry?.category ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if (!category) return setErr('Pick a category.');
    setBusy(true);
    try {
      const body = { type, date: date || null, amount: Number(amount), details: details.trim(), category };
      await api(editing ? `/accounts/${entry!._id}` : '/accounts', { method: editing ? 'PATCH' : 'POST', body });
      onSaved();
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit entry' : 'Add entry'} onClose={onClose}>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="choice two" role="radiogroup" aria-label="Entry type">
          {TYPES.map(([t, label]) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} onClick={() => setType(t)}>{label}</button>
          ))}
        </div>
        <div className="row2">
          <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Amount in rupees"><input type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus={!editing} /></Field>
        </div>
        <Field label="Details"><input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="For example, Meta ads" required /></Field>
        <Field label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)} required>
            <option value="" disabled>Choose a category</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{editing ? 'Save entry' : 'Add entry'}</button>
        </div>
      </form>
    </Modal>
  );
}
