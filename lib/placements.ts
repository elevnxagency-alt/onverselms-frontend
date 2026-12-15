import type { Placement, PlacementKind, PlacementStatus } from '@/types/api';

export const KINDS: PlacementKind[] = ['PERMANENT', 'INTERNSHIP', 'PART_TIME', 'FREELANCE', 'CONTRACT', 'OTHER'];
export const KIND_LABEL: Record<PlacementKind, string> = {
  PERMANENT: 'Permanent', INTERNSHIP: 'Internship', PART_TIME: 'Part-time', FREELANCE: 'Freelance', CONTRACT: 'Contract', OTHER: 'Other',
};

/** In the order a lead usually moves, with the ways it can stop at the end. */
export const STATUSES: PlacementStatus[] = [
  'LEAD', 'CONTACTED', 'CV_SENT', 'INTERVIEW', 'OFFERED', 'PLACED', 'ON_HOLD', 'NOT_INTERESTED', 'OTHER',
];
export const STATUS_LABEL: Record<PlacementStatus, string> = {
  LEAD: 'New lead', CONTACTED: 'Contacted', CV_SENT: 'CV sent', INTERVIEW: 'Interview', OFFERED: 'Offer made',
  PLACED: 'Placed', ON_HOLD: 'On hold', NOT_INTERESTED: 'Not interested', OTHER: 'Other',
};

/** What to show for a row: the typed text when the option is "Other". */
export const kindText = (p: Pick<Placement, 'kind' | 'kindOther'>) =>
  p.kind === 'OTHER' ? p.kindOther || 'Other' : KIND_LABEL[p.kind];
export const statusText = (p: Pick<Placement, 'status' | 'statusOther'>) =>
  p.status === 'OTHER' ? p.statusOther || 'Other' : STATUS_LABEL[p.status];
