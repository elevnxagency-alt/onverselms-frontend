'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import { KINDS, KIND_LABEL, STATUSES, STATUS_LABEL } from '@/lib/placements';
import type { Placement, PlacementKind, PlacementStatus } from '@/types/api';

interface Props {
  item?: Placement;
  /** Opened from the status dropdown with "Other" chosen: start there. */
  startStatus?: PlacementStatus;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function PlacementForm({ item, startStatus, onClose, onSaved }: Props) {
  const editing = !!item;
  const [f, setF] = useState({
    companyName: item?.companyName ?? '',
    location: item?.location ?? '',
    contactedPerson: item?.contactedPerson ?? '',
    number: item?.number ?? '',
    remarks: item?.remarks ?? '',
    kind: (item?.kind ?? 'PERMANENT') as PlacementKind,
    kindOther: item?.kindOther ?? '',
    status: (startStatus ?? item?.status ?? 'LEAD') as PlacementStatus,
    statusOther: item?.statusOther ?? '',
    package: item?.package ?? '',
    requiredResources: item?.requiredResources ?? '',
    designations: item?.designations ?? '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await api(editing ? `/placements/${item!._id}` : '/placements', { method: editing ? 'PATCH' : 'POST', body: f });
      onSaved(editing ? 'Changes saved.' : 'Lead added.');
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  async function remove() {
    const n = item!.companyName || item!.contactedPerson || 'this lead';
    if (!window.confirm(`Delete "${n}"? It stays in the audit log.`)) return;
    try {
      await api(`/placements/${item!._id}`, { method: 'DELETE' });
      onSaved('Deleted.');
    } catch (x) {
      setErr(errMsg(x));
    }
  }

  return (
    <Modal title={editing ? 'Edit lead' : 'Add lead'} onClose={onClose} wide>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="row2">
          <Field label="Company name"><input value={f.companyName} onChange={set('companyName')} /></Field>
          <Field label="Location"><input value={f.location} onChange={set('location')} placeholder="Town or area" /></Field>
        </div>
        <div className="row2">
          <Field label="Person contacted"><input value={f.contactedPerson} onChange={set('contactedPerson')} /></Field>
          <Field label="Phone number"><input type="tel" inputMode="tel" value={f.number} onChange={set('number')} /></Field>
        </div>
        <div className="row2">
          <div>
            <Field label="For">
              <select value={f.kind} onChange={set('kind')}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>
            </Field>
            {f.kind === 'OTHER' && (
              <Field label="What kind of role?"><input value={f.kindOther} onChange={set('kindOther')} required placeholder="For example, trainee" /></Field>
            )}
          </div>
          <div>
            <Field label="Status">
              <select value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
            </Field>
            {f.status === 'OTHER' && (
              <Field label="What is the status?"><input value={f.statusOther} onChange={set('statusOther')} required placeholder="For example, waiting for budget" /></Field>
            )}
          </div>
        </div>
        <div className="row3">
          <Field label="Package"><input value={f.package} onChange={set('package')} placeholder="Salary or stipend" /></Field>
          <Field label="Resources required"><input value={f.requiredResources} onChange={set('requiredResources')} placeholder="How many people" /></Field>
          <Field label="Designations"><input value={f.designations} onChange={set('designations')} placeholder="Roles they hire for" /></Field>
        </div>
        <Field label="Remarks"><textarea rows={3} value={f.remarks} onChange={set('remarks')} /></Field>
        <div className="actions" style={{ justifyContent: editing ? 'space-between' : 'flex-end' }}>
          {editing && <button type="button" className="btn btn-quiet btn-drop" onClick={remove}>Delete</button>}
          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{editing ? 'Save changes' : 'Add lead'}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
