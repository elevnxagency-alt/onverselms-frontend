'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Empty } from '@/components/ui';
import ContentForm from '@/components/content/ContentForm';
import { PLATFORM_LABEL, FORMAT_LABEL, STATUSES, STATUS_LABEL, dayKey, keyOf, monthGrid } from '@/lib/content';
import type { ContentItem } from '@/types/api';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
type Editing = null | { item?: ContentItem; date?: string };

function Chip({ item, onOpen }: { item: ContentItem; onOpen: (i: ContentItem) => void }) {
  return (
    <button
      className={`cc-chip st-${item.status}`}
      onClick={() => onOpen(item)}
      title={`${STATUS_LABEL[item.status]}: ${item.title}`}
    >
      <span className="cc-title">{item.title}</span>
      <span className="cc-meta">{PLATFORM_LABEL[item.platform]}, {FORMAT_LABEL[item.format]}</span>
    </button>
  );
}

export default function ContentCalendar() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [items, setItems] = useState<ContentItem[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [toast, setToast] = useState('');

  const cells = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const load = useCallback(
    () => api<ContentItem[]>(`/content?from=${cells[0].key}&to=${cells[cells.length - 1].key}`).then(setItems),
    [cells],
  );
  useEffect(() => { load(); }, [load]);

  const byDay = useMemo(() => {
    const m = new Map<string, ContentItem[]>();
    for (const i of items ?? []) {
      const k = keyOf(i.scheduledFor);
      if (k) m.set(k, [...(m.get(k) ?? []), i]);
    }
    return m;
  }, [items]);
  const undated = useMemo(() => (items ?? []).filter((i) => !i.scheduledFor), [items]);
  const owners = useMemo(() => [...new Set((items ?? []).map((i) => i.owner).filter(Boolean))] as string[], [items]);

  const today = dayKey(now);
  const step = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const title = new Date(ym.y, ym.m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 4000); };
  const dayLabel = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <div className="bar-head">
        <div><h1 className="h-page">Content calendar</h1><p className="muted">What goes out, where and when. Click a day to plan something on it.</p></div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>Add content</button>
      </div>
      {toast && <p className="err" role="status">{toast}</p>}

      <div className="cc-bar">
        <div className="cc-nav">
          <button className="btn" aria-label="Previous month" onClick={() => step(-1)}>Previous</button>
          <h2 className="cc-month" aria-live="polite">{title}</h2>
          <button className="btn" aria-label="Next month" onClick={() => step(1)}>Next</button>
          <button className="btn btn-quiet" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>Today</button>
        </div>
        <ul className="cc-key" aria-label="Status key">
          {STATUSES.map((s) => <li key={s}><span className={`cc-swatch st-${s}`} />{STATUS_LABEL[s]}</li>)}
        </ul>
      </div>

      <div className="cc-layout">
        <div className="cc-grid" role="grid" aria-label={title}>
          {WEEKDAYS.map((w) => <div key={w} className="cc-wd" role="columnheader">{w}</div>)}
          {cells.map((c) => {
            const list = byDay.get(c.key) ?? [];
            return (
              <div
                key={c.key}
                role="gridcell"
                className={`cc-day${c.inMonth ? '' : ' out'}${c.key === today ? ' today' : ''}${list.length ? ' has' : ''}`}
              >
                <button className="cc-num" onClick={() => setEditing({ date: c.key })} aria-label={`Add content on ${dayLabel(c.date)}`}>
                  {c.date.getDate()}
                  <span className="cc-mon">{c.date.toLocaleDateString('en-IN', { month: 'short' })}</span>
                </button>
                {list.map((i) => <Chip key={i._id} item={i} onOpen={(it) => setEditing({ item: it })} />)}
              </div>
            );
          })}
        </div>

        <aside className="cc-side" aria-label="Ideas without a date">
          <h2 className="cc-side-h">Ideas without a date</h2>
          {items && undated.length === 0 ? <Empty>No loose ideas. Add content without a date and it waits here for a slot.</Empty> : (
            <div className="cc-stack">{undated.map((i) => <Chip key={i._id} item={i} onOpen={(it) => setEditing({ item: it })} />)}</div>
          )}
        </aside>
      </div>

      {editing && (
        <ContentForm
          item={editing.item}
          date={editing.date}
          owners={owners}
          onClose={() => setEditing(null)}
          onSaved={(m) => { setEditing(null); say(m); load(); }}
        />
      )}
    </>
  );
}
