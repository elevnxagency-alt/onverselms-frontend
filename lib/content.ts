import type { ContentFormat, ContentPlatform, ContentStatus } from '@/types/api';

export const PLATFORMS: ContentPlatform[] = ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK', 'LINKEDIN', 'WHATSAPP', 'OTHER'];
export const FORMATS: ContentFormat[] = ['REEL', 'POST', 'CAROUSEL', 'STORY', 'VIDEO', 'OTHER'];
export const STATUSES: ContentStatus[] = ['IDEA', 'PLANNED', 'IN_PRODUCTION', 'SCHEDULED', 'PUBLISHED'];

export const PLATFORM_LABEL: Record<ContentPlatform, string> = {
  INSTAGRAM: 'Instagram', YOUTUBE: 'YouTube', FACEBOOK: 'Facebook', LINKEDIN: 'LinkedIn', WHATSAPP: 'WhatsApp', OTHER: 'Other',
};
export const FORMAT_LABEL: Record<ContentFormat, string> = {
  REEL: 'Reel', POST: 'Post', CAROUSEL: 'Carousel', STORY: 'Story', VIDEO: 'Video', OTHER: 'Other',
};
export const STATUS_LABEL: Record<ContentStatus, string> = {
  IDEA: 'Idea', PLANNED: 'Planned', IN_PRODUCTION: 'In production', SCHEDULED: 'Scheduled', PUBLISHED: 'Published',
};

const p2 = (n: number) => String(n).padStart(2, '0');
/** A calendar day as YYYY-MM-DD, built from parts so the time zone can never shift it. */
export const isoDay = (y: number, m: number, d: number) => `${y}-${p2(m + 1)}-${p2(d)}`;
export const dayKey = (d: Date) => isoDay(d.getFullYear(), d.getMonth(), d.getDate());
/** Stored dates are UTC midnight, so the first ten characters are the day. */
export const keyOf = (s?: string | null) => (s ? s.slice(0, 10) : '');

/** The weeks shown for a month, Monday first, padded with the neighbouring months' days. */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const total = Math.ceil((lead + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  return Array.from({ length: total }, (_, i) => {
    const d = new Date(year, month, 1 - lead + i);
    return { key: dayKey(d), date: d, inMonth: d.getMonth() === month };
  });
}
