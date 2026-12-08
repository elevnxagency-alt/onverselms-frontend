'use client';
import { ReactNode, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import { age, day, dob, inr } from '@/lib/format';
import { EnrolPill, StatusPill } from '@/components/ui';
import { useMe } from '@/components/layout/MeContext';
import { canEdit } from '@/lib/roles';
import ProfileForm from '@/components/students/ProfileForm';
import DropModal from '@/components/students/DropModal';
import type { StudentDetail } from '@/types/api';

const none = <span className="muted">Not added</span>;
const Item = ({ k, children, wide }: { k: string; children?: ReactNode; wide?: boolean }) => (
  <div className={wide ? 'wide' : undefined}><dt>{k}</dt><dd>{children || none}</dd></div>
);

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const admin = canEdit(useMe()?.role);
  const [s, setS] = useState<StudentDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [toast, setToast] = useState('');

  const load = useCallback(() => api<StudentDetail>(`/students/${id}`).then(setS), [id]);
  useEffect(() => { load(); }, [load]);
  if (!s) return null;

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  const dropped = s.status === 'DROPPED';
  const years = age(s.dob);

  async function reinstate() {
    if (!window.confirm(`Bring ${s!.name} back onto the course?`)) return;
    try {
      await api(`/students/${id}/reinstate`, { method: 'POST' });
      say(`${s!.name} is back on the course.`);
      load();
    } catch (x) {
      say(errMsg(x));
    }
  }

  return (
    <>
      <Link href="/students" className="back">Back to students</Link>
      <div className="head">
        <div>
          <h1>{s.fullName || s.name}</h1>
          <div className="facts">
            <span><b>{s.code}</b>Student ID</span>
            <span><b><EnrolPill s={s.status} /></b>Enrolment</span>
            <span><b>{s.closer || 'None'}</b>Closer</span>
            <span><b>{s.branch || 'None'}</b>Branch</span>
            {years !== null && <span><b>{years}</b>Age</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href={`/fees/${s._id}`} className="btn">Fee record</Link>
          {admin && (dropped ? <button className="btn" onClick={reinstate}>Reinstate</button> : <button className="btn btn-drop" onClick={() => setDropping(true)}>Drop out</button>)}
          {admin && <button className="btn btn-primary" onClick={() => setEditing(true)}>Edit details</button>}
        </div>
      </div>

      {toast && <p className="err" role="status">{toast}</p>}
      {dropped && (
        <div className="dropbar">
          <span><b>Dropped out{s.droppedOn ? ` on ${day(s.droppedOn)}` : ''}.</b> {s.statusNote || 'No reason added.'}</span>
        </div>
      )}

      <section className="sec-line">
        <h2>Contact</h2>
        <dl className="dl">
          <Item k="Full name, as on ID">{s.fullName}</Item>
          <Item k="Phone">{s.phone && <a href={`tel:${s.phone}`}>{s.phone}</a>}</Item>
          <Item k="Email">{s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}</Item>
          {s.altPhone && <Item k="Other number on the fee sheet">{s.altPhone}</Item>}
          <Item k="Address" wide>{s.address}</Item>
        </dl>
      </section>

      <section className="sec-line">
        <h2>Guardian</h2>
        <dl className="dl">
          <Item k="Name">{s.guardianName}</Item>
          <Item k="Relationship">{s.guardianRelation}</Item>
          <Item k="Phone">{s.guardianPhone && <a href={`tel:${s.guardianPhone}`}>{s.guardianPhone}</a>}</Item>
        </dl>
      </section>

      <section className="sec-line">
        <h2>Background</h2>
        <dl className="dl">
          <Item k="Date of birth">{s.dob ? `${dob(s.dob)}${years !== null ? `, ${years} years old` : ''}` : null}</Item>
          <Item k="Highest education">{s.education}</Item>
          <Item k="Heard about Onverse from">{s.source}</Item>
          <Item k="Contact form sent">{s.registeredOn ? day(s.registeredOn) : null}</Item>
          <Item k="Career goal" wide>{s.careerGoal}</Item>
        </dl>
      </section>

      <section className="sec-line">
        <h2>Fees</h2>
        <div className="money" style={{ marginBottom: 16 }}>
          <div><span className="muted">Total fee</span><b className="num">{s.totalFee ? inr(s.totalFee) : 'Not set'}</b></div>
          <div><span className="muted">Paid so far</span><b className="num">{inr(s.paid)}</b></div>
          <div><span className="muted">Balance</span><b className="num">{dropped ? 'Closed' : inr(s.balance)}</b></div>
        </div>
        <p><StatusPill s={s.displayStatus} /> <Link href={`/fees/${s._id}`} className="btn-danger-text" style={{ marginLeft: 12 }}>See payments</Link></p>
      </section>

      {admin && editing && <ProfileForm student={s} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); say('Details saved.'); load(); }} />}
      {admin && dropping && <DropModal student={s} onClose={() => setDropping(false)} onDone={(m) => { setDropping(false); say(m); load(); }} />}
    </>
  );
}
