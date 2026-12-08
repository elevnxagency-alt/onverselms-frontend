'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, errMsg, session } from '@/lib/api';
import Logo from '@/components/layout/Logo';
import { Field } from '@/components/ui';
import { homeFor } from '@/lib/roles';
import type { User } from '@/types/api';

export default function Login() {
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await api<{ token: string; user: User }>('/auth/login', { method: 'POST', body: f });
      session.set(r.token);
      router.replace(homeFor(r.user.role));
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }
  return (
    <div className="stage center">
      <div className="field-a" />
      <div className="login-box">
        <div className="stage-logo in" style={{ '--i': 0 } as React.CSSProperties}>
          <Logo light height={40} />
        </div>
        <form className="signin glass in" onSubmit={submit}>
          <h2>Sign in</h2>
          {err && <p className="err" role="alert">{err}</p>}
          <Field label="Username"><input autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required autoFocus /></Field>
          <Field label="Password"><input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></Field>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  );
}