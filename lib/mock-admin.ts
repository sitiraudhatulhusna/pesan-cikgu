import type { MessageCategory, SchoolClass, SchoolNotice } from "./types";

// 12 kelas SK Taman Ceria – [kelas, guru, murid, ibu bapa berdaftar, % bacaan]
export const SCHOOL_NAME = "SK Taman Ceria";

export const CLASSES: SchoolClass[] = [
  { id: "1-arif", name: "1 Arif", teacher: "Cikgu Nurul Huda", students: 32, parentsRegistered: 32, readingRate: 89 },
  { id: "1-bestari", name: "1 Bestari", teacher: "Cikgu Azlina", students: 30, parentsRegistered: 29, readingRate: 82 },
  { id: "2-arif", name: "2 Arif", teacher: "Cikgu Faridah", students: 31, parentsRegistered: 31, readingRate: 91 },
  { id: "2-bestari", name: "2 Bestari", teacher: "Cikgu Lim Siew Ling", students: 29, parentsRegistered: 27, readingRate: 79 },
  { id: "3-arif", name: "3 Arif", teacher: "Cikgu Hasnah", students: 33, parentsRegistered: 32, readingRate: 84 },
  { id: "3-bestari", name: "3 Bestari", teacher: "Cikgu Daniel Raj", students: 30, parentsRegistered: 26, readingRate: 71 },
  { id: "4-arif", name: "4 Arif", teacher: "Cikgu Suresh", students: 32, parentsRegistered: 31, readingRate: 88 },
  { id: "4-bestari", name: "4 Bestari", teacher: "Cikgu Ramesh", students: 31, parentsRegistered: 31, readingRate: 86 },
  { id: "5-arif", name: "5 Arif", teacher: "Cikgu Rosmah", students: 34, parentsRegistered: 30, readingRate: 68 },
  { id: "5-bestari", name: "5 Bestari", teacher: "Cikgu Tan Wei Ming", students: 33, parentsRegistered: 33, readingRate: 90 },
  { id: "6-arif", name: "6 Arif", teacher: "Cikgu Zulkifli", students: 32, parentsRegistered: 32, readingRate: 93 },
  { id: "6-bestari", name: "6 Bestari", teacher: "Cikgu Aishah", students: 31, parentsRegistered: 30, readingRate: 85 },
];

export const WEEK_LABEL = "Minggu 30 Nov – 4 Dis 2026";

export const LATEST_NOTICES: SchoolNotice[] = [
  { id: "n1", category: "Announcement", title: "Cuti Peristiwa: Isnin, 7 Disember", meta: "26 Nov · 94% dibaca" },
  { id: "n2", category: "Event", title: "Hari Sukan Tahunan, 12 Disember", meta: "20 Nov · 88% dibaca" },
  { id: "n3", category: "Announcement", title: "Banjir kilat: murid pulang awal", meta: "4 Nov · 99% dibaca dalam 15 minit" },
];

export const READ_THRESHOLD = 75;
