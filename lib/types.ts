export type AdminTab = "dash" | "classes" | "notice";

export interface SchoolClass {
  id: string;
  name: string;
  teacher: string;
  students: number;
  parentsRegistered: number;
  readingRate: number; // percent
}

export type MessageCategory =
  | "Announcement"
  | "Homework"
  | "Event"
  | "Payment"
  | "Consent";

export type MessagePriority = "normal" | "high" | "urgent";

export type Audience = "kelas" | "sekolah";

export interface SchoolNotice {
  id: string;
  category: MessageCategory;
  title: string;
  meta: string;
}

// Shared message shape for teacher and admin (school-wide) messages.
export interface Message {
  id: string;
  category: MessageCategory;
  priority: MessagePriority;
  title: string;
  body: string;
  deadline?: string | null; // ISO date (yyyy-mm-dd)
  checklist?: string[] | null;
  requires_consent?: boolean;
  audience: Audience;
  className?: string; // set when audience === "kelas"
  sender: string;
  createdAt: string; // ISO
}
