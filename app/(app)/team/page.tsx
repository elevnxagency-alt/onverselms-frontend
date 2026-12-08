'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { day } from '@/lib/format';
import { ROLE_LABEL, ROLE_ORDER, hasBranch } from '@/lib/roles';
import NewUserModal from '@/components/team/NewUserModal';
import ChangePasswordModal from '@/components/team/ChangePasswordModal';
import ResetPasswordModal from '@/components/team/ResetPasswordModal';
import EditBranchModal from '@/components/team/EditBranchModal';
import type { Role, User } from '@/types/api';

type ModalState = null | 'new' | 'mine' | { reset: User } | { branch: User };

export default function Team() {
  const [users, setUsers] = useState<User[]>([]);
  const [me, setMe] = useState<User | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState('');
  const [role, setRole] = useState<'' | Role>('');
  const load = () => api<User[]>('/users').then(setUsers);
  useEffect(() => { load(); api<User>('/auth/me').then(setMe); }, []);
  const done = (msg: string) => { setModal(null); setToast(msg); load(); setTimeout(() => setToast(''), 4000); };

  async function toggle(u: User) {
    await api(`/users/${u.id}`, { method: 'PATCH', body: { active: !u.active } });
    load();
  }

  const shown = useMemo(() => users.filter((u) => !role || u.role === role), [users, role]);
  const takenStudentIds = useMemo(() => users.map((u) => u.studentId).filter(Boolean) as string[], [users]);
  const count = (r: Role) => users.filter((u) => u.role === r).length;

  return (
    <>
      <div className="bar-head">
        <div><h1 className="h-page">Team</h1><p className="muted">Give each person their own account. The role decides what they can open, and the audit log shows who did what.</p></div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn" onClick={() => setModal('mine')}>Change my password</button>
          <button className="btn btn-primary" onClick={() => setModal('new')}>Create account</button>
        </div>
      </div>
      {toast && <p className="err" role="status">{toast}</p>}
      <div className="filters">
        <div className="seg" role="group" aria-label="Filter by role">
          <button className={role === '' ? 'on' : ''} onClick={() => setRole('')}>All {users.length}</button>
          {ROLE_ORDER.filter((r) => count(r) > 0).map((r) => (
            <button key={r} className={role === r ? 'on' : ''} onClick={() => setRole(r)}>{ROLE_LABEL[r]} {count(r)}</button>
          ))}
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Branch</th><th>Created</th><th>Status</th><th /></tr></thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.displayName}
                  {me?.id === u.id ? <span className="sub">This is you</span> : null}
                  {u.role === 'STUDENT' && u.studentCode ? <span className="sub">{u.studentCode}</span> : null}
                </td>
                <td>{u.username}</td>
                <td className="nw">{ROLE_LABEL[u.role] ?? u.role}</td>
                <td className="nw">{hasBranch(u.role) ? u.branch || <span className="muted">Not set</span> : <span className="muted">{u.role === 'STUDENT' ? 'From student record' : 'All'}</span>}</td>
                <td>{day(u.createdAt)}</td>
                <td>{u.active ? 'Active' : 'Deactivated'}</td>
                <td className="r" style={{ whiteSpace: 'nowrap' }}>
                  {hasBranch(u.role) && <button className="btn btn-quiet" onClick={() => setModal({ branch: u })}>Change branch</button>}
                  <button className="btn btn-quiet" onClick={() => setModal({ reset: u })}>Reset password</button>
                  {me?.id !== u.id && <button className="btn btn-quiet" onClick={() => toggle(u)}>{u.active ? 'Deactivate' : 'Activate'}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modal === 'new' && <NewUserModal takenStudentIds={takenStudentIds} onClose={() => setModal(null)} onDone={() => done('Account created.')} />}
      {modal === 'mine' && <ChangePasswordModal onClose={() => setModal(null)} onDone={() => done('Password changed.')} />}
      {modal && typeof modal === 'object' && 'reset' in modal && (
        <ResetPasswordModal user={modal.reset} onClose={() => setModal(null)} onDone={() => done(`Password reset for ${modal.reset.username}.`)} />
      )}
      {modal && typeof modal === 'object' && 'branch' in modal && (
        <EditBranchModal user={modal.branch} onClose={() => setModal(null)} onDone={() => done(`Branch updated for ${modal.branch.username}.`)} />
      )}
    </>
  );
}
