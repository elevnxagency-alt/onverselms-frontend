'use client';
import { ChangeEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { downloadTemplate } from '@/lib/csv';
import { inr } from '@/lib/format';
import { Modal } from '@/components/ui';
import type { ImportResult } from '@/types/api';

type Kind = 'fees' | 'contacts';

const COPY: Record<Kind, { title: string; help: string; done: (r: ImportResult) => string }> = {
  fees: {
    title: 'Import the fee sheet',
    help: 'Use the fee collection sheet as it is. In Google Sheets, choose File, Download, Comma-separated values. The two-row header and the totals at the bottom are handled for you.',
    done: (r) => `Imported ${r.created} fee records.`,
  },
  contacts: {
    title: 'Import student details',
    help: 'Use the contact information responses sheet. Each row is matched to a fee record by phone number, then by name, and fills in the email, date of birth, address, guardian and the rest.',
    done: (r) => `Filled in details for ${r.updated} students${r.created ? `, and added ${r.created} new` : ''}.`,
  },
};

export default function ImportModal({ kind, onClose, onDone }: { kind: Kind; onClose: () => void; onDone: (message: string) => void }) {
  const [csv, setCsv] = useState<string | null>(null);
  const [res, setRes] = useState<ImportResult | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const copy = COPY[kind];
  const path = `/import/${kind}`;

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setErr('');
    setRes(null);
    setBusy(true);
    try {
      const text = await f.text();
      setCsv(text);
      setRes(await api<ImportResult>(path, { method: 'POST', body: { csv: text } }));
    } catch (x) {
      setErr(errMsg(x));
      setCsv(null);
    }
    setBusy(false);
  }

  async function commit() {
    setBusy(true);
    setErr('');
    try {
      onDone(copy.done(await api<ImportResult>(path, { method: 'POST', body: { csv, commit: true } })));
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  const usable = res ? res.ok + res.added : 0;
  const attention = res?.report.filter((r) => r.outcome !== 'ok' || r.message) ?? [];

  return (
    <Modal title={copy.title} onClose={onClose} wide>
      <p className="muted" style={{ marginBottom: 16 }}>
        {copy.help}
        {kind === 'fees' && (
          <>{' '}
            <button type="button" className="btn-danger-text" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={downloadTemplate}>
              Download a blank template
            </button>
          </>
        )}
      </p>
      {err && <p className="err" role="alert">{err}</p>}
      <label className="field"><span>CSV file</span><input type="file" accept=".csv,text/csv" onChange={pick} /></label>

      {res && (
        <div style={{ marginTop: 8 }}>
          <p>
            {kind === 'fees' ? (
              <><b className="num">{res.ok}</b> ready to import{res.skipped ? `, ${res.skipped} already exist` : ''}{res.errors ? `, ${res.errors} need fixing` : ''}.</>
            ) : (
              <><b className="num">{res.ok}</b> matched to a fee record{res.added ? `, ${res.added} with no match will be added as new students` : ''}{res.errors ? `, ${res.errors} need fixing` : ''}.</>
            )}
          </p>
          {kind === 'fees' && res.ok > 0 && (
            <p className="sub">Payments total {inr(res.report.filter((r) => r.outcome === 'ok').reduce((a, r) => a + (r.paid ?? 0), 0))} across {res.ok} students.</p>
          )}
          {attention.length > 0 && (
            <>
              <p className="sub" style={{ marginTop: 16 }}>Worth a look before you import</p>
              <ul className="list" style={{ maxHeight: 220, overflow: 'auto' }}>
                {attention.map((p) => (
                  <li key={p.line}>
                    <span>Row {p.line}{p.name ? `, ${p.name}` : ''}</span>
                    <span className="sub" style={{ textAlign: 'right', maxWidth: '60%' }}>{p.message}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {res.errors > 0 && usable > 0 && (
            <p className="sub" style={{ marginTop: 8 }}>Rows that need fixing will be left out. Fix them in your file and import again.</p>
          )}
        </div>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={busy || !res || usable === 0} onClick={commit}>
          {kind === 'fees' ? (usable ? `Import ${usable} fee records` : 'Import fee records') : (usable ? `Import details for ${usable} students` : 'Import student details')}
        </button>
      </div>
    </Modal>
  );
}
