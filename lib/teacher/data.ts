import type {
  NeedsActionItem,
  StudentRow,
  TeacherPost,
  TeacherProfile,
  WeeklySummary,
} from "./types";

// Mock data copied from the WebTeacher prototype (2-WebTeacher.dc.html).
// Async so UI components can later switch to Supabase queries unchanged.

const teacher: TeacherProfile = {
  name: "Cikgu Nurul Huda",
  school: "SK Taman Ceria",
  className: "1 Arif",
  totalStudents: 32,
  registeredParents: 30,
};

const posts: TeacherPost[] = [
  {
    id: "t1",
    category: "hw",
    title: "Lembaran kerja Matematik: Tambah hingga 20",
    dueLabel: "Hari ini, 9:00 mlm",
    read: 26,
    done: 18,
    total: 32,
    weekly: false,
    priority: "normal",
  },
  {
    id: "t2",
    category: "con",
    title: "Lawatan sambil belajar ke Zoo Negara",
    dueLabel: "Rabu, 2 Dis",
    read: 24,
    done: 21,
    total: 32,
    weekly: false,
    // Permission forms are time-sensitive in the prototype (pri: 'high').
    priority: "high",
  },
  {
    id: "t3",
    category: "bag",
    title: "Bawa buku cerita untuk Minggu Membaca",
    dueLabel: "Setiap Isnin",
    read: 30,
    done: 28,
    total: 32,
    weekly: true,
    priority: "normal",
  },
];

export async function getTeacher(): Promise<TeacherProfile> {
  return teacher;
}

export async function getMyPosts(): Promise<TeacherPost[]> {
  return posts;
}

export async function getNeedsAction(): Promise<NeedsActionItem[]> {
  return posts
    .filter((p) => p.total - p.read > 0 && !p.isNew)
    .sort((a, b) => b.total - b.read - (a.total - a.read))
    .slice(0, 2)
    .map((p) => ({
      postId: p.id,
      title: p.title,
      unreadCount: p.total - p.read,
    }));
}

export async function getWeeklySummary(): Promise<WeeklySummary> {
  return {
    formsSigned: "21/32",
    bagReady: "27/32",
    remindersSent: "58",
  };
}

/** Shared average read percentage across all posts (0-100).
    Used by the dashboard hero and the Kelas Saya page so both always agree. */
export async function getAverageReadPercent(): Promise<number> {
  const posts = await getMyPosts();
  const totalRead = posts.reduce((a, p) => a + p.read, 0);
  const totalSent = posts.reduce((a, p) => a + p.total, 0);
  return Math.round((totalRead / totalSent) * 100);
}

// First 10 students of class 1 Arif, exactly as in the prototype roster (ST).
const classRoster: StudentRow[] = [
  { name: "Abu Bakar", parentName: "Puan Aminah Yusof", registered: true, readsThisWeek: "5/5" },
  { name: "Aisyah Hafiz", parentName: "Encik Hafiz Omar", registered: true, readsThisWeek: "4/5" },
  { name: "Arjun Raj", parentName: "Puan Kavitha Raj", registered: true, readsThisWeek: "5/5" },
  { name: "Chloe Wong", parentName: "Encik Wong Kah Wai", registered: true, readsThisWeek: "3/5" },
  { name: "Danish Rahman", parentName: "Encik Rahman Ali", registered: true, readsThisWeek: "2/5" },
  { name: "Ethan Lee", parentName: "Puan Lee Mei Fong", registered: true, readsThisWeek: "5/5" },
  { name: "Haziq Farhan", parentName: "Puan Farah Izzati", registered: true, readsThisWeek: "4/5" },
  { name: "Irfan Syah", parentName: "Puan Siti Noor", registered: true, readsThisWeek: "1/5" },
  { name: "Kavin Muthu", parentName: "Encik Muthu Selvam", registered: false, readsThisWeek: "–" },
  { name: "Sofea Nadia", parentName: "Puan Nadia Kamal", registered: false, readsThisWeek: "–" },
];

export async function getClassRoster(): Promise<StudentRow[]> {
  return classRoster;
}
