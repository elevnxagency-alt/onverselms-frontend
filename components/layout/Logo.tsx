'use client';
import { useState } from 'react';
import { brand } from '@/lib/brand';

export default function Logo({ light = false, height = 28 }: { light?: boolean; height?: number }) {
  const [broken, setBroken] = useState(false);
  if (!brand.logo || broken) {
    return <span className={`logo-ph ${light ? 'on-dark' : ''}`} style={{ height }}>{brand.name}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={brand.logo} alt={brand.name} style={{ height, width: 'auto' }} onError={() => setBroken(true)} />;
}
