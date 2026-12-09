'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import { Field } from '@/components/ui';
import { useMe } from '@/components/layout/MeContext';
import { FIELD_TYPES, TYPE_LABEL, copyText, hasChoices, publicUrl } from '@/lib/forms';
import type { FormDef, FormField, FormFieldType } from '@/types/api';

let seq = 0;
const uid = () => `q${++seq}`;

/** One question while it is being edited. Choices are one per line in a textarea. */
interface Q {
  uid: string;
  /** Missing on new questions. The server gives it one. Kept on old ones so their answers still match. */
  key?: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  options: string;
  placeholder: string;
  help: string;
}

const toQ = (f: FormField): Q => ({
  uid: uid(), key: f.key, label: f.label, type: f.type, required: f.required,
  options: f.options.join('\n'), placeholder: f.placeholder ?? '', help: f.help ?? '',
});
const blank = (): Q => ({ uid: uid(), label: '', type: 'TEXT', required: false, options: '', placeholder: '', help: '' });

export default function FormBuilder({ form }: { form?: FormDef }) {
  const me = useMe();
  const router = useRouter();
  const admin = me?.role === 'SUPERADMIN';
  const editing = !!form;

  const [title, setTitle] = useState(form?.title ?? '');
  const [description, setDescription] = useState(form?.description ?? '');
  const [successMessage, setSuccessMessage] = useState(form?.successMessage ?? '');
  const [open, setOpen] = useState(form?.open ?? true);
  const [branch, setBranch] = useState(form?.branch ?? '');
  const [qs, setQs] = useState<Q[]>(() => (form ? form.fields.map(toQ) : [blank()]));
  const [branches, setBranches] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (admin) api<string[]>('/branches').then(setBranches).catch(() => {});
  }, [admin]);

  // A form with a branch already knows where its responses go, so it never asks "which branch".
  const askBranch = admin && !branch;
  const types = FIELD_TYPES.filter((t) => t !== 'BRANCH' || askBranch || qs.some((q) => q.type === 'BRANCH'));
  const hasBranchQ = qs.some((q) => q.type === 'BRANCH');

  const upd = (id: string, patch: Partial<Q>) => setQs((l) => l.map((q) => (q.uid === id ? { ...q, ...patch } : q)));
  const move = (i: number, d: -1 | 1) => setQs((l) => {
    const j = i + d;
    if (j < 0 || j >= l.length) return l;
    const n = [...l];
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });
  const drop = (id: string) => setQs((l) => l.filter((q) => q.uid !== id));

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    const missing = qs.findIndex((q) => !q.label.trim());
    if (missing >= 0) { setErr(`Question ${missing + 1} needs a label.`); return; }
    const noChoices = qs.findIndex((q) => hasChoices(q.type) && !q.options.split('\n').some((o) => o.trim()));
    if (noChoices >= 0) { setErr(`"${qs[noChoices].label}" needs at least one choice, one per line.`); return; }

    setBusy(true);
    try {
      const saved = await api<FormDef>(editing ? `/forms/${form!._id}` : '/forms', {
        method: editing ? 'PATCH' : 'POST',
        body: {
          title, description, successMessage, open,
          branch: admin ? branch : undefined,
          fields: qs.map((q) => ({
            key: q.key,
            label: q.label,
            type: q.type,
            required: q.required,
            options: hasChoices(q.type) ? q.options.split('\n').map((o) => o.trim()).filter(Boolean) : [],
            placeholder: q.placeholder,
            help: q.help,
          })),
        },
      });
      if (!editing) { router.replace(`/forms/${saved._id}`); return; }
      // Reload the questions from the server so new ones get their saved key.
      setQs(saved.fields.map(toQ));
      setOk('Changes saved. They are live on the public form now.');
      setBusy(false);
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  async function remove() {
    if (!form || !window.confirm(`Delete "${form.title}" and all its responses? This cannot be undone. It stays in the audit log.`)) return;
    try {
      await api(`/forms/${form._id}`, { method: 'DELETE' });
      router.replace('/forms');
    } catch (x) {
      setErr(errMsg(x));
    }
  }

  return (
    <form onSubmit={save} className="fb">
      <div className="bar-head">
        <div>
          <p className="muted"><Link href={editing ? `/forms/${form!._id}` : '/forms'} className="btn-danger-text">{editing ? 'Back to responses' : 'Back to forms'}</Link></p>
          <h1 className="h-page">{editing ? 'Edit form' : 'New form'}</h1>
        </div>
      </div>

      {editing && (
        <div className="fb-link">
          <input readOnly value={publicUrl(form!.slug)} aria-label="Public link" onFocus={(e) => e.target.select()} />
          <button type="button" className="btn" onClick={async () => { setCopied(await copyText(publicUrl(form!.slug))); setTimeout(() => setCopied(false), 2500); }}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      )}

      {err && <p className="err" role="alert">{err}</p>}
      {ok && <p className="err" role="status">{ok}</p>}

      <section className="sec-line">
        <h2>Details</h2>
        <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={150} placeholder="For example Student admission" /></Field>
        <Field label="Intro shown above the questions"><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} /></Field>
        <Field label="Message shown after someone sends the form">
          <input value={successMessage} onChange={(e) => setSuccessMessage(e.target.value)} maxLength={500} placeholder="Thank you. We will contact you soon." />
        </Field>
        <div className="row2">
          {admin ? (
            <Field label="Branch">
              <select value={branch} onChange={(e) => setBranch(e.target.value)}>
                <option value="">Every branch</option>
                {[...new Set([...branches, ...(form?.branch ? [form.branch] : [])])].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
          ) : (
            <Field label="Branch"><input value={me?.branch ?? ''} disabled /></Field>
          )}
          <label className="fb-check fb-open">
            <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
            Accepting responses. Untick to close the link without deleting anything.
          </label>
        </div>
        {admin && !branch && !hasBranchQ && (
          <p className="note" style={{ marginTop: 0 }}>
            This form is for every branch but has no Branch question, so only superadmins will see its responses.
            Add a Branch question, or pick a branch above.
          </p>
        )}
        {admin && !!branch && hasBranchQ && (
          <p className="note" style={{ marginTop: 0 }}>
            Responses go to {branch} automatically, so the Branch question is not shown on the public form.
          </p>
        )}
        {!admin && <p className="note" style={{ marginTop: 0 }}>Responses go to {me?.branch}. Only {me?.branch} counsellors, tutors and superadmins can read them.</p>}
      </section>

      <section className="sec-line">
        <h2>Questions</h2>
        {editing && <p className="after" style={{ marginTop: 0 }}>Changing or removing a question does not touch responses already received. They keep the wording they were answered under.</p>}
        {qs.map((q, i) => (
          <fieldset key={q.uid} className="fb-q">
            <legend className="sr">Question {i + 1}</legend>
            <div className="fb-q-head">
              <span className="fb-q-n">Question {i + 1}</span>
              <div className="fb-tools">
                <button type="button" className="btn btn-quiet" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move question ${i + 1} up`}>Up</button>
                <button type="button" className="btn btn-quiet" disabled={i === qs.length - 1} onClick={() => move(i, 1)} aria-label={`Move question ${i + 1} down`}>Down</button>
                <button type="button" className="btn btn-quiet btn-drop" disabled={qs.length === 1} onClick={() => drop(q.uid)} aria-label={`Remove question ${i + 1}`}>Remove</button>
              </div>
            </div>
            <div className="fb-grid">
              <Field label="Question"><input value={q.label} onChange={(e) => upd(q.uid, { label: e.target.value })} maxLength={200} required /></Field>
              <Field label="Answer type">
                <select value={q.type} onChange={(e) => upd(q.uid, { type: e.target.value as FormFieldType })}>
                  {types.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                </select>
              </Field>
            </div>
            {hasChoices(q.type) && (
              <Field label="Choices, one per line">
                <textarea rows={Math.min(8, Math.max(3, q.options.split('\n').length + 1))} value={q.options} onChange={(e) => upd(q.uid, { options: e.target.value })} />
              </Field>
            )}
            {q.type === 'BRANCH' && <p className="after">Visitors pick from the branches already in use. Their pick decides which branch&apos;s team sees the response.</p>}
            <div className="fb-grid">
              {!hasChoices(q.type) && q.type !== 'BRANCH' && q.type !== 'DATE' ? (
                <Field label="Hint inside the box"><input value={q.placeholder} onChange={(e) => upd(q.uid, { placeholder: e.target.value })} maxLength={200} /></Field>
              ) : <span />}
              <label className="fb-check">
                <input type="checkbox" checked={q.required} onChange={(e) => upd(q.uid, { required: e.target.checked })} />
                Required
              </label>
            </div>
            <Field label="Help text under the question, optional"><input value={q.help} onChange={(e) => upd(q.uid, { help: e.target.value })} maxLength={300} /></Field>
          </fieldset>
        ))}
        <button type="button" className="btn" disabled={qs.length >= 60} onClick={() => setQs((l) => [...l, blank()])}>Add question</button>
      </section>

      <div className="fb-bar">
        {editing && form!.manage && !form!.system ? (
          <button type="button" className="btn btn-quiet btn-drop" onClick={remove}>Delete form</button>
        ) : <span />}
        <div style={{ display: 'flex', gap: 12 }}>
          <Link href={editing ? `/forms/${form!._id}` : '/forms'} className="btn">Cancel</Link>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving' : editing ? 'Save changes' : 'Create form'}</button>
        </div>
      </div>
    </form>
  );
}
