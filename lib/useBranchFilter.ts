'use client';
import { useEffect, useState } from 'react';

const KEY = 'onverse_branch_filter';
/** Filter value for students that have no branch yet. */
export const NO_BRANCH = '__none';

/** Superadmin's branch filter, remembered so Students and Fee collection stay in step. '' means all branches. */
export function useBranchFilter(): [string, (v: string) => void] {
  const [v, setV] = useState('');
  useEffect(() => {
    try { setV(localStorage.getItem(KEY) ?? ''); } catch { /* private mode: the filter just resets */ }
  }, []);
  return [
    v,
    (next: string) => {
      setV(next);
      try { next ? localStorage.setItem(KEY, next) : localStorage.removeItem(KEY); } catch { /* ignore */ }
    },
  ];
}

export const inBranch = (filter: string, branch?: string) =>
  !filter || (filter === NO_BRANCH ? !branch : branch === filter);
