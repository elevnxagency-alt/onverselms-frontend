'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import { ROLE_LABEL, ROLE_ORDER, hasBranch } from '@/lib/roles';
import type { Role, StudentsResponse } from '@/types/api';
import { useModalForm } from './useModalForm';

interface Props {
  /** Students that already have an account, so they are not offered twice. */
  takenStudentIds: string[];
  onClose: () => void;
  onDone: () => void;
}

export default function NewUserModal({ takenStudentIds, onClose, onDone }: Props) {
  const [branches, setBranches] = useState<string[]>([]);
  const [students, setStudents] = useState<StudentsResponse['rows']>([]);
  useEffect(() => {
    api<string[]>('/branches').then(setBranches).catch(() => {});
    api<StudentsResponse>('/students').then((r) => setStudents(r.rows)).catch(() => {});
  }, []);

  const { f, err, set, go } = useModalForm(
    { role: 'COUNSELLOR', displayName: '', username: '', password: '', branch: '', studentId: '' },
    (v) => {
      const role = v.role as Role;
      return api('/users', {
        method: 'POST',
        body: {
          role,
          displayName: v.displayName,
          username: v.username,
          password: v.password,
          branch: hasBranch(role) ? v.branch : undefined,
          studentId: role === 'STUDENT' ? v.studentId : undefined,
        },
      });
    },
    onDone,
  );
  const role = f.role as Role;
  const free = students.filter((s) => !takenStudentIds.includes(s._id));

  return (
    <Modal title="Create account" onClose={onClose}>
      <form onSubmit={go}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Role">
          <select value={f.role} onChange={set('role')}>
            {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </Field>
        {hasBranch(role) && (
          <Field label="Branch">
            <input list="branches" value={f.branch} onChange={set('branch')} required placeholder="They will only see students of this branch" />
            <datalist id="branches">{branches.map((b) => <option key={b} value={b} />)}</datalist>
          </Field>
        )}
        {role === 'STUDENT' && (
          <Field label="Student">
            <select value={f.studentId} onChange={set('studentId')} required>
              <option value="">Pick a student</option>
              {free.map((s) => <option key={s._id} value={s._id}>{s.code}, {s.fullName || s.name}</option>)}
            </select>
          </Field>
        )}
        <Field label={role === 'STUDENT' ? 'Name, leave empty to use the student name' : 'Name'}>
          <input value={f.displayName} onChange={set('displayName')} required={role !== 'STUDENT'} />
        </Field>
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
