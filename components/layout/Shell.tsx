'use client';
import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, session } from '@/lib/api';
import { ROLE_LABEL, canOpen, homeFor, navFor } from '@/lib/roles';
import type { User } from '@/types/api';
import ChangePasswordModal from '@/components/team/ChangePasswordModal';
import Logo from './Logo';
import { MeContext } from './MeContext';

export default function Shell({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<User | null>(null);
  const [pw, setPw] = useState(false);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!session.get()) {
      router.replace('/login');
      return;
    }
    api<User>('/auth/me').then(setMe).catch(() => {});
  }, [router]);

  // Send people away from screens their role cannot use. The API refuses them too.
  const allowed = !!me && canOpen(me.role, path);
  useEffect(() => {
    if (me && !allowed) router.replace(homeFor(me.role));
  }, [me, allowed, router]);

  if (!me || !allowed) return <div className="boot" aria-busy="true" />;
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));
  const where = [ROLE_LABEL[me.role], me.branch].filter(Boolean).join(', ');

  return (
    <MeContext.Provider value={me}>
      <header className="nav side glass">
        <Link href={homeFor(me.role)} aria-label="Home" className="nav-logo"><Logo /></Link>
        <nav aria-label="Main">
          {navFor(me.role).map(([h, t]) => (
            <Link key={h} href={h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}>{t}</Link>
          ))}
        </nav>
        <div className="nav-user">
          <span className="who-am-i">{me.displayName || me.username}<span className="sub">{where}</span></span>
          {me.role !== 'SUPERADMIN' && <button className="btn btn-quiet" onClick={() => setPw(true)}>Password</button>}
          <button className="btn btn-quiet" onClick={() => { session.clear(); router.replace('/login'); }}>Sign out</button>
        </div>
      </header>
      <main key={path} className={path === '/' ? 'page flush' : 'page'}>{children}</main>
      {pw && <ChangePasswordModal onClose={() => setPw(false)} onDone={() => setPw(false)} />}
    </MeContext.Provider>
  );
}
