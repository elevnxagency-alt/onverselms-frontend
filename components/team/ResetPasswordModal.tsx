'use client';
import { api } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import type { User } from '@/types/api';
import { useModalForm } from './useModalForm';

export default function ResetPasswordModal({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: () => void }) {
  const { f, err, set, go } = useModalForm(
    { password: '' },
    (v) => api(`/users/${user.id}/reset-password`, { method: 'POST', body: v }),
    onDone,
  );
  return (
    <Modal title={`Reset password for ${user.username}`} onClose={onClose}>
      <form onSubmit={go}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="New password, at least 6 characters"><input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" required /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Reset password</button>
        </div>
      </form>
    </Modal>
  );
}
