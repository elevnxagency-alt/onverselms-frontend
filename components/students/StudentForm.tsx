'use client';
import { FormEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import CoursePicker from '@/components/courses/CoursePicker';
import type { Student, StudentStatus } from '@/types/api';

interface Props {
  student?: Student;
  closers?: string[];
  onClose: () => void;
  onSaved: (s: Student) => void;
}

interface FormState {
  name: string;
  phone: string;
  totalFee: number | string;
  closer: string;
  status: StudentStatus;
  statusNote: string;
  remark: string;
  mode: 'ONLINE' | 'OFFLINE';
}

export default function StudentForm({ student, closers = [], onClose, onSaved }: Props) {
  const [f, setF] = useState<FormState>({
    name: student?.name ?? '',
    phone: student?.phone ?? '',
    totalFee: student?.totalFee ?? 51000,
    closer: student?.closer ?? '',
    status: student?.status ?? 'ACTIVE',
    statusNote: student?.statusNote ?? '',
    remark: student?.remark ?? '',
    mode: student?.mode ?? 'ONLINE',
  });
  const [courseIds, setCourseIds] = useState<string[]>(student?.courseIds ?? []);
  const [err, setErr] = useState('');
  const set = (k: keyof FormState) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    const body = { name: f.name, phone: f.phone, totalFee: Number(f.totalFee) || 0, closer: f.closer, status: f.status, statusNote: f.statusNote, remark: f.remark, mode: f.mode, courseIds };
    try {
      onSaved(await api<Student>(student ? `/students/${student._id}` : '/students', { method: student ? 'PATCH' : 'POST', body }));
    } catch (x) {
      setErr(errMsg(x));
    }
  }

  return (
    <Modal title={student ? 'Edit student' : 'Add student'} onClose={onClose}>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Name"><input value={f.name} onChange={set('name')} required /></Field>
        <div className="row2">
          <Field label="Phone"><input value={f.phone} onChange={set('phone')} inputMode="tel" /></Field>
          <Field label="Total fee in rupees"><input type="number" min="0" value={f.totalFee} onChange={set('totalFee')} /></Field>
        </div>
        <div className="row2">
          <Field label="Closer">
            <input list="closers" value={f.closer} onChange={set('closer')} />
            <datalist id="closers">{closers.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Enrolment">
            <select value={f.status} onChange={set('status')}>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On hold</option>
              <option value="DROPPED">Dropped</option>
            </select>
          </Field>
        </div>
        {f.status !== 'ACTIVE' && (
          <Field label="Reason"><input value={f.statusNote} onChange={set('statusNote')} placeholder="Why is this student on hold or dropped?" /></Field>
        )}
        <Field label="Class type">
          <select value={f.mode} onChange={set('mode')}>
            <option value="ONLINE">Online</option>
            <option value="OFFLINE">Offline (also gets tasks)</option>
          </select>
        </Field>
        <CoursePicker value={courseIds} onChange={setCourseIds} />
        <Field label="Remark"><textarea rows={2} value={f.remark} onChange={set('remark')} /></Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">{student ? 'Save changes' : 'Add student'}</button>
        </div>
      </form>
    </Modal>
  );
}
