'use client';
import { ChangeEvent, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { downloadAccountsTemplate } from '@/lib/csv';
import { inr } from '@/lib/format';
import { Modal } from '@/components/ui';
import type { AccountImportResult } from '@/types/api';

export default function AccountImport({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const [csv, setCsv] = useState<string | null>(null);
  const [res, setRes] = useState<AccountImportResult | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setErr('');
    setRes(null);
    setBusy(true);
    try {
      const text = await f.text();
      setCsv(text);
      setRes(await api<AccountImportResult>('/accounts/import', { method: 'POST', body: { csv: text } }));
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
      const r = await api<AccountImportResult>('/accounts/import', { method: 'POST', body: { csv, commit: true } });
      onDone(`Imported ${r.created} entries.`);
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  const attention = res?.report.filter((r) => r.outcome === 'error' || r.message) ?? [];

  return (
    <Modal title="Import the account book" onClose={onClose} wide>
      <p className="muted" style={{ marginBottom: 16 }}>
        Use the Main account book tab as it is. In Google Sheets, open the tab and choose File, Download, Comma-separated values. Columns are found by name (Date, Details, Category, Amount, Type), so the Sl No column, the running balance and the category block beside the data are ignored. Rows already in the ledger are skipped, so importing twice is safe.{' '}
        <button type="button" className="btn-danger-text" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={downloadAccountsTemplate}>Download a blank template</button>
      </p>
      {err && <p className="err" role="alert">{err}</p>}
      <label className="field"><span>CSV file</span><input type="file" accept=".csv,text/csv" onChange={pick} /></label>

      {res && (
        <div style={{ marginTop: 8 }}>
          <p>
            <b className="num">{res.ok}</b> ready to import{res.skipped ? `, ${res.skipped} already in the ledger` : ''}{res.errors ? `, ${res.errors} need fixing` : ''}.
          </p>
          {res.ok > 0 && (
            <p className="sub">These add {inr(res.totals.income)} income, {inr(res.totals.investments)} investments and {inr(res.totals.expenses)} expenses. Check them against your sheet before importing.</p>
          )}
          {attention.length > 0 && (
            <>
              <p className="sub" style={{ marginTop: 16 }}>Worth a look before you import</p>
              <ul className="list" style={{ maxHeight: 220, overflow: 'auto' }}>
                {attention.map((p) => (
                  <li key={p.line}>
                    <span>Row {p.line}{p.details ? `, ${p.details}` : ''}</span>
                    <span className="sub" style={{ textAlign: 'right', maxWidth: '60%' }}>{p.message}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {res.errors > 0 && res.ok > 0 && <p className="sub" style={{ marginTop: 8 }}>Rows that need fixing will be left out. Fix them in your file and import again.</p>}
        </div>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={busy || !res || res.ok === 0} onClick={commit}>
          {res && res.ok ? `Import ${res.ok} entries` : 'Import entries'}
        </button>
      </div>
    </Modal>
  );
}
