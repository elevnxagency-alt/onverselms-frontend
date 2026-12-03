'use client';
import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, session } from '@/lib/api';
import type { User } from '@/types/api';
import Logo from './Logo';

const NAV: [string, string][] = [
  ['/', 'Overview'],
  ['/students', 'Students'],
  ['/fees', 'Fee collection'],
  ['/incentives', 'Incentives'],
  ['/audit', 'Audit log'],
  ['/team', 'Team'],
];

export default function Shell({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<User | null>(null);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!session.get()) {
      router.replace('/login');
      return;
    }
    api<User>('/auth/me').then(setMe).catch(() => {});
  }, [router]);

  if (!me) return <div className="boot" aria-busy="true" />;
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));

  return (
    <>
      <header className="nav glass">
        <Link href="/" aria-label="Overview" className="nav-logo"><Logo /></Link>
        <nav aria-label="Main">
          {NAV.map(([h, t]) => (
            <Link key={h} href={h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}>{t}</Link>
          ))}
        </nav>
        <div className="nav-user">
          <span>{me.displayName || me.username}</span>
          <button className="btn btn-quiet" onClick={() => { session.clear(); router.replace('/login'); }}>Sign out</button>
        </div>
      </header>
      <main key={path} className={path === '/' ? 'page flush' : 'page'}>{children}</main>
    </>
  );
}
