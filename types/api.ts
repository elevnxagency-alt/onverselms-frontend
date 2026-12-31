export type StudentStatus = 'ACTIVE' | 'ON_HOLD' | 'DROPPED';
export type DisplayStatus = 'PAID' | 'PENDING' | 'ON_HOLD' | 'DROPPED';
export type PaymentType = 'BOOKING' | 'INSTALLMENT' | 'REFUND';

export type Role = 'SUPERADMIN' | 'COUNSELLOR' | 'TUTOR' | 'MEDIA' | 'STUDENT';

export interface User {
  id: string;
  username: string;
  displayName?: string;
  active: boolean;
  role: Role;
  /** Counsellors and tutors only. */
  branch?: string;
  /** Student accounts: the fee record they belong to. */
  studentId?: string;
  studentName?: string;
  studentCode?: string;
  createdAt?: string;
}

export interface Payment {
  _id: string;
  student: string;
  type: PaymentType;
  amount: number;
  paidOn?: string | null;
  installmentNo?: number;
  full?: boolean;
  note?: string;
}

export interface Student {
  _id: string;
  courseIds?: string[];
  mode?: 'ONLINE' | 'OFFLINE';
  code: string;
  name: string;
  phone?: string;
  totalFee: number;
  closer?: string;
  status: StudentStatus;
  statusNote?: string;
  droppedOn?: string | null;
  remark?: string;
  branch?: string;
  fullName?: string;
  altPhone?: string;
  email?: string;
  dob?: string | null;
  address?: string;
  guardianName?: string;
  guardianRelation?: string;
  guardianPhone?: string;
  education?: string;
  careerGoal?: string;
  source?: string;
  registeredOn?: string | null;
}

export interface StudentSummary {
  booking: number;
  inst: number;
  refund: number;
  paid: number;
  balance: number;
  bookingPaid: boolean;
  installmentStarted: boolean;
  instCount: number;
  lastPaidOn: string | null;
  displayStatus: DisplayStatus;
}

export type StudentRow = Student & StudentSummary;
export interface StudentDetail extends StudentRow {
  payments: Payment[];
}
export interface StudentsResponse {
  rows: StudentRow[];
  closers: string[];
  branches: string[];
}

/** What a student account gets back about itself. */
export interface MyFees {
  code: string;
  name: string;
  branch?: string;
  status: DisplayStatus;
  totalFee: number;
  booking: number;
  inst: number;
  refund: number;
  paid: number;
  balance: number;
  payments: { _id: string; type: PaymentType; amount: number; paidOn?: string | null; installmentNo?: number; full?: boolean }[];
}

export type ContentPlatform = 'INSTAGRAM' | 'YOUTUBE' | 'FACEBOOK' | 'LINKEDIN' | 'WHATSAPP' | 'OTHER';
export type ContentFormat = 'REEL' | 'POST' | 'CAROUSEL' | 'STORY' | 'VIDEO' | 'OTHER';
export type ContentStatus = 'IDEA' | 'PLANNED' | 'IN_PRODUCTION' | 'SCHEDULED' | 'PUBLISHED';

export interface ContentItem {
  _id: string;
  title: string;
  platform: ContentPlatform;
  format: ContentFormat;
  status: ContentStatus;
  /** A calendar day at UTC midnight, or missing for an idea with no slot yet. */
  scheduledFor?: string | null;
  owner?: string;
  notes?: string;
  link?: string;
}

export type PlacementKind = 'PERMANENT' | 'INTERNSHIP' | 'PART_TIME' | 'FREELANCE' | 'CONTRACT' | 'OTHER';
export type PlacementStatus =
  | 'LEAD' | 'CONTACTED' | 'CV_SENT' | 'INTERVIEW' | 'OFFERED' | 'PLACED' | 'ON_HOLD' | 'NOT_INTERESTED' | 'OTHER';

export interface Placement {
  _id: string;
  companyName?: string;
  location?: string;
  contactedPerson?: string;
  number?: string;
  remarks?: string;
  kind: PlacementKind;
  /** Typed by the person when kind is OTHER. */
  kindOther?: string;
  status: PlacementStatus;
  statusOther?: string;
  package?: string;
  requiredResources?: string;
  designations?: string;
  updatedAt?: string;
}

export type PlanKey = 'ONE_TIME' | 'INSTALLMENT' | 'ADVANCE' | 'DISCONTINUED' | 'OTHER';

export interface PlanRow {
  key: PlanKey;
  label: string;
  committed: number;
  collected: number;
  balance: number;
  /** collected / committed, or null when nobody is in the plan */
  realization: number | null;
  students: number;
}

export interface CloserRow {
  name: string;
  students: number;
  contracted: number;
  collected: number;
  balance: number;
  efficiency: number | null;
  incentiveDue: number;
  incentiveGiven: number;
  remarks: string[];
  pendingAccounts: number;
}

export interface QueueRow {
  _id: string;
  code: string;
  name: string;
  phone?: string;
  closer?: string;
  fee: number;
  paid: number;
  balance: number;
  status: DisplayStatus;
  lastPaidOn: string | null;
}

export interface Dashboard {
  kpis: {
    students: number;
    quit: number;
    contracted: number;
    collected: number;
    pending: number;
    pendingAccounts: number;
    collectionRate: number;
    bookingsTotal: number;
    bookingsCount: number;
  };
  plans: PlanRow[];
  pipeline: { committed: number; collected: number; balance: number; students: number; realization: number | null };
  closers: CloserRow[];
  team: {
    students: number;
    contracted: number;
    collected: number;
    balance: number;
    incentiveDue: number;
    incentiveGiven: number;
    efficiency: number | null;
  };
  queue: QueueRow[];
  collected: number;
  booking: number;
  installments: number;
  refunds: number;
  pending: number;
  undated: number;
  students: number;
  counts: Record<DisplayStatus, number>;
  byMonth: { month: string; amount: number }[];
  recent: { _id: string; type: PaymentType; amount: number; paidOn: string; studentId: string; studentName?: string }[];
}

export interface IncentiveEntry {
  _id: string;
  closer: string;
  period?: string;
  bookingIncentive: number;
  fullIncentive: number;
  actualNeed: number;
  given: number;
  extra: number;
  remark?: string;
}

export interface CloserOverview {
  closer: string;
  studentsClosed: number;
  bookingPaidCount: number;
  installmentStartedCount: number;
  entries: IncentiveEntry[];
  totalNeed: number;
  totalGiven: number;
}

export interface AuditEntry {
  _id: string;
  username?: string;
  action: string;
  summary?: string;
  ip?: string;
  userAgent?: string;
  createdAt: string;
  changes?: Record<string, { from?: unknown; to?: unknown } | unknown>;
}
export interface AuditPage {
  rows: AuditEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface ImportReportRow {
  line: number;
  name: string;
  code: string;
  outcome: 'ok' | 'skipped' | 'error' | 'new';
  message: string;
  paid?: number;
  payments?: number;
}
export interface ImportResult {
  committed: boolean;
  created: number;
  updated: number;
  ok: number;
  added: number;
  skipped: number;
  errors: number;
  report: ImportReportRow[];
}

export type AccountType = 'INCOME' | 'EXPENSE';

export interface AccountEntry {
  _id: string;
  date: string | null;
  details: string;
  category: string;
  amount: number;
  type: AccountType;
  /** Running balance after this row, oldest first. */
  balance: number;
}

export interface AccountCategoryTotal {
  category: string;
  income: number;
  expense: number;
  net: number;
  count: number;
}

export interface AccountsOverview {
  categories: string[];
  summary: { income: number; investments: number; expenses: number; balance: number; byCategory: AccountCategoryTotal[] };
  entries: AccountEntry[];
  kadamToPsyra: { items: { _id: string; details: string; amount: number }[]; total: number };
}

export interface AccountImportResult {
  committed: boolean;
  created: number;
  ok: number;
  skipped: number;
  errors: number;
  totals: { income: number; investments: number; expenses: number };
  report: { line: number; details: string; outcome: 'ok' | 'skipped' | 'error'; message?: string }[];
}

export type FormFieldType =
  | 'TEXT' | 'TEXTAREA' | 'EMAIL' | 'PHONE' | 'NUMBER' | 'DATE' | 'SELECT' | 'RADIO' | 'CHECKBOXES' | 'BRANCH';

export interface FormField {
  /** Stable id. Answers are stored under it, so renaming a question never loses them. */
  key: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  options: string[];
  placeholder?: string;
  help?: string;
}

export interface FormDef {
  _id: string;
  title: string;
  description?: string;
  /** The public link is /f/<slug>. */
  slug: string;
  open: boolean;
  successMessage?: string;
  /** Empty: a form for every branch. */
  branch?: string;
  /** "ADMISSION" for the built-in first form, which cannot be deleted. */
  system?: string;
  fields: FormField[];
  /** Whether the signed-in user may edit or delete it. */
  manage: boolean;
  createdAt?: string;
}

export interface FormListItem extends FormDef {
  responseCount: number;
  lastResponseAt: string | null;
}

export interface FormAnswer {
  key: string;
  /** The question as it was worded when this person answered. */
  label: string;
  type: FormFieldType;
  value: string | string[];
}

export interface FormResponseRow {
  _id: string;
  branch?: string;
  createdAt: string;
  answers: FormAnswer[];
}

export interface FormResponses {
  form: FormDef;
  rows: FormResponseRow[];
}

/** What the public page gets. BRANCH questions arrive with their options already filled in. */
export interface PublicForm {
  title: string;
  description?: string;
  open: boolean;
  successMessage?: string;
  fields: FormField[];
}

export type VideoStatus = 'UPLOADING' | 'PROCESSING' | 'READY' | 'UPLOAD_FAILED' | 'ERROR';

/** Something students copy while watching a video. */
export interface Prompt {
  title: string;
  text: string;
}

/** What a Superadmin sees in Video management. */
export interface Video {
  _id: string;
  prompts: Prompt[];
  thumbnailUrl?: string;
  courseIds: string[];
  title: string;
  description?: string;
  status: VideoStatus;
  /** Bunny's own code. 3 means it is transcoding and encodeProgress is meaningful. */
  bunnyStatus?: number;
  encodeProgress?: number;
  durationSeconds?: number;
  failureReason?: string;
  fileName?: string;
  sizeBytes?: number;
  bunnyLibraryId: string;
  bunnyVideoId: string;
  createdAt: string;
}

/** What a student sees: viewing information only. */
export interface StudentVideo {
  _id: string;
  title: string;
  description?: string;
  durationSeconds?: number;
  createdAt: string;
}

export interface VideoPlayback {
  /** Signed, short-lived Bunny embed URL. */
  embedUrl: string;
  expiresAt: string;
}

export interface Course {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  highlights?: { title: string; text?: string }[];
  sheet?: { heading: string; prompts: { title: string; text: string }[] }[];
}

export interface Task {
  _id: string;
  title: string;
  instructions: string;
  rubric: string[];
  passScore: number;
  courseId: string;
  studentIds: string[];
  branch?: string;
  dueDate?: string | null;
  editable: boolean;
}

export interface TaskSubmission {
  _id: string;
  text?: string;
  fileName?: string;
  hasFile: boolean;
  attempt: number;
  submittedAt: string;
  ai: { status: 'pending' | 'done' | 'error'; score?: number; feedback?: string };
  review: { decision: 'APPROVED' | 'REDO'; score: number; feedback?: string; byName?: string } | null;
}

export interface TaskRow {
  studentId: string;
  name: string;
  code: string;
  submission: TaskSubmission | null;
}
