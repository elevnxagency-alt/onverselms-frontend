'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Dashboard } from '@/types/api';
import Cash from '@/components/overview/Cash';
import Closers from '@/components/overview/Closers';
import Hero from '@/components/overview/Hero';
import Plans from '@/components/overview/Plans';
import Queue from '@/components/overview/Queue';

/**
 * Overview. Same numbers as the "Main page" tab of the fee collection workbook:
 * the six headline figures, payment plan performance, closer performance and incentives,
 * plus the follow-up queue the workbook's heading promises. The queue is filtered by the closer you pick above it.
 */
export default function Overview() {
  const [d, setD] = useState<Dashboard | null>(null);
  const [pick, setPick] = useState<string | null>(null);

  useEffect(() => {
    api<Dashboard>('/dashboard').then(setD).catch(() => {});
  }, []);
  if (!d) return <div className="boot" />;

  return (
    <>
      <Hero d={d} />
      <Plans d={d} />
      <Closers d={d} pick={pick} setPick={setPick} />
      <Queue d={d} pick={pick} setPick={setPick} />
      <Cash d={d} />
    </>
  );
}
