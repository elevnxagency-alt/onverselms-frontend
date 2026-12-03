'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { day } from '@/lib/format';
import NewUserModal from '@/components/team/NewUserModal';
import ChangePasswordModal from '@/components/team/ChangePasswordModal';
import ResetPasswordModal from '@/components/team/ResetPasswordModal';
import type { User } from '@/types/api';

type ModalState = null | 'new' | 'mine' | User;

export default function Team() {
  const [users, setUsers] = useState<User[]>([]);
  const [me, setMe] = useState<User | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState('');
  const load = () => api<User[]>('/users').then(setUsers);
  useEffect(() => { load(); api<User>('/auth/me').then(setMe); }, []);
  const done = (msg: string) => { setModal(null); setToast(msg); load(); setTimeout(() => setToast(''), 4000); };

  async function toggle(u: User) {
    await api(`/users/${u.id}`, { method: 'PATCH', body: { active: !u.active } });
    load();
  }

  return (
    <>
      <div className="bar-head">
        <div><h1 className="h-page">Team</h1><p className="muted">Give each person their own account so the audit log shows who did what.</p></div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn" onClick={() => setModal('mine')}>Change my password</button>
          <button className="btn btn-primary" onClick={() => setModal('new')}>Create account</button>
        </div>
      </div>
      {toast && <p className="err" role="status">{toast}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Username</th><th>Created</th><th>Status</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.displayName}{me?.id === u.id ? <span className="sub">This is you</span> : null}</td>
                <td>{u.username}</td>
                <td>{day(u.createdAt)}</td>
                <td>{u.active ? 'Active' : 'Deactivated'}</td>
                <td className="r" style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-quiet" onClick={() => setModal(u)}>Reset password</button>
                  {me?.id !== u.id && <button className="btn btn-quiet" onClick={() => toggle(u)}>{u.active ? 'Deactivate' : 'Activate'}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modal === 'new' && <NewUserModal onClose={() => setModal(null)} onDone={() => done('Account created.')} />}
      {modal === 'mine' && <ChangePasswordModal onClose={() => setModal(null)} onDone={() => done('Password changed.')} />}
      {modal && typeof modal === 'object' && (
        <ResetPasswordModal user={modal} onClose={() => setModal(null)} onDone={() => done(`Password reset for ${modal.username}.`)} />
      )}
    </>
  );
}
