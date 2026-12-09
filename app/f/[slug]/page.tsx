'use client';
import { FormEvent, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import Logo from '@/components/layout/Logo';
import type { FormField, PublicForm } from '@/types/api';

type Answers = Record<string, string | string[]>;

/** Anyone can open this page. No sign in, no navigation, nothing from the staff app. */
export default function PublicFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const [form, setForm] = useState<PublicForm | null>(null);
  const [gone, setGone] = useState(false);
  const [a, setA] = useState<Answers>({});
  const [hp, setHp] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    api<PublicForm>(`/public/forms/${slug}`)
      .then((f) => { setForm(f); document.title = f.title; })
      .catch(() => setGone(true));
  }, [slug]);

  const set = (k: string, v: string | string[]) => setA((x) => ({ ...x, [k]: v }));
  const toggle = (k: string, opt: string) => {
    const cur = (a[k] as string[] | undefined) ?? [];
    set(k, cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt]);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    const miss = form!.fields.find((f) => f.type === 'CHECKBOXES' && f.required && !((a[f.key] as string[] | undefined)?.length));
    if (miss) { setErr(`${miss.label}: pick at least one.`); return; }
    setBusy(true);
    try {
      await api(`/public/forms/${slug}/responses`, { method: 'POST', body: { answers: a, website: hp } });
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  const shell = (children: React.ReactNode) => (
    <div className="pf">
      <div className="pf-in">
        <div className="pf-logo"><Logo height={36} /></div>
        <div className="pf-card">{children}</div>
      </div>
    </div>
  );

  if (gone) return shell(<><h1>Form not found</h1><p className="pf-desc">This link is not right, or the form has been removed. Check the link you were given.</p></>);
  if (!form) return <div className="boot" aria-busy="true" />;
  if (sent) return shell(<><h1>Thank you</h1><p className="pf-desc">{form.successMessage || 'Your response has been sent.'}</p></>);
  if (!form.open) return shell(<><h1>{form.title}</h1><p className="pf-desc">This form is not accepting responses right now.</p></>);

  const input = (f: FormField) => {
    const v = (a[f.key] as string | undefined) ?? '';
    const common = { id: `q-${f.key}`, required: f.required, value: v, onChange: (e: { target: { value: string } }) => set(f.key, e.target.value) };
    switch (f.type) {
      case 'TEXTAREA': return <textarea {...common} rows={4} maxLength={5000} placeholder={f.placeholder} />;
      case 'EMAIL': return <input {...common} type="email" autoComplete="email" maxLength={200} placeholder={f.placeholder} />;
      case 'PHONE': return <input {...common} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder={f.placeholder} />;
      case 'NUMBER': return <input {...common} type="number" step="any" inputMode="decimal" placeholder={f.placeholder} />;
      case 'DATE': return <input {...common} type="date" />;
      case 'SELECT':
      case 'BRANCH':
        return (
          <select {...common}>
            <option value="">Select</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        );
      default: return <input {...common} type="text" maxLength={500} placeholder={f.placeholder} />;
    }
  };

  return shell(
    <form onSubmit={submit} noValidate={false}>
      <h1>{form.title}</h1>
      {form.description && <p className="pf-desc">{form.description}</p>}
      {err && <p className="err" role="alert">{err}</p>}

      {form.fields.map((f) => {
        const label = <>{f.label}{f.required && <span aria-hidden="true"> *</span>}</>;
        const help = f.help && <p className="pf-help">{f.help}</p>;
        if (f.type === 'RADIO' || f.type === 'CHECKBOXES') {
          return (
            <fieldset key={f.key} className="pf-group">
              <legend>{label}</legend>
              {f.options.map((o) => (
                <label key={o} className="pf-opt">
                  {f.type === 'RADIO' ? (
                    <input type="radio" name={f.key} value={o} required={f.required} checked={a[f.key] === o} onChange={() => set(f.key, o)} />
                  ) : (
                    <input type="checkbox" checked={((a[f.key] as string[] | undefined) ?? []).includes(o)} onChange={() => toggle(f.key, o)} />
                  )}
                  {o}
                </label>
              ))}
              {help}
            </fieldset>
          );
        }
        return (
          <div key={f.key} className="field">
            <label htmlFor={`q-${f.key}`}><span>{label}</span></label>
            {input(f)}
            {help}
          </div>
        );
      })}

      {/* Honeypot: hidden from people, filled in by bots. */}
      <div className="pf-hp" aria-hidden="true">
        <label>Leave this empty<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
      </div>

      <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending' : 'Send'}</button>
    </form>,
  );
}
