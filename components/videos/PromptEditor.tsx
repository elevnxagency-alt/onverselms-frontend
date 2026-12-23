'use client';
import { ChangeEvent, useState } from 'react';
import { Field } from '@/components/ui';
import { readPromptSheet, SheetSection } from '@/lib/promptSheet';
import type { Prompt } from '@/types/api';

/** The prompts of one video: type them in, or pull them out of a prompt sheet PDF. */
export default function PromptEditor({ value, onChange, disabled }: { value: Prompt[]; onChange: (v: Prompt[]) => void; disabled?: boolean }) {
  const [sections, setSections] = useState<SheetSection[]>([]);
  const [msg, setMsg] = useState('');

  const set = (i: number, patch: Partial<Prompt>) => onChange(value.map((p, n) => (n === i ? { ...p, ...patch } : p)));

  async function read(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSections([]);
    setMsg('Reading the PDF');
    try {
      const found = await readPromptSheet(file);
      setSections(found);
      setMsg(found.length ? '' : 'No prompts found in that PDF. Add them by hand instead.');
    } catch {
      setMsg('That PDF could not be read. Add the prompts by hand instead.');
    }
  }

  function add(i: string) {
    if (i === '') return;
    const s = sections[Number(i)];
    onChange([...value, ...s.prompts].slice(0, 50));
    setMsg(`Added ${s.prompts.length} from Video ${s.video}. Check them, then save.`);
  }

  return (
    <fieldset className="field" disabled={disabled} style={{ border: 0, padding: 0 }}>
      <span>Prompts ({value.length})</span>
      {value.map((p, i) => (
        <div key={i} style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginBottom: 12 }}>
          <Field label="Prompt title"><input value={p.title} maxLength={120} required onChange={(e) => set(i, { title: e.target.value })} /></Field>
          <Field label="Prompt"><textarea rows={4} value={p.text} maxLength={5000} required onChange={(e) => set(i, { text: e.target.value })} /></Field>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => onChange(value.filter((_, n) => n !== i))}>Remove this prompt</button>
        </div>
      ))}
      <div><button type="button" className="btn btn-sm" onClick={() => onChange([...value, { title: '', text: '' }])}>Add a prompt</button></div>
      <Field label="Or import from a PDF"><input type="file" accept="application/pdf,.pdf" onChange={read} /></Field>
      {sections.length > 0 && (
        <Field label="Which part of the PDF belongs to this video?">
          <select value="" onChange={(e) => add(e.target.value)}>
            <option value="">Choose a part to add</option>
            {sections.map((s, i) => <option key={i} value={i}>Video {s.video}: {s.heading} ({s.prompts.length})</option>)}
          </select>
        </Field>
      )}
      {msg && <p className="muted" role="status">{msg}</p>}
    </fieldset>
  );
}
