'use client';
import { NO_BRANCH } from '@/lib/useBranchFilter';

/** Superadmin only. Lists every branch in use, plus the students that have none yet. */
export default function BranchFilter({ branches, value, onChange, hasUnassigned }: {
  branches: string[];
  value: string;
  onChange: (v: string) => void;
  hasUnassigned: boolean;
}) {
  return (
    <select aria-label="Filter by branch" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All branches</option>
      {branches.map((b) => <option key={b} value={b}>{b}</option>)}
      {hasUnassigned && <option value={NO_BRANCH}>No branch</option>}
    </select>
  );
}
