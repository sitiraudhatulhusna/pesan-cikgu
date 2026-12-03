export type AdminTab = "dash" | "classes" | "notice";

export type NoticeKind = "cuti" | "acara" | "kecemasan";

export type Audience = "kelas" | "sekolah";

// Shared message shape for teacher and admin (school-wide) messages.
export interface Message {
  id: string;
  kind: NoticeKind;
  title: string;
  body: string;
  audience: Audience;
  className?: string; // set when audience === "kelas"
  sender: string;
  createdAt: string; // ISO
}

export interface SchoolClass {
  id: string;
  name: string;
  teacher: string;
  students: number;
  parentsRegistered: number;
  readingRate: number; // percent
}

export interface SchoolNotice {
  id: string;
  kind: NoticeKind;
  title: string;
  meta: string;
}
