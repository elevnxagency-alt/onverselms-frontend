'use client';
import { useRouter } from 'next/navigation';
import { session } from '@/lib/api';

export default function UseLms() {
  const router = useRouter();
  return (
    <main className="page">
      <h1 className="h-page">Students use the Onverse learning site</h1>
      <p><a href="https://lms.onverse.in">Open lms.onverse.in</a> and sign in with the same username and password.</p>
      <button className="btn" onClick={() => { session.clear(); router.replace('/login'); }}>Sign out</button>
    </main>
  );
}
