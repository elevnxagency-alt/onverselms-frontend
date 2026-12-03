'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import type { IncentiveEntry } from '@/types/api';

/** `{ closer }` for a new record, a full entry to edit. */
export type IncentiveFormEntry = Partial<IncentiveEntry> & { closer: string };

interface Props {
  entry: IncentiveFormEntry;
  onClose: () => void;
  onSaved: () => void;
}

export default function IncentiveForm({ entry, onClose, onSaved }: Props) {
  const editing = !!entry._id;
  const [f, setF] = useState({
    closer: entry.closer,
    period: entry.period ?? '',
    bookingIncentive: entry.bookingIncentive ?? '' as number | string,
    fullIncentive: entry.fullIncentive ?? '' as number | string,
    actualNeed: entry.actualNeed ?? '' as number | string,
    given: entry.given ?? '' as number | string,
    remark: entry.remark ?? '',
  });
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const n = (v: number | string) => Number(v) || 0;

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    const body = {
      closer: f.closer, period: f.period,
      bookingIncentive: n(f.bookingIncentive), fullIncentive: n(f.fullIncentive),
      actualNeed: n(f.actualNeed), given: n(f.given), remark: f.remark,
    };
    try {
      await api(editing ? `/incentives/${entry._id}` : '/incentives', { method: editing ? 'PATCH' : 'POST', body });
      onSaved();
    } catch (x) {
      setErr(errMsg(x));
    }
  }

  return (
    <Modal title={editing ? `Edit record for ${f.closer}` : `Add record for ${f.closer}`} onClose={onClose}>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Period"><input value={f.period} onChange={set('period')} placeholder="For example, First batch" /></Field>
        <div className="row2">
          <Field label="Booking incentive"><input type="number" value={f.bookingIncentive} onChange={set('bookingIncentive')} /></Field>
          <Field label="Full incentive"><input type="number" value={f.fullIncentive} onChange={set('fullIncentive')} /></Field>
          <Field label="Actual need"><input type="number" value={f.actualNeed} onChange={set('actualNeed')} /></Field>
          <Field label="Given"><input type="number" value={f.given} onChange={set('given')} /></Field>
        </div>
        <Field label="Remark"><input value={f.remark} onChange={set('remark')} /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Save record</button>
        </div>
      </form>
    </Modal>
  );
}
