'use client';
import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, session } from '@/lib/api';
import { homeFor } from '@/lib/roles';
import { MeContext } from '@/components/layout/MeContext';
import ChangePasswordModal from '@/components/team/ChangePasswordModal';
import type { User } from '@/types/api';
import css from './student.module.css';

/** Student area: its own layout, no staff navigation. Anyone who is not a student is sent to their own home. */
export default function StudentLayout({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<User | null>(null);
  const [pw, setPw] = useState(false);
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!session.get()) { router.replace('/login'); return; }
    api<User>('/auth/me').then((u) => (u.role === 'STUDENT' ? setMe(u) : router.replace(homeFor(u.role)))).catch(() => {});
  }, [router]);

  if (!me) return <div className="boot" aria-busy="true" />;
  return (
    <MeContext.Provider value={me}>
      <div className={css.wrap}>
        <div className={css.bar}>
          <strong>Onverse</strong>
          <span>
            {me.displayName || me.username}{' '}
            <button onClick={() => setPw(true)}>Change password</button>{' '}
            <button onClick={() => { session.clear(); router.replace('/login'); }}>Sign out</button>
          </span>
        </div>
        <nav className={css.tabs} aria-label="Student sections">
          <Link href="/me" className={path === '/me' ? css.on : ''} aria-current={path === '/me' ? 'page' : undefined}>Fees</Link>
          <Link href="/me/videos" className={path.startsWith('/me/videos') ? css.on : ''} aria-current={path.startsWith('/me/videos') ? 'page' : undefined}>Videos</Link>
        </nav>
        {children}
      </div>
      {pw && <ChangePasswordModal onClose={() => setPw(false)} onDone={() => setPw(false)} />}
    </MeContext.Provider>
  );
}
