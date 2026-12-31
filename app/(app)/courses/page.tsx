'use client';
import { readPromptSheet } from '@/lib/promptSheet';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, apiUpload, errMsg } from '@/lib/api';
import { Empty, Field, Modal } from '@/components/ui';
import { Checks } from '@/components/courses/CoursePicker';
import ThumbnailField from '@/components/videos/ThumbnailField';
import VideoOrderModal from '@/components/videos/VideoOrderModal';
import type { Course, StudentRow, StudentsResponse, Video } from '@/types/api';

/** One course: which videos and which students belong to it. */
function Members({ course, onClose, onSaved }: { course: Course; onClose: () => void; onSaved: () => void }) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [v, setV] = useState<string[]>([]);
  const [s, setS] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api<Video[]>('/videos'), api<StudentsResponse>('/students')]).then(([vs, st]) => {
      setVideos(vs);
      setStudents(st.rows);
      setV(vs.filter((x) => x.courseIds.includes(course._id)).map((x) => x._id));
      setS(st.rows.filter((x) => x.courseIds?.includes(course._id)).map((x) => x._id));
      setReady(true);
    }).catch((x) => setErr(errMsg(x)));
  }, [course._id]);

  async function save() {
    try {
      await api(`/courses/${course._id}/videos`, { method: 'PUT', body: { ids: v } });
      await api(`/courses/${course._id}/students`, { method: 'PUT', body: { ids: s } });
      onSaved();
    } catch (x) { setErr(errMsg(x)); }
  }

  return (
    <Modal title={course.title} onClose={onClose} wide>
      {err && <p className="err" role="alert">{err}</p>}
      <Checks label={`Videos (${v.length})`} value={v} onChange={setV} options={videos.map((x) => ({ id: x._id, label: x.title }))} />
      <button type="button" className="btn btn-sm" onClick={() => setS(students.filter((x) => x.status !== 'DROPPED').map((x) => x._id))}>Select all current students</button>
      <Checks label={`Students (${s.length})`} value={s} onChange={setS}
        options={students.map((x) => ({ id: x._id, label: `${x.name} (${x.code})${x.mode === 'OFFLINE' ? ', offline' : ''}${x.status === 'DROPPED' ? ', dropped' : ''}` }))} />
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!ready} onClick={save}>Save</button>
      </div>
    </Modal>
  );
}

export default function Courses() {
  const [rows, setRows] = useState<Course[] | null>(null);
  const [edit, setEdit] = useState<Partial<Course> | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [members, setMembers] = useState<Course | null>(null);
  const [ordering, setOrdering] = useState<Course | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api<Course[]>('/courses').then(setRows).catch((x) => setErr(errMsg(x))), []);
  useEffect(() => { load(); }, [load]);

  function open(c: Partial<Course>) { setImage(null); setErr(''); setEdit(c); }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await api<Course>(edit!._id ? `/courses/${edit!._id}` : '/courses', { method: edit!._id ? 'PATCH' : 'POST', body: { title: edit!.title, description: edit!.description, highlights: (edit!.highlights ?? []).map((h) => ({ title: h.title, text: h.text })), sheet: edit!.sheet } });
      // Keep the new id, so trying again after a failed image upload edits this course instead of adding it twice.
      if (!edit!._id) setEdit((c) => c && { ...c, _id: saved._id });
      if (image) await apiUpload(`/courses/${saved._id}/image`, image);
      setEdit(null); setErr(''); load();
    } catch (x) { setErr(errMsg(x)); load(); }
    setBusy(false);
  }
  async function remove(c: Course) {
    if (!window.confirm(`Delete the course "${c.title}"?`)) return;
    try { await api(`/courses/${c._id}`, { method: 'DELETE' }); setErr(''); load(); } catch (x) { setErr(errMsg(x)); }
  }

  return (
    <>
      <div className="bar-head">
        <div><h1 className="h-page">Courses</h1><p className="muted">A student sees only the videos and lessons of the courses they are on.</p></div>
        <button className="btn btn-primary" onClick={() => open({ title: '' })}>Add course</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {!rows ? null : rows.length === 0 ? <Empty>No courses yet.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Course</th><th className="r">Actions</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c._id}>
                  <td><span className="who">{c.title}</span>{c.description && <span className="sub">{c.description}</span>}</td>
                  <td className="r">
                    <button className="btn btn-sm" onClick={() => setMembers(c)}>Videos and students</button>{' '}
                    <button className="btn btn-sm" onClick={() => setOrdering(c)}>Reorder videos</button>{' '}
                    <button className="btn btn-quiet btn-sm" onClick={() => open(c)}>Edit</button>{' '}
                    <button className="btn btn-quiet btn-sm" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && (
        <Modal wide title={edit._id ? 'Edit course' : 'Add course'} onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            <Field label="Title"><input required value={edit.title ?? ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Description, optional"><textarea rows={3} value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <ThumbnailField label="Course image" current={edit.imageUrl} onPick={setImage} disabled={busy} />
            <p className="muted">Cards students see on their course page.</p>
            {(edit.highlights ?? []).map((h, i) => {
              const change = (patch: { title?: string; text?: string }) => setEdit({ ...edit, highlights: edit.highlights!.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
              return (
                <div key={i} style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginBottom: 12 }}>
                  <Field label="Card heading"><input required maxLength={80} value={h.title} placeholder="AI does the editing" onChange={(e) => change({ title: e.target.value })} /></Field>
                  <Field label="Card text"><textarea rows={2} maxLength={300} value={h.text ?? ''} onChange={(e) => change({ text: e.target.value })} /></Field>
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => setEdit({ ...edit, highlights: edit.highlights!.filter((_, n) => n !== i) })}>Remove this card</button>
                </div>
              );
            })}
            {(edit.highlights?.length ?? 0) < 12 && <button type="button" className="btn btn-sm" onClick={() => setEdit({ ...edit, highlights: [...(edit.highlights ?? []), { title: '', text: '' }] })}>Add a card</button>}
            <Field label="Prompt sheet PDF, shown beside this course’s videos">
              <input type="file" accept="application/pdf,.pdf" onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const found = await readPromptSheet(file);
                  if (!found.length) return setErr('No prompts found in that PDF.');
                  setErr('');
                  setEdit((c) => c && { ...c, sheet: found.map((s) => ({ heading: `Video ${s.video}: ${s.heading}`, prompts: s.prompts })) });
                } catch { setErr('That PDF could not be read.'); }
              }} />
            </Field>
            {err && <p className="err" role="alert">{err}</p>}
            {!!edit.sheet?.length && (
              <div style={{ marginBottom: 16 }}>
                <ul>{edit.sheet.map((s, i) => <li key={i}>{s.heading} ({s.prompts.length})</li>)}</ul>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setEdit({ ...edit, sheet: [] })}>Remove prompt sheet</button>
              </div>
            )}
            <div className="actions"><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving' : 'Save'}</button></div>
          </form>
        </Modal>
      )}
      {ordering && <VideoOrderModal courses={[ordering]} onClose={() => setOrdering(null)} onDone={() => setOrdering(null)} />}
      {members && <Members course={members} onClose={() => setMembers(null)} onSaved={() => setMembers(null)} />}
    </>
  );
}
