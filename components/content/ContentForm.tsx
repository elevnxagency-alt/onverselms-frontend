'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import { FORMATS, FORMAT_LABEL, PLATFORMS, PLATFORM_LABEL, STATUSES, STATUS_LABEL, keyOf } from '@/lib/content';
import type { ContentFormat, ContentItem, ContentPlatform, ContentStatus } from '@/types/api';

interface Props {
  item?: ContentItem;
  /** Day to start on when adding from a calendar cell, YYYY-MM-DD. */
  date?: string;
  owners: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function ContentForm({ item, date = '', owners, onClose, onSaved }: Props) {
  const editing = !!item;
  const [f, setF] = useState({
    title: item?.title ?? '',
    platform: (item?.platform ?? 'INSTAGRAM') as ContentPlatform,
    format: (item?.format ?? 'REEL') as ContentFormat,
    status: (item?.status ?? (date ? 'PLANNED' : 'IDEA')) as ContentStatus,
    scheduledFor: keyOf(item?.scheduledFor) || date,
    owner: item?.owner ?? '',
    notes: item?.notes ?? '',
    link: item?.link ?? '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if ((f.status === 'SCHEDULED' || f.status === 'PUBLISHED') && !f.scheduledFor) {
      setErr('Pick a date for scheduled or published content.');
      return;
    }
    setBusy(true);
    try {
      await api(editing ? `/content/${item!._id}` : '/content', { method: editing ? 'PATCH' : 'POST', body: f });
      onSaved(editing ? 'Changes saved.' : 'Added to the calendar.');
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${item!.title}"? It stays in the audit log.`)) return;
    try {
      await api(`/content/${item!._id}`, { method: 'DELETE' });
      onSaved('Deleted.');
    } catch (x) {
      setErr(errMsg(x));
    }
  }

  return (
    <Modal title={editing ? 'Edit content' : 'Add content'} onClose={onClose} wide>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Title"><input value={f.title} onChange={set('title')} required placeholder="What is it about?" /></Field>
        <div className="row3">
          <Field label="Platform">
            <select value={f.platform} onChange={set('platform')}>{PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}</select>
          </Field>
          <Field label="Format">
            <select value={f.format} onChange={set('format')}>{FORMATS.map((p) => <option key={p} value={p}>{FORMAT_LABEL[p]}</option>)}</select>
          </Field>
          <Field label="Status">
            <select value={f.status} onChange={set('status')}>{STATUSES.map((p) => <option key={p} value={p}>{STATUS_LABEL[p]}</option>)}</select>
          </Field>
        </div>
        <div className="row2">
          <Field label="Date, leave empty for an idea without a slot"><input type="date" value={f.scheduledFor} onChange={set('scheduledFor')} /></Field>
          <Field label="Made by">
            <input list="owners" value={f.owner} onChange={set('owner')} />
            <datalist id="owners">{owners.map((o) => <option key={o} value={o} />)}</datalist>
          </Field>
        </div>
        <Field label="Caption, script or shot list"><textarea rows={4} value={f.notes} onChange={set('notes')} /></Field>
        {(f.status === 'PUBLISHED' || f.link) && (
          <Field label="Link to the live post"><input type="url" value={f.link} onChange={set('link')} placeholder="https://" /></Field>
        )}
        <div className="actions" style={{ justifyContent: editing ? 'space-between' : 'flex-end' }}>
          {editing && <button type="button" className="btn btn-quiet btn-drop" onClick={remove}>Delete</button>}
          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{editing ? 'Save changes' : 'Add content'}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
