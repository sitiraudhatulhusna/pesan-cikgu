// Types for the Teacher Portal dashboard.
// Mirrors the data shapes shown in the WebTeacher prototype (2-WebTeacher.dc.html).

export type PostCategory =
  | "hw" // Kerja rumah
  | "bag" // Peringatan barang
  | "evt" // Aktiviti
  | "con" // Borang kebenaran
  | "pay" // Bayaran
  | "ann"; // Pengumuman

export type MessagePriority = "normal" | "high" | "urgent";

export interface TeacherProfile {
  name: string;
  school: string;
  className: string;
  totalStudents: number;
  registeredParents: number;
  /** Distinct subjects taught this academic year. */
  subjectCount?: number;
}

export interface TeacherPost {
  id: string;
  category: PostCategory;
  title: string;
  /** Human-readable due date label, e.g. "Hari ini, 9:00 mlm". */
  dueLabel: string;
  /** Parents who have read the message. */
  read: number;
  /** Parents who completed the requested action (signed, packed, paid...). */
  done: number;
  /** Total parents the message was sent to. */
  total: number;
  /** Recurs every week (e.g. reading every Monday). */
  weekly: boolean;
  /** Just published — shows the "Baru dihantar" badge. */
  isNew?: boolean;
  /** Urgency shown on cards: high → "Penting", urgent → "Segera". */
  /** Present when the post carries a consent form. */
  consentSummary?: ConsentSummary;
  priority: MessagePriority;
  /** Who the post went to, as a key: "kelas|1 Amanah" or "subjek|Matematik|2 Bijak". */
  targetLabel?: string;
}

export interface ParentReadStatus {
  name: string;
  childName: string;
  hasRead: boolean;
  /** Parent completed the action, not just read it. */
  hasDone: boolean;
}

export interface NeedsActionItem {
  postId: string;
  title: string;
  unreadCount: number;
}

export interface WeeklySummary {
  formsSigned: string;
  bagReady: string;
  remindersSent: string;
}

export interface StudentRow {
  /** Student's full name, e.g. "Abu Bakar". */
  name: string;
  /** Registered parent/guardian name, e.g. "Puan Aminah Yusof". */
  parentName: string;
  /** Whether the parent has registered an account. */
  registered: boolean;
  /** Reads this week, preformatted (e.g. "5/5"), or "–" when unregistered. */
  readsThisWeek: string;
}

/** Consent status for one child on a consent-bearing post. */
export interface ConsentStatusRow {
  childName: string;
  response: "Saya benarkan" | "Tidak benarkan";
  parentName: string;
  signedAt: string;
}

export interface ConsentSummary {
  formId: string;
  approved: number;
  denied: number;
  pending: number;
  rows: ConsentStatusRow[];
}
