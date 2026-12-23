'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, apiFileUrl, errMsg } from '@/lib/api';
import { day, stamp } from '@/lib/format';
import { Empty, Field, Modal } from '@/components/ui';
import { Checks, useCourses } from '@/components/courses/CoursePicker';
import type { StudentsResponse, StudentRow, Task, TaskRow } from '@/types/api';

type Draft = { _id?: string; title: string; instructions: string; rubric: string; passScore: number; courseId: string; studentIds: string[]; dueDate: string };
const blank: Draft = { title: '', instructions: '', rubric: '', passScore: 70, courseId: '', studentIds: [], dueDate: '' };
const draftOf = (t: Task): Draft => ({ ...t, rubric: t.rubric.join('\n'), dueDate: t.dueDate?.slice(0, 10) ?? '' });

function TaskForm({ initial, onClose, onSaved }: { initial: Draft; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(initial);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [err, setErr] = useState('');
  const courses = useCourses();
  useEffect(() => { api<StudentsResponse>('/students').then((r) => setStudents(r.rows)).catch((x) => setErr(errMsg(x))); }, []);
  const eligible = students.filter((s) => s.mode === 'OFFLINE' && s.status !== 'DROPPED' && s.courseIds?.includes(f.courseId));

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = {
      title: f.title, instructions: f.instructions, rubric: f.rubric.split('\n'), passScore: Number(f.passScore),
      courseId: f.courseId, studentIds: f.studentIds, dueDate: f.dueDate,
    };
    try {
      await api(f._id ? `/tasks/${f._id}` : '/tasks', { method: f._id ? 'PATCH' : 'POST', body });
      onSaved();
    } catch (x) { setErr(errMsg(x)); }
  }

  return (
    <Modal title={f._id ? 'Edit task' : 'New task'} onClose={onClose} wide>
      <form onSubmit={save}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Title"><input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Instructions"><textarea required rows={4} value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} /></Field>
        <Field label="What the AI checks, one point per line"><textarea rows={3} value={f.rubric} onChange={(e) => setF({ ...f, rubric: e.target.value })} /></Field>
        <div className="row2">
          <Field label="Course">
            <select required value={f.courseId} onChange={(e) => setF({ ...f, courseId: e.target.value, studentIds: [] })}>
              <option value="">Pick a course</option>
              {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
            </select>
          </Field>
          <Field label="Pass score"><input type="number" min={0} max={100} value={f.passScore} onChange={(e) => setF({ ...f, passScore: Number(e.target.value) })} /></Field>
        </div>
        <Field label="Due date, optional"><input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></Field>
        {f.courseId && <Checks label="Only these students (tick none for every offline student on the course)" value={f.studentIds}
          onChange={(studentIds) => setF({ ...f, studentIds })} options={eligible.map((s) => ({ id: s._id, label: `${s.name} (${s.code})` }))} />}
        <div className="actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save task</button></div>
      </form>
    </Modal>
  );
}

function Review({ row, onDone }: { row: TaskRow; onDone: () => void }) {
  const s = row.submission!;
  const [score, setScore] = useState(s.review?.score ?? s.ai.score ?? 0);
  const [feedback, setFeedback] = useState(s.review?.feedback ?? '');
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');

  async function send(decision: 'APPROVED' | 'REDO') {
    try {
      await api(`/tasks/submissions/${s._id}/review`, { method: 'PUT', body: { decision, score: Number(score), feedback, attempt: s.attempt } });
      onDone();
    } catch (x) { setErr(errMsg(x)); }
  }

  return (
    <div>
      {err && <p className="err" role="alert">{err}</p>}
      <p className="muted">Sent {stamp(s.submittedAt)}, upload {s.attempt}</p>
      {s.text && <p style={{ whiteSpace: 'pre-wrap' }}>{s.text}</p>}
      {s.hasFile && (url
        ? <p><a href={url} target="_blank" rel="noreferrer" download={s.fileName}>Open {s.fileName || 'file'}</a></p>
        : <button className="btn btn-sm" onClick={() => apiFileUrl(`/tasks/submissions/${s._id}/file`).then(setUrl).catch((x) => setErr(errMsg(x)))}>Load file</button>)}
      <p>
        {s.ai.status === 'done' ? `AI score ${s.ai.score}/100. ${s.ai.feedback}` : s.ai.status === 'pending' ? 'AI is grading.' : 'AI could not grade this one. Please grade it yourself.'}
      </p>
      <Field label="Your score"><input type="number" min={0} max={100} value={score} onChange={(e) => setScore(Number(e.target.value))} /></Field>
      <Field label="Your feedback"><textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
      <div className="actions">
        <button className="btn" onClick={() => send('REDO')}>Ask to redo</button>
        <button className="btn btn-primary" onClick={() => send('APPROVED')}>Approve</button>
      </div>
    </div>
  );
}

const state = (r: TaskRow) => {
  const s = r.submission;
  if (!s) return 'Not submitted';
  if (s.review) return `${s.review.decision === 'APPROVED' ? 'Approved' : 'Redo asked'}, ${s.review.score}/100`;
  return s.ai.status === 'done' ? `Waiting for you, AI ${s.ai.score}/100` : s.ai.status === 'pending' ? 'AI grading' : 'Waiting for you';
};

function Submissions({ task, onClose }: { task: Task; onClose: () => void }) {
  const [rows, setRows] = useState<TaskRow[] | null>(null);
  const [open, setOpen] = useState<TaskRow | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api<TaskRow[]>(`/tasks/${task._id}/submissions`).then(setRows).catch((x) => setErr(errMsg(x))), [task._id]);
  useEffect(() => { load(); }, [load]);

  return (
    <Modal title={open ? `${open.name}: ${task.title}` : task.title} onClose={onClose} wide>
      {err && <p className="err" role="alert">{err}</p>}
      {open ? (
        <>
          <button className="btn btn-quiet btn-sm" onClick={() => setOpen(null)}>Back to the list</button>
          <Review row={open} onDone={() => { setOpen(null); load(); }} />
        </>
      ) : !rows ? null : rows.length === 0 ? <Empty>No offline students match this task.</Empty> : (
        <div className="table-wrap">
          <table>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId}>
                  <td><span className="who">{r.name}</span><span className="sub">{r.code}</span></td>
                  <td>{state(r)}</td>
                  <td className="r">{r.submission && <button className="btn btn-sm" onClick={() => setOpen(r)}>Review</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export default function Tasks() {
  const [rows, setRows] = useState<Task[] | null>(null);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [view, setView] = useState<Task | null>(null);
  const [err, setErr] = useState('');
  const courses = useCourses();
  const load = useCallback(() => api<Task[]>('/tasks').then(setRows).catch((x) => setErr(errMsg(x))), []);
  useEffect(() => { load(); }, [load]);

  async function remove(t: Task) {
    if (!window.confirm(`Delete "${t.title}" and every upload for it?`)) return;
    try { await api(`/tasks/${t._id}`, { method: 'DELETE' }); load(); } catch (x) { setErr(errMsg(x)); }
  }

  return (
    <>
      <div className="bar-head">
        <div><h1 className="h-page">Offline tasks</h1><p className="muted">Extra work for offline students. The AI grades first, then you decide.</p></div>
        <button className="btn btn-primary" onClick={() => setEdit(blank)}>New task</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {!rows ? null : rows.length === 0 ? <Empty>No tasks yet.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Task</th><th>Course</th><th>Due</th><th className="r">Actions</th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t._id}>
                  <td><span className="who">{t.title}</span><span className="sub">{t.branch || 'All branches'}</span></td>
                  <td>{courses.find((c) => c._id === t.courseId)?.title}</td>
                  <td>{t.dueDate ? day(t.dueDate) : <span className="muted">None</span>}</td>
                  <td className="r">
                    <button className="btn btn-sm" onClick={() => setView(t)}>Submissions</button>{' '}
                    {t.editable && <><button className="btn btn-quiet btn-sm" onClick={() => setEdit(draftOf(t))}>Edit</button>{' '}
                      <button className="btn btn-quiet btn-sm" onClick={() => remove(t)}>Delete</button></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <TaskForm initial={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {view && <Submissions task={view} onClose={() => setView(null)} />}
    </>
  );
}
