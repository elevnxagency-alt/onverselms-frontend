import type { AccountsOverview } from '@/types/api';
import { inr } from '@/lib/format';

/** The four headline figures from the workbook, then the category-wise block under them. */
export default function Summary({ s }: { s: AccountsOverview['summary'] }) {
  const rows = s.byCategory.filter((c) => c.count > 0);
  const top = Math.max(...rows.map((c) => Math.max(c.income, c.expense)), 1);

  return (
    <>
      <div className="ac-tiles" role="group" aria-label="Account totals">
        <div><span className="muted">Income</span><b className="num">{inr(s.income)}</b><span className="sub">Fees and other receipts</span></div>
        <div><span className="muted">Investments</span><b className="num">{inr(s.investments)}</b><span className="sub">Put in by the founders</span></div>
        <div><span className="muted">Expenses</span><b className="num">{inr(s.expenses)}</b><span className="sub">Everything paid out</span></div>
        <div className="ac-balance"><span>Balance</span><b className="num">{inr(s.balance)}</b><span className="sub">Income and investments, less expenses</span></div>
      </div>

      <h2 className="h-sec">Category wise</h2>
      {rows.length === 0 ? <p className="empty">Entries will be totalled by category here.</p> : (
        <div className="table-wrap">
          <table className="ac-cats">
            <thead><tr><th>Category</th><th className="r">Entries</th><th className="r">Money in</th><th className="r">Money out</th><th aria-hidden="true" /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.category}>
                  <td>{c.category}</td>
                  <td className="r num">{c.count}</td>
                  <td className="r num">{c.income ? inr(c.income) : <span className="muted">—</span>}</td>
                  <td className="r num">{c.expense ? inr(c.expense) : <span className="muted">—</span>}</td>
                  <td className="ac-bar"><span className="meter"><i style={{ '--v': Math.max(c.income, c.expense) / top } as React.CSSProperties} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
