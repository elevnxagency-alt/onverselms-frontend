'use client';
import { useEffect, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import type { Course, Video } from '@/types/api';

/** Puts one course's videos in the order students see them. Drag a row, or use the arrows. */
export default function VideoOrderModal({ courses, onClose, onDone }: { courses: Course[]; onClose: () => void; onDone: (message: string) => void }) {
  const [courseId, setCourseId] = useState('');
  const [rows, setRows] = useState<Video[] | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const current = courseId || courses[0]?._id || '';

  useEffect(() => {
    if (!current) return;
    let live = true; // a slow answer for the previous course must not replace this one
    setRows(null);
    setErr('');
    api<Video[]>(`/videos/order/${current}`).then((r) => live && setRows(r)).catch((x) => live && setErr(errMsg(x)));
    return () => { live = false; };
  }, [current]);

  function move(from: number, to: number) {
    if (!rows || to < 0 || to >= rows.length || from === to) return;
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    setRows(next);
  }

  async function save() {
    if (!rows) return;
    setBusy(true);
    setErr('');
    try {
      await api(`/videos/order/${current}`, { method: 'PUT', body: { ids: rows.map((v) => v._id) } });
      onDone('Video order saved.');
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title="Reorder videos" onClose={onClose} wide>
      {err && <p className="err" role="alert">{err}</p>}
      <Field label="Course">
        <select value={current} onChange={(e) => setCourseId(e.target.value)} disabled={busy}>
          {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
        </select>
      </Field>
      {!courses.length && <p className="muted">Add a course first.</p>}
      {rows && rows.length === 0 && <p className="muted">This course has no videos yet.</p>}
      <ol style={{ listStyle: 'none', padding: 0, maxHeight: '50vh', overflowY: 'auto' }}>
        {rows?.map((v, i) => (
          <li key={v._id} draggable={!busy}
            onDragStart={(e) => { e.dataTransfer.setData('text/plain', v._id); setDragged(i); }}
            onDragOver={(e) => { if (dragged !== null) e.preventDefault(); }}
            onDrop={(e) => { e.preventDefault(); if (dragged !== null) move(dragged, i); }}
            onDragEnd={() => setDragged(null)}
            style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--line)', cursor: 'grab', opacity: dragged === i ? 0.5 : 1 }}>
            <span className="muted" style={{ width: 24 }}>{i + 1}</span>
            {v.thumbnailUrl && <img src={v.thumbnailUrl} alt="" draggable={false} style={{ width: 72, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 6 }} />}
            <span style={{ flex: 1, minWidth: 0 }}>{v.title}</span>
            <button type="button" className="btn btn-sm" aria-label={`Move ${v.title} up`} disabled={busy || i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" className="btn btn-sm" aria-label={`Move ${v.title} down`} disabled={busy || i === rows.length - 1} onClick={() => move(i, i + 1)}>↓</button>
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={busy || !rows?.length}>{busy ? 'Saving' : 'Save order'}</button>
      </div>
    </Modal>
  );
}
