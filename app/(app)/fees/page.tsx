'use client';
import { MouseEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import { day, inr, statusLabel } from '@/lib/format';
import { Empty, StatusPill } from '@/components/ui';
import BranchFilter from '@/components/layout/BranchFilter';
import { useMe } from '@/components/layout/MeContext';
import { canEdit } from '@/lib/roles';
import { inBranch, useBranchFilter } from '@/lib/useBranchFilter';
import ImportModal from '@/components/students/ImportModal';
import PaymentForm from '@/components/students/PaymentForm';
import DropModal from '@/components/students/DropModal';
import type { DisplayStatus, StudentRow, StudentsResponse } from '@/types/api';

type Tab = 'ALL' | DisplayStatus;
const TABS: Tab[] = ['ALL', 'PENDING', 'PAID', 'ON_HOLD', 'DROPPED'];
const stop = (e: MouseEvent) => e.stopPropagation();

export default function Fees() {
  const me = useMe();
  const admin = canEdit(me?.role);
  const [branch, setBranch] = useBranchFilter();
  const [data, setData] = useState<StudentsResponse | null>(null);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('ALL');
  const [closer, setCloser] = useState('');
  const [importing, setImporting] = useState(false);
  const [paying, setPaying] = useState<StudentRow | null>(null);
  const [dropping, setDropping] = useState<StudentRow | null>(null);
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);
  const router = useRouter();

  const load = () => api<StudentsResponse>('/students').then((r) => { setData(r); setTimeout(() => setReady(true), 80); });
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('status') as Tab | null;
    if (s && TABS.includes(s)) setTab(s);
    load();
  }, []);

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 6000); };

  // Counsellors and tutors only ever receive their own branch, so the filter only does work for superadmins.
  const inScope = useMemo(() => (data ? data.rows.filter((r) => !admin || inBranch(branch, r.branch)) : []), [data, admin, branch]);
  const rows = useMemo(() => {
    if (!data) return [];
    const n = q.trim().toLowerCase();
    return inScope.filter((r) =>
      (tab === 'ALL' || r.displayStatus === tab) &&
      (!closer || r.closer === closer) &&
      (!n || [r.name, r.fullName, r.code, r.phone].some((v) => String(v ?? '').toLowerCase().includes(n))));
  }, [data, inScope, q, tab, closer]);

  const count = (t: Tab) => inScope.filter((r) => t === 'ALL' || r.displayStatus === t).length;
  const unassigned = data ? data.rows.filter((r) => !r.branch).length : 0;
  const owed = (r: StudentRow) => (r.displayStatus === 'DROPPED' ? 0 : r.balance);
  const totals = rows.reduce((a, r) => ({ fee: a.fee + r.totalFee, paid: a.paid + r.paid, balance: a.balance + owed(r) }), { fee: 0, paid: 0, balance: 0 });

  async function reinstate(r: StudentRow) {
    if (!window.confirm(`Bring ${r.name} back onto the course?`)) return;
    try {
      await api(`/students/${r._id}/reinstate`, { method: 'POST' });
      say(`${r.name} is back on the course.`);
      load();
    } catch (x) {
      say(errMsg(x));
    }
  }

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Fee collection</h1>
          <p className="muted">{admin ? 'Booking fees, installments and what each student still owes.' : `Fees for students at the ${me?.branch ?? ''} branch.`}</p>
        </div>
        {admin && <button className="btn" onClick={() => setImporting(true)}>Import fee sheet</button>}
      </div>

      {toast && <p className="err" role="status">{toast}</p>}
      <div className="filters">
        <input type="search" placeholder="Search name, ID or phone" aria-label="Search fee records" value={q} onChange={(e) => setQ(e.target.value)} />
        {admin && data && <BranchFilter branches={data.branches} value={branch} onChange={setBranch} hasUnassigned={unassigned > 0} />}
        <div className="seg" role="group" aria-label="Filter by status">
          {TABS.map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'ALL' ? 'All' : statusLabel(t)} {count(t)}
            </button>
          ))}
        </div>
        {data && data.closers.length > 0 && (
          <select aria-label="Filter by closer" value={closer} onChange={(e) => setCloser(e.target.value)}>
            <option value="">All closers</option>
            {data.closers.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </div>

      {!data ? null : rows.length === 0 ? <Empty>No fee records match. Clear the search or pick another status.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>{admin && <th>Branch</th>}<th>Closer</th><th className="r">Total fee</th><th className="r">Booking</th><th className="r">Installments</th>
                <th className="r">Paid</th><th className="r">Balance</th><th>Status</th>{admin && <th><span className="sr">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const dropped = r.displayStatus === 'DROPPED';
                const note = dropped ? r.statusNote || r.remark : r.remark;
                return (
                  <tr key={r._id} className={`click${dropped ? ' row-dropped' : ''}`} tabIndex={0}
                    onClick={() => router.push(`/fees/${r._id}`)} onKeyDown={(e) => e.key === 'Enter' && router.push(`/fees/${r._id}`)}>
                    <td>
                      <span className="who">{r.name}</span>
                      <span className="sub">{r.code}{r.phone ? `, ${r.phone}` : ''}</span>
                      {note ? <span className="sub clip" title={note}>{note}</span> : null}
                    </td>
                    {admin && <td className="nw">{r.branch || <span className="muted">None</span>}</td>}
                    <td>{r.closer || 'None'}</td>
                    <td className="r num">{r.totalFee ? inr(r.totalFee) : <span className="muted">Not set</span>}</td>
                    <td className="r num">{r.bookingPaid ? inr(r.booking) : <span className="muted">None</span>}</td>
                    <td className="r num">
                      {r.installmentStarted ? inr(r.inst) : <span className="muted">None</span>}
                      {r.instCount > 0 && <span className="sub" title={r.lastPaidOn ? `Last paid ${day(r.lastPaidOn)}` : undefined}>{r.instCount} paid</span>}
                    </td>
                    <td className="r num">
                      {inr(r.paid)}
                      <div className="meter"><i style={{ '--v': ready && r.totalFee ? Math.min(r.paid / r.totalFee, 1) : 0 } as React.CSSProperties} /></div>
                    </td>
                    <td className="r num">{dropped ? <span className="muted">Closed</span> : inr(r.balance)}</td>
                    <td><StatusPill s={r.displayStatus} /></td>
                    {admin && <td className="acts-cell" onClick={stop} onKeyDown={(e) => e.stopPropagation()}>
                      <div className="acts">
                        {dropped ? (
                          <button className="btn btn-sm btn-quiet" onClick={() => reinstate(r)}>Reinstate</button>
                        ) : (
                          <>
                            <button className="btn btn-sm btn-ink" onClick={() => setPaying(r)}>Add payment</button>
                            <button className="btn btn-sm btn-quiet btn-drop" onClick={() => setDropping(r)}>Drop out</button>
                          </>
                        )}
                      </div>
                    </td>}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td><b>Total, {rows.length} {rows.length === 1 ? 'student' : 'students'}</b></td>{admin && <td />}<td />
                <td className="r num"><b>{inr(totals.fee)}</b></td><td /><td />
                <td className="r num"><b>{inr(totals.paid)}</b></td>
                <td className="r num"><b>{inr(totals.balance)}</b></td><td />{admin && <td />}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {admin && importing && (
        <ImportModal kind="fees" onClose={() => setImporting(false)} onDone={(m) => { setImporting(false); say(m); load(); }} />
      )}
      {paying && (
        <PaymentForm
          studentId={paying._id}
          student={{ name: paying.name, code: paying.code, totalFee: paying.totalFee, paid: paying.paid, balance: paying.balance, bookingPaid: paying.bookingPaid }}
          onClose={() => setPaying(null)}
          onSaved={(m) => { setPaying(null); say(m); load(); }}
        />
      )}
      {dropping && (
        <DropModal student={dropping} onClose={() => setDropping(null)} onDone={(m) => { setDropping(null); say(m); load(); }} />
      )}
    </>
  );
}
