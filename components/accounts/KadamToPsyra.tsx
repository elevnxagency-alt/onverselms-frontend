import { inr } from '@/lib/format';
import type { AccountsOverview } from '@/types/api';
import type { KadamLine } from './KadamForm';

/** The workbook's "Kadam to Psyra" block: costs Onverse carried for Psyra, with the total. */
export default function KadamToPsyra({ k, onAdd, onEdit, onRemove }: {
  k: AccountsOverview['kadamToPsyra'];
  onAdd: () => void;
  onEdit: (l: KadamLine) => void;
  onRemove: (l: KadamLine) => void;
}) {
  return (
    <section style={{ marginTop: 'var(--s8)' }} aria-labelledby="kadam-h">
      <div className="bar-head">
        <h2 className="h-sec" id="kadam-h" style={{ marginBottom: 0 }}>Kadam to Psyra</h2>
        <button className="btn" onClick={onAdd}>Add line</button>
      </div>
      {k.items.length === 0 ? <p className="empty">Costs paid on Psyra&apos;s behalf will be listed here with their total.</p> : (
        <div className="table-wrap">
          <table className="ac-kadam">
            <thead><tr><th>Details</th><th className="r">Amount</th><th /></tr></thead>
            <tbody>
              {k.items.map((l) => (
                <tr key={l._id}>
                  <td>{l.details}</td>
                  <td className="r num nw">{inr(l.amount)}</td>
                  <td className="acts-cell">
                    <div className="acts">
                      <button className="btn btn-quiet btn-sm" onClick={() => onEdit(l)}>Edit</button>
                      <button className="btn btn-quiet btn-sm" onClick={() => onRemove(l)}>Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td><b>Total</b></td><td className="r num nw"><b>{inr(k.total)}</b></td><td /></tr></tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
