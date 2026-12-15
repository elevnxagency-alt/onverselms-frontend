import type { Role } from '@/types/api';

export const ROLE_LABEL: Record<Role, string> = {
  SUPERADMIN: 'Superadmin',
  COUNSELLOR: 'Academic counsellor',
  TUTOR: 'Tutor',
  MEDIA: 'Media team',
  STUDENT: 'Student',
};

/** Roles an account can be created with, in the order the picker shows them. */
export const ROLE_ORDER: Role[] = ['SUPERADMIN', 'COUNSELLOR', 'TUTOR', 'MEDIA', 'STUDENT'];

/** Counsellors and tutors belong to one branch and only see its students. */
export const hasBranch = (r?: Role) => r === 'COUNSELLOR' || r === 'TUTOR';

/** Superadmins are the only ones who can change anything on students and fees. */
export const canEdit = (r?: Role) => r === 'SUPERADMIN';

const STAFF_PAGES = ['/students', '/fees', '/forms', '/placements'];

/** Where each role may go. The server enforces the same rules; this only keeps people off screens that would error. */
const OPEN: Record<Role, string[]> = {
  SUPERADMIN: ['/', '/students', '/fees', '/forms', '/placements', '/content', '/incentives', '/accounts', '/audit', '/team'],
  COUNSELLOR: STAFF_PAGES,
  TUTOR: STAFF_PAGES,
  MEDIA: ['/content'],
  STUDENT: ['/me'],
};

export const NAV: [string, string][] = [
  ['/', 'Overview'],
  ['/students', 'Students'],
  ['/fees', 'Fee collection'],
  ['/forms', 'Forms'],
  ['/placements', 'Placements'],
  ['/content', 'Content calendar'],
  ['/incentives', 'Incentives'],
  ['/accounts', 'Accounts'],
  ['/audit', 'Audit log'],
  ['/team', 'Team'],
];

export const homeFor = (r: Role) => OPEN[r][0];
export const navFor = (r: Role) => NAV.filter(([h]) => OPEN[r].includes(h));
export const canOpen = (r: Role, path: string) =>
  OPEN[r].some((h) => (h === '/' ? path === '/' : path === h || path.startsWith(h + '/')));
