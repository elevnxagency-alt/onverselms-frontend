'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { day, inr } from '@/lib/format';
import { Empty } from '@/components/ui';
import AccountForm from '@/components/accounts/AccountForm';
import AccountImport from '@/components/accounts/AccountImport';
import KadamForm, { KadamLine } from '@/components/accounts/KadamForm';
import KadamToPsyra from '@/components/accounts/KadamToPsyra';
import Summary from '@/components/accounts/Summary';
import type { AccountEntry, AccountsOverview, AccountType } from '@/types/api';

type Kind = 'ALL' | AccountType;
const KINDS: [Kind, string][] = [['ALL', 'All'], ['INCOME', 'Income'], ['EXPENSE', 'Expenses']];

export default function Accounts() {
  const [d, setD] = useState<AccountsOverview | null>(null);
  const [form, setForm] = useState<AccountEntry | 'new' | null>(null);
  const [kind, setKind] = useState<Kind>('ALL');
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [importing, setImporting] = useState(false);
  const [kadam, setKadam] = useState<KadamLine | 'new' | null>(null);
  const [note, setNote] = useState('');

  const load = () => api<AccountsOverview>('/accounts').then(setD).catch(() => {});
  useEffect(() => { load(); }, []);

  // Serial numbers follow the whole ledger, so a row keeps its number while you filter.
  const rows = useMemo(() => {
    if (!d) return [];
    const needle = q.trim().toLowerCase();
    return d.entries
      .map((e, i) => ({ ...e, no: i + 1 }))
      .filter((e) => (kind === 'ALL' || e.type === kind) && (!cat || e.category === cat) && (!needle || e.details.toLowerCase().includes(needle)))
      .reverse();
  }, [d, kind, cat, q]);

  async function remove(e: AccountEntry) {
    if (!window.confirm(`Remove "${e.details}" (${inr(e.amount)})? It stays in the audit log.`)) return;
    await api(`/accounts/${e._id}`, { method: 'DELETE' });
    load();
  }

  async function removeKadam(l: KadamLine) {
    if (!window.confirm(`Remove "${l.details}" (${inr(l.amount)})? It stays in the audit log.`)) return;
    await api(`/accounts/kadam-to-psyra/${l._id}`, { method: 'DELETE' });
    load();
  }

  if (!d) return <div className="boot" />;

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Accounts</h1>
          <p className="lede" style={{ marginBottom: 0 }}>Every rupee in and out of Onverse. The balance is all money in, less all money out.</p>
        </div>
        <div className="acts">
          <button className="btn" onClick={() => setImporting(true)}>Import CSV</button>
          <button className="btn btn-primary" onClick={() => setForm('new')}>Add entry</button>
        </div>
      </div>
      {note && <p className="note" role="status">{note}</p>}

      <Summary s={d.summary} />

      <KadamToPsyra k={d.kadamToPsyra} onAdd={() => setKadam('new')} onEdit={setKadam} onRemove={removeKadam} />

      <h2 className="h-sec" style={{ marginTop: 'var(--s8)' }}>Ledger</h2>
      <div className="filters">
        <div className="seg" role="group" aria-label="Entry type">
          {KINDS.map(([k, label]) => <button key={k} className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => setKind(k)}>{label}</button>)}
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {d.categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search details" aria-label="Search details" />
      </div>

      {rows.length === 0 ? <Empty>{d.entries.length === 0 ? 'No entries yet. Add the first one.' : 'No entries match these filters.'}</Empty> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>No</th><th>Date</th><th>Details</th><th>Category</th><th>Type</th><th className="r">Amount</th><th className="r">Balance</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e._id}>
                  <td className="num muted">{e.no}</td>
                  <td className="nw">{day(e.date)}</td>
                  <td>{e.details}</td>
                  <td>{e.category}</td>
                  <td><span className={`pill pill-${e.type}`}>{e.type === 'INCOME' ? 'Income' : 'Expense'}</span></td>
                  <td className="r num nw">{e.type === 'EXPENSE' ? '-' : ''}{inr(e.amount)}</td>
                  <td className="r num nw muted">{inr(e.balance)}</td>
                  <td className="acts-cell">
                    <div className="acts">
                      <button className="btn btn-quiet btn-sm" onClick={() => setForm(e)}>Edit</button>
                      <button className="btn btn-quiet btn-sm" onClick={() => remove(e)}>Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {importing && <AccountImport onClose={() => setImporting(false)} onDone={(m) => { setImporting(false); setNote(m); load(); }} />}
      {kadam && <KadamForm line={kadam === 'new' ? null : kadam} onClose={() => setKadam(null)} onSaved={() => { setKadam(null); load(); }} />}
      {form && <AccountForm entry={form === 'new' ? null : form} categories={d.categories} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
    </>
  );
}
