import type { Metadata } from 'next';
import { ReactNode } from 'react';

// Public forms are shared by link, not found by search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PublicFormLayout({ children }: { children: ReactNode }) {
  return children;
}
