export type AdminTab = "dash" | "classes" | "notice";

export type NoticeKind = "cuti" | "acara" | "kecemasan";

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
