'use client';
import { api } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import { useModalForm } from './useModalForm';

export default function ChangePasswordModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { f, err, set, go } = useModalForm(
    { current: '', next: '' },
    (v) => api('/auth/change-password', { method: 'POST', body: v }),
    onDone,
  );
  return (
    <Modal title="Change my password" onClose={onClose}>
      <form onSubmit={go}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Current password"><input type="password" value={f.current} onChange={set('current')} autoComplete="current-password" required /></Field>
        <Field label="New password, at least 6 characters"><input type="password" value={f.next} onChange={set('next')} autoComplete="new-password" required /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Change password</button>
        </div>
      </form>
    </Modal>
  );
}
