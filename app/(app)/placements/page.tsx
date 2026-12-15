'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Empty } from '@/components/ui';
import PlacementForm from '@/components/placements/PlacementForm';
import { KINDS, KIND_LABEL, STATUSES, STATUS_LABEL, kindText, statusText } from '@/lib/placements';
import type { Placement, PlacementStatus } from '@/types/api';

type Editing = null | { item?: Placement; startStatus?: PlacementStatus };
type Tab = 'ALL' | PlacementStatus;

export default function Placements() {
  const [rows, setRows] = useState<Placement[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('ALL');
  const [kind, setKind] = useState('');
  const [toast, setToast] = useState('');

  const load = useCallback(() => api<Placement[]>('/placements').then(setRows), []);
  useEffect(() => { load(); }, [load]);
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const count = (t: Tab) => (rows ?? []).filter((r) => t === 'ALL' || r.status === t).length;
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (rows ?? []).filter((r) =>
      (tab === 'ALL' || r.status === tab) &&
      (!kind || r.kind === kind) &&
      (!n || [r.companyName, r.location, r.contactedPerson, r.number, r.remarks, r.designations].some((v) => String(v ?? '').toLowerCase().includes(n))));
  }, [rows, q, tab, kind]);
  // Only statuses in use get a tab, so the strip stays short.
  const tabs = useMemo(() => (['ALL', ...STATUSES.filter((s) => count(s) > 0)]) as Tab[], [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  async function setStatus(p: Placement, status: PlacementStatus) {
    if (status === 'OTHER') { setEditing({ item: p, startStatus: 'OTHER' }); return; }
    const prev = rows;
    setRows((r) => (r ?? []).map((x) => (x._id === p._id ? { ...x, status, statusOther: '' } : x)));
    try {
      await api(`/placements/${p._id}`, { method: 'PATCH', body: { status } });
    } catch (x) {
      setRows(prev);
      say(errMsg(x));
    }
  }

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Placements</h1>
          <p className="muted">Companies we are talking to, who hires for what, and where each one stands.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>Add lead</button>
      </div>
      {toast && <p className="err" role="status">{toast}</p>}

      <div className="filters">
        <input type="search" placeholder="Search company, person or phone" aria-label="Search placements" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by what the role is for" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Any type</option>
          {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
        <div className="seg" role="group" aria-label="Filter by status">
          {tabs.map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'ALL' ? 'All' : STATUS_LABEL[t]} {count(t)}
            </button>
          ))}
        </div>
      </div>

      {!rows ? null : rows.length === 0 ? <Empty>No leads yet. Add the first company you have spoken to.</Empty> : shown.length === 0 ? (
        <Empty>No leads match. Clear the search or pick another filter.</Empty>
      ) : (
        <div className="table-wrap">
          <table className="pl-table">
            <thead>
              <tr>
                <th>Company</th><th>Contact</th><th>Remarks</th><th>For</th><th>Status</th><th>Package</th><th>Resources required</th><th>Designations</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p._id} className="click" tabIndex={0} onClick={() => setEditing({ item: p })}
                  onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && setEditing({ item: p })}>
                  <td>
                    <span className="who">{p.companyName || <span className="muted">No company name</span>}</span>
                    {p.location && <span className="sub">{p.location}</span>}
                  </td>
                  <td>
                    {p.contactedPerson || <span className="muted">No name</span>}
                    {p.number && <span className="sub num">{p.number}</span>}
                  </td>
                  <td className="pl-remarks">{p.remarks ? <span className="clip2" title={p.remarks}>{p.remarks}</span> : <span className="muted">None</span>}</td>
                  <td className="nw">{kindText(p)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <label className={`pl-status st-${p.status}`}>
                      <span className="sr">Status of {p.companyName || p.contactedPerson}</span>
                      <select value={p.status} onChange={(e) => setStatus(p, e.target.value as PlacementStatus)}>
                        {STATUSES.map((s) => <option key={s} value={s}>{s === 'OTHER' && p.status === 'OTHER' ? statusText(p) : STATUS_LABEL[s]}</option>)}
                      </select>
                    </label>
                  </td>
                  <td className="nw">{p.package || <span className="muted">Not set</span>}</td>
                  <td>{p.requiredResources || <span className="muted">Not set</span>}</td>
                  <td>{p.designations || <span className="muted">Not set</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <PlacementForm
          item={editing.item}
          startStatus={editing.startStatus}
          onClose={() => setEditing(null)}
          onSaved={(m) => { setEditing(null); say(m); load(); }}
        />
      )}
    </>
  );
}
