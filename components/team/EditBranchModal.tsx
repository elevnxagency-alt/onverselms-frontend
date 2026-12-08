'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import type { User } from '@/types/api';
import { useModalForm } from './useModalForm';

export default function EditBranchModal({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: () => void }) {
  const [branches, setBranches] = useState<string[]>([]);
  useEffect(() => { api<string[]>('/branches').then(setBranches).catch(() => {}); }, []);
  const { f, err, set, go } = useModalForm(
    { branch: user.branch ?? '' },
    (v) => api(`/users/${user.id}`, { method: 'PATCH', body: v }),
    onDone,
  );
  return (
    <Modal title={`Branch for ${user.displayName || user.username}`} onClose={onClose}>
      <form onSubmit={go}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Branch">
          <input list="branches" value={f.branch} onChange={set('branch')} required />
          <datalist id="branches">{branches.map((b) => <option key={b} value={b} />)}</datalist>
        </Field>
        <p className="muted" style={{ fontSize: 'var(--t-sm)' }}>They see the new branch's students the next time they open a page.</p>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Save branch</button>
        </div>
      </form>
    </Modal>
  );
}
