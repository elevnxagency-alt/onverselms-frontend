'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import { stamp } from '@/lib/format';
import { answerOf, answerText, columnsFor, copyText, publicUrl, responsesCsv } from '@/lib/forms';
import { Empty, Modal } from '@/components/ui';
import type { FormResponseRow, FormResponses } from '@/types/api';

/** Columns shown in the table. The rest are in the detail view and the CSV. */
const TABLE_COLS = 4;

export default function FormResponsesPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<FormResponses | null>(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [branch, setBranch] = useState('');
  const [open, setOpen] = useState<FormResponseRow | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => api<FormResponses>(`/forms/${id}/responses`).then(setData).catch((x) => setErr(errMsg(x))), [id]);
  useEffect(() => { load(); }, [load]);

  const cols = useMemo(() => (data ? columnsFor(data.form, data.rows) : []), [data]);
  const branches = useMemo(() => [...new Set((data?.rows ?? []).map((r) => r.branch).filter(Boolean))].sort() as string[], [data]);
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (data?.rows ?? []).filter((r) =>
      (!branch || r.branch === branch) &&
      (!n || r.answers.some((a) => answerText(a.type, a.value).toLowerCase().includes(n))));
  }, [data, q, branch]);

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!data) return null;
  const { form } = data;
  const link = publicUrl(form.slug);

  async function remove(r: FormResponseRow) {
    if (!window.confirm('Delete this response? It stays in the audit log.')) return;
    try {
      await api(`/forms/${id}/responses/${r._id}`, { method: 'DELETE' });
      setOpen(null);
      load();
    } catch (x) {
      setErr(errMsg(x));
    }
  }

  return (
    <>
      <div className="bar-head">
        <div>
          <p className="muted"><Link href="/forms" className="btn-danger-text">All forms</Link></p>
          <h1 className="h-page">{form.title}</h1>
          <p className="muted">
            {form.branch ?? 'Every branch'}, {form.open ? 'accepting responses' : 'closed'}, {data.rows.length} {data.rows.length === 1 ? 'response' : 'responses'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn" disabled={!data.rows.length} onClick={() => downloadCsv(`${form.slug}-responses.csv`, responsesCsv(form, rows))}>Download CSV</button>
          {form.manage && <Link href={`/forms/${form._id}/edit`} className="btn btn-primary">Edit form</Link>}
        </div>
      </div>

      <div className="fb-link">
        <input readOnly value={link} aria-label="Public link" onFocus={(e) => e.target.select()} />
        <button className="btn" onClick={async () => { setCopied(await copyText(link)); setTimeout(() => setCopied(false), 2500); }}>{copied ? 'Copied' : 'Copy link'}</button>
        <a className="btn" href={link} target="_blank" rel="noreferrer">Open</a>
      </div>

      <div className="filters">
        <input type="search" placeholder="Search the answers" aria-label="Search responses" value={q} onChange={(e) => setQ(e.target.value)} />
        {branches.length > 1 && (
          <select aria-label="Filter by branch" value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">All branches</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
      </div>

      {rows.length === 0 ? (
        <Empty>{data.rows.length ? 'No response matches that search.' : 'No responses yet. Share the link above and they will appear here.'}</Empty>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Received</th>
                {cols.slice(0, TABLE_COLS).map((c) => <th key={c.key}>{c.label}</th>)}
                {cols.length > TABLE_COLS && <th className="r">More</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className="click" onClick={() => setOpen(r)}>
                  <td className="num">{stamp(r.createdAt)}{r.branch && <span className="sub">{r.branch}</span>}</td>
                  {cols.slice(0, TABLE_COLS).map((c) => (
                    <td key={c.key}>{answerText(c.type, answerOf(r, c.key)?.value) || <span className="muted">—</span>}</td>
                  ))}
                  {cols.length > TABLE_COLS && <td className="r"><button className="btn btn-quiet" onClick={() => setOpen(r)}>View all</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form.manage && !form.branch && !form.fields.some((f) => f.type === 'BRANCH') && (
        <p className="note">This form is for every branch and has no Branch question, so only superadmins can read its responses. Edit the form to add one.</p>
      )}

      {open && (
        <Modal title={form.title} onClose={() => setOpen(null)} wide>
          <p className="after" style={{ marginTop: 0 }}>Received {stamp(open.createdAt)}{open.branch ? `, ${open.branch}` : ''}</p>
          <dl className="dl">
            {cols.map((c) => {
              const v = answerText(c.type, answerOf(open, c.key)?.value);
              return (
                <div key={c.key} className={c.type === 'TEXTAREA' ? 'wide' : undefined}>
                  <dt>{c.label}</dt>
                  <dd>{v || <span className="muted">Not answered</span>}</dd>
                </div>
              );
            })}
          </dl>
          <div className="actions" style={{ justifyContent: form.manage ? 'space-between' : 'flex-end' }}>
            {form.manage && <button className="btn btn-quiet btn-drop" onClick={() => remove(open)}>Delete response</button>}
            <button className="btn" onClick={() => setOpen(null)}>Close</button>
          </div>
        </Modal>
      )}
    </>
  );
}
