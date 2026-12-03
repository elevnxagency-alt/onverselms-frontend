import type { DisplayStatus, StudentStatus } from '@/types/api';
import { enrolLabel, statusLabel } from '@/lib/format';

export default function StatusPill({ s }: { s: DisplayStatus }) {
  return <span className={`pill pill-${s}`}>{statusLabel(s)}</span>;
}

/** Enrolment (active, on hold, dropped out), as opposed to the fee status above. */
export function EnrolPill({ s }: { s: StudentStatus }) {
  return <span className={`pill pill-E${s}`}>{enrolLabel(s)}</span>;
}
