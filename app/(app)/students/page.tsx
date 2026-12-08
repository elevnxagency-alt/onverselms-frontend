'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { day, enrolLabel } from '@/lib/format';
import { Empty, EnrolPill } from '@/components/ui';
import BranchFilter from '@/components/layout/BranchFilter';
import { useMe } from '@/components/layout/MeContext';
import { canEdit } from '@/lib/roles';
import { inBranch, useBranchFilter } from '@/lib/useBranchFilter';
import ProfileForm from '@/components/students/ProfileForm';
import ImportModal from '@/components/students/ImportModal';
import type { StudentRow, StudentStatus, StudentsResponse } from '@/types/api';

type Tab = 'ALL' | StudentStatus;
const TABS: Tab[] = ['ALL', 'ACTIVE', 'ON_HOLD', 'DROPPED'];

export default function Students() {
  const me = useMe();
  const admin = canEdit(me?.role);
  const [branch, setBranch] = useBranchFilter();
  const [data, setData] = useState<StudentsResponse | null>(null);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('ALL');
  const [source, setSource] = useState('');
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState('');
  const router = useRouter();

  const load = () => api<StudentsResponse>('/students').then(setData);
  useEffect(() => { load(); }, []);

  const sources = useMemo(() => [...new Set((data?.rows ?? []).map((r) => r.source).filter(Boolean))] as string[], [data]);
  // Counsellors and tutors only ever receive their own branch, so the filter only does work for superadmins.
  const inScope = useMemo(() => (data ? data.rows.filter((r) => !admin || inBranch(branch, r.branch)) : []), [data, admin, branch]);
  const rows = useMemo(() => {
    if (!data) return [];
    const n = q.trim().toLowerCase();
    return inScope
      .filter((r) =>
        (tab === 'ALL' || r.status === tab) &&
        (!source || r.source === source) &&
        (!n || [r.name, r.fullName, r.code, r.phone, r.email, r.guardianName, r.guardianPhone, r.education].some((v) => String(v ?? '').toLowerCase().includes(n))))
      .sort((a, b) => +new Date(b.registeredOn ?? 0) - +new Date(a.registeredOn ?? 0) || a.code.localeCompare(b.code));
  }, [data, inScope, q, tab, source]);

  const count = (t: Tab) => inScope.filter((r) => t === 'ALL' || r.status === t).length;
  const missing = inScope.filter((r) => !r.registeredOn && r.status !== 'DROPPED').length;
  const unassigned = data ? data.rows.filter((r) => !r.branch).length : 0;
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 6000); };

  const go = (r: StudentRow) => router.push(`/students/${r._id}`);

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Students</h1>
          <p className="muted">{admin ? 'Who they are, how to reach them and their guardian.' : `Students at the ${me?.branch ?? ''} branch.`}</p>
        </div>
        {admin && (
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn" onClick={() => setImporting(true)}>Import student details</button>
            <button className="btn btn-primary" onClick={() => setAdding(true)}>Add student</button>
          </div>
        )}
      </div>

      {toast && <p className="err" role="status">{toast}</p>}
      {admin && unassigned > 0 && !toast && (
        <p className="note" style={{ marginTop: 0 }}>{unassigned} {unassigned === 1 ? 'student has' : 'students have'} no branch, so no counsellor or tutor can see them. Open a student and edit details to set one.</p>
      )}
      {missing > 0 && !toast && !(admin && unassigned > 0) && (
        <p className="note" style={{ marginTop: 0 }}>{missing} {missing === 1 ? 'student has' : 'students have'} no contact form yet. Import the contact sheet to fill in their details.</p>
      )}

      <div className="filters">
        <input type="search" placeholder="Search name, phone or guardian" aria-label="Search students" value={q} onChange={(e) => setQ(e.target.value)} />
        {admin && data && <BranchFilter branches={data.branches} value={branch} onChange={setBranch} hasUnassigned={unassigned > 0} />}
        <div className="seg" role="group" aria-label="Filter by enrolment">
          {TABS.map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'ALL' ? 'All' : enrolLabel(t)} {count(t)}
            </button>
          ))}
        </div>
        {sources.length > 0 && (
          <select aria-label="Filter by where they heard about us" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">Any source</option>
            {sources.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </div>

      {!data ? null : rows.length === 0 ? <Empty>No students match. Clear the search or pick another filter.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Student</th>{admin && <th>Branch</th>}<th>Contact</th><th>Guardian</th><th>Education and goal</th><th>Heard from</th><th>Registered</th><th>Enrolment</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className={`click${r.status === 'DROPPED' ? ' row-dropped' : ''}`} tabIndex={0}
                  onClick={() => go(r)} onKeyDown={(e) => e.key === 'Enter' && go(r)}>
                  <td>
                    <span className="who">{r.fullName || r.name}</span>
                    <span className="sub">{r.code}{r.dob ? `, born ${new Date(r.dob).getUTCFullYear()}` : ''}</span>
                  </td>
                  {admin && <td className="nw">{r.branch || <span className="muted">None</span>}</td>}
                  <td>
                    {r.phone || <span className="muted">No phone</span>}
                    <span className="sub clip" title={r.email}>{r.email || 'No email'}</span>
                  </td>
                  <td>
                    {r.guardianName ? <>{r.guardianName}<span className="sub">{[r.guardianRelation, r.guardianPhone].filter(Boolean).join(', ')}</span></> : <span className="muted">Not added</span>}
                  </td>
                  <td>
                    {r.education || <span className="muted">Not added</span>}
                    {r.careerGoal ? <span className="sub clip" title={r.careerGoal}>{r.careerGoal}</span> : null}
                  </td>
                  <td className="nw">{r.source || <span className="muted">Not added</span>}</td>
                  <td className="nw">{r.registeredOn ? day(r.registeredOn) : <span className="muted">No form</span>}</td>
                  <td><EnrolPill s={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {admin && importing && <ImportModal kind="contacts" onClose={() => setImporting(false)} onDone={(m) => { setImporting(false); say(m); load(); }} />}
      {admin && adding && (
        <ProfileForm closers={data?.closers ?? []} onClose={() => setAdding(false)} onSaved={(s) => { setAdding(false); router.push(`/students/${s._id}`); }} />
      )}
    </>
  );
}
