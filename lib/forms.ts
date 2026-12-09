import { dob } from '@/lib/format';
import type { FormDef, FormFieldType, FormResponseRow } from '@/types/api';

export const FIELD_TYPES: FormFieldType[] = [
  'TEXT', 'TEXTAREA', 'EMAIL', 'PHONE', 'NUMBER', 'DATE', 'SELECT', 'RADIO', 'CHECKBOXES', 'BRANCH',
];

export const TYPE_LABEL: Record<FormFieldType, string> = {
  TEXT: 'Short answer',
  TEXTAREA: 'Long answer',
  EMAIL: 'Email',
  PHONE: 'Phone number',
  NUMBER: 'Number',
  DATE: 'Date',
  SELECT: 'Dropdown',
  RADIO: 'Pick one',
  CHECKBOXES: 'Pick several',
  BRANCH: 'Branch',
};

/** Question types that need a list of choices. Branch does not: its choices are the branches in use. */
export const hasChoices = (t: FormFieldType) => t === 'SELECT' || t === 'RADIO' || t === 'CHECKBOXES';

/** The public link for a form, on this site. */
export const publicUrl = (slug: string) => `${typeof window !== 'undefined' ? window.location.origin : ''}/f/${slug}`;

/** One answer as text. Dates read the way the rest of the app shows them. */
export const answerText = (type: FormFieldType, v?: string | string[]) => {
  if (v == null || v === '') return '';
  if (Array.isArray(v)) return v.join(', ');
  return type === 'DATE' ? dob(v) : v;
};

export interface Column { key: string; label: string; type: FormFieldType }

/**
 * The columns of the responses table: the form's questions as they are now, then any question that has since
 * been deleted but still has answers, so nothing a person wrote disappears from view.
 */
export function columnsFor(form: FormDef, rows: FormResponseRow[]): Column[] {
  const asked = form.fields.filter((f) => !(form.branch && f.type === 'BRANCH'));
  const cols: Column[] = asked.map((f) => ({ key: f.key, label: f.label, type: f.type }));
  const known = new Set(form.fields.map((f) => f.key));
  for (const r of rows) {
    for (const a of r.answers) {
      if (!known.has(a.key)) {
        known.add(a.key);
        cols.push({ key: a.key, label: `${a.label} (removed question)`, type: a.type });
      }
    }
  }
  return cols;
}

export const answerOf = (r: FormResponseRow, key: string) => r.answers.find((a) => a.key === key);

const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;

/** CSV that opens correctly in Excel, including Malayalam and other non-Latin text (hence the BOM). */
export function responsesCsv(form: FormDef, rows: FormResponseRow[]): string {
  const cols = columnsFor(form, rows);
  const head = ['Submitted', 'Branch', ...cols.map((c) => c.label)];
  const body = rows.map((r) => [
    new Date(r.createdAt).toLocaleString('en-IN'),
    r.branch ?? '',
    ...cols.map((c) => answerText(c.type, answerOf(r, c.key)?.value)),
  ]);
  return '\uFEFF' + [head, ...body].map((r) => r.map(cell).join(',')).join('\r\n');
}

/** Copies text. Falls back for plain-http pages, where the clipboard API is not available. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}
