'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import { stamp } from '@/lib/format';
import { Empty } from '@/components/ui';
import type { AuditEntry, AuditPage } from '@/types/api';

const ACTIONS = [
  'LOGIN', 'LOGIN_FAILED', 'PASSWORD_CHANGE', 'PASSWORD_RESET',
  'USER_CREATE', 'USER_UPDATE', 'USER_DEACTIVATE', 'USER_ACTIVATE',
  'STUDENT_CREATE', 'STUDENT_UPDATE', 'STUDENT_STATUS',
  'PAYMENT_ADD', 'PAYMENT_EDIT', 'PAYMENT_DELETE',
  'INCENTIVE_ADD', 'INCENTIVE_EDIT', 'INCENTIVE_DELETE',
  'ACCOUNT_ADD', 'ACCOUNT_EDIT', 'ACCOUNT_DELETE', 'ACCOUNT_IMPORT',
  'KADAM_ADD', 'KADAM_EDIT', 'KADAM_DELETE',
  'VIDEO_UPLOAD', 'VIDEO_UPLOAD_FAILED', 'VIDEO_EDIT', 'VIDEO_DELETE',
  'PLACEMENT_ADD', 'PLACEMENT_EDIT', 'PLACEMENT_DELETE', 'FORM_CREATE', 'FORM_EDIT', 'FORM_DELETE', 'FORM_RESPONSE_DELETE', 'IMPORT',
];
const label = (a: string) => a.charAt(0) + a.slice(1).toLowerCase().replace(/_/g, ' ');
const device = (ua = '') => {
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Unknown';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} on ${os}`;
};

type Filters = { user: string; action: string; from: string; to: string };
type FromTo = { from?: unknown; to?: unknown };
const isChange = (v: unknown): v is FromTo => !!v && typeof v === 'object' && 'to' in (v as object);

export default function Audit() {
  const [f, setF] = useState<Filters>({ user: '', action: '', from: '', to: '' });
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (p: number, filters: Filters, append: boolean) => {
    setLoading(true);
    const qs = new URLSearchParams({ page: String(p), limit: '50', ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) });
    const r = await api<AuditPage>(`/audit?${qs}`).finally(() => setLoading(false));
    setRows((old) => (append ? [...old, ...r.rows] : r.rows));
    setTotal(r.total);
    setPage(p);
  }, []);
  useEffect(() => { load(1, { user: '', action: '', from: '', to: '' }, false); }, [load]);

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      'Time,User,Action,Summary,IP,Device,Changes',
      ...rows.map((r) => [new Date(r.createdAt).toISOString(), r.username, r.action, r.summary, r.ip, device(r.userAgent), r.changes ? JSON.stringify(r.changes) : ''].map(esc).join(',')),
    ].join('\n');
    downloadCsv('onverse-audit-log.csv', csv);
  }

  return (
    <>
      <div className="bar-head">
        <div><h1 className="h-page">Audit log</h1><p className="muted">Every sign in and every change, with who did it. Entries cannot be edited or deleted.</p></div>
        <button className="btn" onClick={exportCsv} disabled={!rows.length}>Download CSV</button>
      </div>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); load(1, f, false); }}>
        <input type="search" placeholder="Username" aria-label="Username" value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })} />
        <select aria-label="Action" value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })}>
          <option value="">All actions</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{label(a)}</option>)}
        </select>
        <input type="date" aria-label="From date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} style={{ width: 'auto' }} />
        <input type="date" aria-label="To date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} style={{ width: 'auto' }} />
        <button className="btn">Apply filters</button>
      </form>
      {rows.length === 0 && !loading ? <Empty>No entries match these filters.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>When</th><th>Who</th><th>What happened</th><th>IP address</th><th>Device</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{stamp(r.createdAt)}</td>
                  <td>{r.username || 'Unknown'}</td>
                  <td>
                    {r.summary}<span className="sub">{label(r.action)}</span>
                    {r.changes && r.action !== 'LOGIN' && Object.entries(r.changes).filter(([, v]) => isChange(v)).map(([k, v]) => (
                      <div className="changes" key={k}>{k}: {String((v as FromTo).from ?? 'empty')} to {String((v as FromTo).to ?? 'empty')}</div>
                    ))}
                  </td>
                  <td className="num">{r.ip || 'Unknown'}</td>
                  <td className="muted">{device(r.userAgent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length < total && (
        <div className="actions" style={{ justifyContent: 'center' }}>
          <button className="btn" onClick={() => load(page + 1, f, true)} disabled={loading}>Show more ({total - rows.length} left)</button>
        </div>
      )}
    </>
  );
}
