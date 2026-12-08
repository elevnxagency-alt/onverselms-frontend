'use client';
import { FormEvent, useEffect, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import type { Student } from '@/types/api';

interface Props {
  student?: Student;
  closers?: string[];
  onClose: () => void;
  onSaved: (s: Student) => void;
}

const SOURCES = ['Instagram', 'Facebook', 'Friend / Referral', 'YouTube', 'Walk-in'];
const EDUCATION = ['Plus two', 'Degree', 'Diploma', 'Postgraduate'];

export default function ProfileForm({ student, closers = [], onClose, onSaved }: Props) {
  const adding = !student;
  const [f, setF] = useState({
    name: student?.name ?? '',
    fullName: student?.fullName ?? '',
    phone: student?.phone ?? '',
    email: student?.email ?? '',
    dob: student?.dob ? student.dob.slice(0, 10) : '',
    address: student?.address ?? '',
    guardianName: student?.guardianName ?? '',
    guardianRelation: student?.guardianRelation ?? '',
    guardianPhone: student?.guardianPhone ?? '',
    education: student?.education ?? '',
    careerGoal: student?.careerGoal ?? '',
    source: student?.source ?? '',
    branch: student?.branch ?? '',
    totalFee: 51000 as number | string,
    closer: '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [branches, setBranches] = useState<string[]>([]);
  useEffect(() => { api<string[]>('/branches').then(setBranches).catch(() => {}); }, []);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const { totalFee, closer, ...profile } = f;
    const body = adding ? { ...profile, name: f.name || f.fullName, totalFee: Number(totalFee) || 0, closer } : profile;
    try {
      onSaved(await api<Student>(student ? `/students/${student._id}` : '/students', { method: student ? 'PATCH' : 'POST', body }));
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title={adding ? 'Add student' : 'Edit student details'} onClose={onClose} wide>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="row2">
          <Field label="Name on the fee sheet"><input value={f.name} onChange={set('name')} required placeholder="Short name" /></Field>
          <Field label="Full name, as on ID"><input value={f.fullName} onChange={set('fullName')} /></Field>
        </div>
        <div className="row3">
          <Field label="Phone"><input value={f.phone} onChange={set('phone')} inputMode="tel" /></Field>
          <Field label="Email"><input type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="Date of birth"><input type="date" value={f.dob} onChange={set('dob')} /></Field>
        </div>
        <Field label="Address"><textarea rows={2} value={f.address} onChange={set('address')} /></Field>
        <div className="row3">
          <Field label="Guardian name"><input value={f.guardianName} onChange={set('guardianName')} /></Field>
          <Field label="Relationship"><input value={f.guardianRelation} onChange={set('guardianRelation')} placeholder="Father, mother, husband" /></Field>
          <Field label="Guardian phone"><input value={f.guardianPhone} onChange={set('guardianPhone')} inputMode="tel" /></Field>
        </div>
        <div className="row2">
          <Field label="Highest education">
            <input list="edu" value={f.education} onChange={set('education')} />
            <datalist id="edu">{EDUCATION.map((x) => <option key={x} value={x} />)}</datalist>
          </Field>
          <Field label="Heard about Onverse from">
            <input list="src" value={f.source} onChange={set('source')} />
            <datalist id="src">{SOURCES.map((x) => <option key={x} value={x} />)}</datalist>
          </Field>
        </div>
        <div className="row2">
          <Field label="Career goal"><input value={f.careerGoal} onChange={set('careerGoal')} /></Field>
          <Field label="Branch">
            <input list="branches" value={f.branch} onChange={set('branch')} placeholder="Counsellors and tutors see their own branch" />
            <datalist id="branches">{branches.map((b) => <option key={b} value={b} />)}</datalist>
          </Field>
        </div>
        {adding && (
          <div className="row2">
            <Field label="Total fee in rupees"><input type="number" min="0" value={f.totalFee} onChange={set('totalFee')} /></Field>
            <Field label="Closer">
              <input list="closers" value={f.closer} onChange={set('closer')} />
              <datalist id="closers">{closers.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{adding ? 'Add student' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}
