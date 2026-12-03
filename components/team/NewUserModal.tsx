'use client';
import { api } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import { useModalForm } from './useModalForm';

export default function NewUserModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { f, err, set, go } = useModalForm(
    { displayName: '', username: '', password: '' },
    (v) => api('/users', { method: 'POST', body: v }),
    onDone,
  );
  return (
    <Modal title="Create account" onClose={onClose}>
      <form onSubmit={go}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Name"><input value={f.displayName} onChange={set('displayName')} required /></Field>
        <Field label="Username"><input value={f.username} onChange={set('username')} autoComplete="off" required /></Field>
        <Field label="Password, at least 6 characters"><input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" required /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Create account</button>
        </div>
      </form>
    </Modal>
  );
}
