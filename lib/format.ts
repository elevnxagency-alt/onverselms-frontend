import type { DisplayStatus, StudentStatus } from '@/types/api';

export const inr = (n?: number | null) => '₹' + new Intl.NumberFormat('en-IN').format(Math.round(n || 0));

/** Short rupees for chart labels: ₹6.9L, ₹50k, ₹800. */
export const inrShort = (n: number) => {
  const a = Math.abs(n), sign = n < 0 ? '-' : '';
  const t = (x: number) => (x >= 100 ? x.toFixed(0) : x.toFixed(1)).replace(/\.0$/, '');
  if (a >= 1e7) return `${sign}₹${t(a / 1e7)}Cr`;
  if (a >= 1e5) return `${sign}₹${t(a / 1e5)}L`;
  if (a >= 1e3) return `${sign}₹${t(a / 1e3)}k`;
  return `${sign}₹${Math.round(a)}`;
};

/** 0.7284 -> "72.8%". null -> a dash. */
export const pct = (v?: number | null, digits = 1) => (v == null ? '—' : `${(v * 100).toFixed(digits)}%`);

export const day = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No date';

export const stamp = (d: string) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const LABEL: Record<DisplayStatus, string> = { PAID: 'Paid in full', PENDING: 'Fee pending', ON_HOLD: 'On hold', DROPPED: 'Dropped' };
export const statusLabel = (s: DisplayStatus) => LABEL[s] ?? s;

export const dob = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Not added';

const ENROL: Record<StudentStatus, string> = { ACTIVE: 'Active', ON_HOLD: 'On hold', DROPPED: 'Dropped out' };
export const enrolLabel = (s: StudentStatus) => ENROL[s] ?? s;

/** Age in whole years from a stored date of birth. */
export const age = (d?: string | null) => {
  if (!d) return null;
  const b = new Date(d), n = new Date();
  let a = n.getFullYear() - b.getUTCFullYear();
  if (n.getMonth() < b.getUTCMonth() || (n.getMonth() === b.getUTCMonth() && n.getDate() < b.getUTCDate())) a--;
  return a;
};
