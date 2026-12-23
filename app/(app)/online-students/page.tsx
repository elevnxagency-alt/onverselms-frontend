'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { Empty, Field } from '@/components/ui';
import { useCourses } from '@/components/courses/CoursePicker';

interface Row { _id: string; name: string; email?: string; phone?: string; courseIds?: string[] }
const BLANK = { _id: '', name: '', email: '', phone: '', password: '', courseIds: [] as string[] };

export default function OnlineStudents() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [logins, setLogins] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const courses = useCourses();

  const load = useCallback(() => Promise.all([api<Row[]>('/students/online'), api<{ studentId?: string }[]>('/users')])
    .then(([s, u]) => { setRows(s); setLogins(new Set(u.map((x) => x.studentId ?? ''))); })
    .catch((x) => setMsg(errMsg(x))), []);
  useEffect(() => { load(); }, [load]);

  const needsLogin = !!form && !logins.has(form._id);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setMsg('');
    const { _id, password, ...f } = form;
    let id = _id;
    try {
      const body = { ...f, email: f.email.trim().toLowerCase(), mode: 'ONLINE', portalOnly: true };
      const saved = await api<{ _id: string }>(id ? `/students/${id}` : '/students', { method: id ? 'PATCH' : 'POST', body });
      id = id || saved._id;
      if (needsLogin) await api('/users', { method: 'POST', body: { role: 'STUDENT', studentId: id, username: body.email, password, displayName: body.name } });
      setForm(null);
      setMsg(needsLogin ? `${body.name} can now sign in with ${body.email}.` : 'Saved.');
    } catch (x) {
      // Keep the saved id, so trying again does not add the same student twice.
      setForm({ ...form, _id: id });
      setMsg(errMsg(x));
    }
    setBusy(false);
    load();
  }

  const input = (key: 'name' | 'email' | 'phone' | 'password', label: string, type = 'text') => (
    <Field label={label}><input type={type} required minLength={key === 'password' ? 6 : undefined} value={form![key]} onChange={(e) => setForm({ ...form!, [key]: e.target.value })} /></Field>
  );

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Online students</h1>
          <p className="muted">They sign in to the student portal with their email and see the courses you pick.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setForm({ ...BLANK })}>Add online student</button>
      </div>
      {msg && <p className="note" role="status">{msg}</p>}

      {form && (
        <form onSubmit={save} style={{ maxWidth: 480, marginBottom: 32 }}>
          {input('name', 'Name')}
          {input('email', 'Email', 'email')}
          {input('phone', 'Phone', 'tel')}
          {needsLogin && input('password', 'Password, at least 6 characters')}
          <fieldset style={{ border: 0, padding: 0, marginBottom: 16 }}>
            <legend>Courses</legend>
            {courses.map((c) => (
              <label key={c._id} style={{ display: 'block' }}>
                <input type="checkbox" checked={form.courseIds.includes(c._id)} onChange={(e) => setForm({ ...form, courseIds: e.target.checked ? [...form.courseIds, c._id] : form.courseIds.filter((x) => x !== c._id) })} /> {c.title}
              </label>
            ))}
          </fieldset>
          <button className="btn btn-primary" disabled={busy}>Save student</button>{' '}
          <button type="button" className="btn btn-quiet" onClick={() => setForm(null)}>Cancel</button>
        </form>
      )}

      {!rows ? null : !rows.length ? <Empty>No online students yet. Add the first one.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Courses</th><th>Login</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  <td>{r.name}</td><td>{r.email}</td><td>{r.phone}</td>
                  <td>{courses.filter((c) => r.courseIds?.includes(c._id)).map((c) => c.title).join(', ') || <span className="muted">None</span>}</td>
                  <td>{logins.has(r._id) ? 'Ready' : <span className="muted">Not set. Choose Edit</span>}</td>
                  <td className="r"><button className="btn btn-quiet btn-sm" onClick={() => setForm({ ...BLANK, ...r, email: r.email ?? '', phone: r.phone ?? '', courseIds: r.courseIds ?? [] })}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
