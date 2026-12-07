import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { malaysiaDate } from "@/lib/date";
import { SCHOOL_NAME } from "@/lib/school";
import type {
  ConsentStatusRow,
  ConsentSummary,
  NeedsActionItem,
  StudentRow,
  TeacherPost,
  TeacherProfile,
  WeeklySummary,
} from "./types";

/**
 * Data layer for the teacher portal, backed by Supabase.
 * Function signatures unchanged from the mock so components need no edits.
 */

async function loadTeacher(): Promise<TeacherProfile> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("id", user?.id ?? "")
    .single();

  const { data: cls } = await supabase
    .from("classes")
    .select("id, name")
    .eq("teacher_id", profile?.id ?? "")
    .order("level")
    .limit(1);

  const classId: string | null = cls?.[0]?.id ?? null;
  let kidIds: string[] = [];
  if (classId) {
    const { data } = await supabase.from("children").select("id").eq("class_id", classId);
    kidIds = (data ?? []).map((k) => k.id as string);
  }

  // Children with at least one registered parent.
  const linkedChildren = new Set<string>();
  if (kidIds.length) {
    const { data } = await supabase
      .from("parent_children")
      .select("child_id")
      .in("child_id", kidIds);
    for (const l of data ?? []) linkedChildren.add(l.child_id as string);
  }

  return {
    name: profile?.full_name ?? "Cikgu",
    school: SCHOOL_NAME,
    className: cls?.[0]?.name ?? "—",
    totalStudents: kidIds.length,
    registeredParents: linkedChildren.size,
    subjectCount: await countMySubjects(supabase, user?.id ?? null),
  };
}

/** Distinct subjects this teacher teaches in the current academic year. */
async function countMySubjects(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string | null,
): Promise<number> {
  if (!userId) return 0;
  const { data: year } = await supabase
    .from("academic_years")
    .select("id")
    .eq("is_current", true)
    .limit(1);
  const yearId = year?.[0]?.id;
  if (!yearId) return 0;
  const { data } = await supabase
    .from("teacher_subject_assignments")
    .select("subject_id")
    .eq("teacher_id", userId)
    .eq("academic_year_id", yearId);
  return new Set((data ?? []).map((r) => r.subject_id as string)).size;
}

async function loadMyPosts(): Promise<TeacherPost[]> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: msgs } = await supabase
    .from("messages")
    .select(
      "id, category, title, deadline, created_at, priority, class_id, subject_id, subjects(name), classes(name)",
    )
    .eq("sender_id", user?.id ?? "")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(20);

  // Recipient totals per class: every message is class-scoped (audience
  // 'kelas'), so the denominator is the number of parent links in that
  // class — for homeroom and subject messages alike.
  const msgClassIds = [
    ...new Set((msgs ?? []).map((m) => m.class_id).filter(Boolean)),
  ] as string[];

  const { data: kids } = await supabase
    .from("children")
    .select("id, class_id")
    .in(
      "class_id",
      msgClassIds.length ? msgClassIds : ["00000000-0000-0000-0000-000000000000"]
    );

  const { data: links } = await supabase
    .from("parent_children")
    .select("child_id, parent_id")
    .in(
      "child_id",
      (kids ?? []).length ? (kids ?? []).map((k) => k.id) : ["00000000-0000-0000-0000-000000000000"]
    );

  // class_id → distinct parents (recipients). A parent with two children in
  // the same class counts once, matching the per-reader read count below.
  const classOfChild = new Map<string, string>(
    (kids ?? []).map((k): [string, string] => [k.id, k.class_id]),
  );
  const parentsByClass = new Map<string, Set<string>>();
  for (const l of links ?? []) {
    const classId = classOfChild.get(l.child_id);
    if (!classId) continue;
    const set = parentsByClass.get(classId) ?? new Set<string>();
    set.add(l.parent_id);
    parentsByClass.set(classId, set);
  }
  const totalByClass = new Map<string, number>();
  for (const [classId, set] of parentsByClass) totalByClass.set(classId, set.size);

  const { data: reads } = await supabase
    .from("message_reads")
    .select("message_id, reader_id")
    .in(
      "message_id",
      (msgs ?? []).length ? (msgs ?? []).map((m) => m.id) : ["00000000-0000-0000-0000-000000000000"]
    );

  // Dedupe per (message, reader): a parent with several children in the
  // class is still one recipient.
  const readKeys = new Set<string>();
  for (const r of reads ?? []) readKeys.add(`${r.message_id}:${r.reader_id}`);
  const readCount = new Map<string, number>();
  for (const key of readKeys) {
    const messageId = key.slice(0, key.lastIndexOf(":"));
    readCount.set(messageId, (readCount.get(messageId) ?? 0) + 1);
  }

  // Consent responses for this teacher's consent posts.
  const msgIds = (msgs ?? []).map((m) => m.id);
  const { data: forms } = await supabase
    .from("consent_forms")
    .select("id, message_id")
    .in(
      "message_id",
      msgIds.length ? msgIds : ["00000000-0000-0000-0000-000000000000"]
    );

  const formByMsg = new Map((forms ?? []).map((f) => [f.message_id as string, f.id]));
  const { data: responses } = await supabase
    .from("consent_responses")
    .select("form_id, response, parent_name, signed_at, child_id, children(full_name)")
    .in(
      "form_id",
      (forms ?? []).length ? (forms ?? []).map((f) => f.id) : ["00000000-0000-0000-0000-000000000000"]
    );

  const responsesByMsg = new Map<string, ConsentStatusRow[]>();
  for (const r of responses ?? []) {
    const msgId =
      [...formByMsg.entries()].find(([, formId]) => formId === r.form_id)?.[0];
    if (!msgId) continue;
    const kids2 = r.children as unknown as { full_name?: string }[] | { full_name?: string } | null;
    const childName = Array.isArray(kids2) ? kids2[0]?.full_name : kids2?.full_name;
    const list = responsesByMsg.get(msgId) ?? [];
    list.push({
      childName: childName ?? "—",
      response: r.response as "Saya benarkan" | "Tidak benarkan",
      parentName: r.parent_name,
      signedAt: r.signed_at,
    });
    responsesByMsg.set(msgId, list);
  }

  return (msgs ?? []).map((m) => {
    const rows = responsesByMsg.get(m.id) ?? [];
    const total = m.class_id ? (totalByClass.get(m.class_id) ?? 0) : 0;
    const consentSummary: ConsentSummary | undefined = formByMsg.has(m.id)
      ? {
          formId: formByMsg.get(m.id)!,
          approved: rows.filter((r) => r.response === "Saya benarkan").length,
          denied: rows.filter((r) => r.response === "Tidak benarkan").length,
          pending: Math.max(0, total - rows.length),
          rows,
        }
      : undefined;

    return {
      id: m.id,
      category:
        m.category === "Homework"
          ? "hw"
          : m.category === "Event"
            ? "evt"
            : m.category === "Consent"
              ? "con"
              : m.category === "Payment"
                ? "pay"
                : "ann",
      title: m.title,
      dueLabel: m.deadline ?? "",
      read: readCount.get(m.id) ?? 0,
      done: consentSummary?.approved ?? 0,
      total,
      weekly: false,
      priority:
        m.priority === "urgent" ? "urgent" : m.priority === "high" ? "high" : "normal",
      consentSummary,
      targetLabel: targetLabelOf(m.subjects, m.classes),
    };
  });
}

/**
 * Language-neutral target key: "subjek|Matematik|2 Bijak" or "kelas|1 Amanah".
 * PostCard's targetText() turns it into the BM/EN label.
 */
function targetLabelOf(subjects: unknown, classes: unknown): string {
  const one = (v: unknown): { name?: string } | null =>
    Array.isArray(v) ? (v[0] ?? null) : ((v as { name?: string } | null) ?? null);
  const subjectName = one(subjects)?.name;
  const className = one(classes)?.name ?? "";
  return subjectName ? `subjek|${subjectName}|${className}` : `kelas|${className}`;
}

/**
 * Cached per request (React cache): the sidebar, hero banner, dashboard and
 * weekly card all ask for the same data, which used to run ~40 queries per
 * page load. Now each runs once per render.
 */
export const getTeacher = cache(loadTeacher);
export const getMyPosts = cache(loadMyPosts);

export async function getNeedsAction(): Promise<NeedsActionItem[]> {
  const posts = await getMyPosts();
  return posts
    .filter((p) => p.total - p.read > 0)
    .sort((a, b) => b.total - b.read - (a.total - a.read))
    .slice(0, 2)
    .map((p) => ({
      postId: p.id,
      title: p.title,
      unreadCount: p.total - p.read,
    }));
}

export async function getWeeklySummary(): Promise<WeeklySummary> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

  const { count: reminderCount } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("sender_id", user?.id ?? "")
    .is("deleted_at", null)
    .gte("reminded_at", weekAgo);

  // Bag readiness for tomorrow (Malaysia time): packed items / all items
  // created from this teacher's posts.
  const tomorrow = malaysiaDate(1);
  const { data: bag } = await supabase
    .from("bag_items")
    .select("is_packed")
    .eq("created_by", user?.id ?? "")
    .eq("for_date", tomorrow);
  const bagTotal = bag?.length ?? 0;
  const bagPacked = (bag ?? []).filter((b) => b.is_packed).length;

  // Real consent figures: responses received vs children in the teacher's classes.
  const forms = await getMyConsentForms();
  const responses = await getConsentResponses(forms.map((f) => f.form_id));
  const answered = new Set(responses.map((r) => `${r.form_id}:${r.child_name}`)).size;

  return {
    // "answered|forms" — WeeklySummaryBody formats it in BM / EN.
    formsSigned: forms.length ? `${answered}|${forms.length}` : "—",
    bagReady: bagTotal ? `${bagPacked}/${bagTotal} item` : "—",
    remindersSent: String(reminderCount ?? 0),
  };
}

/** Shared average read percentage across all posts (0-100). */
export async function getAverageReadPercent(): Promise<number> {
  const posts = await getMyPosts();
  const totalRead = posts.reduce((a, p) => a + p.read, 0);
  const totalSent = posts.reduce((a, p) => a + p.total, 0);
  return totalSent ? Math.round((totalRead / totalSent) * 100) : 0;
}

export async function getClassRoster(): Promise<StudentRow[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: myClasses } = await supabase
    .from("classes")
    .select("id")
    .eq("teacher_id", user?.id ?? "");

  const classIds = (myClasses ?? []).map((c) => c.id);

  const { data: kids } = await supabase
    .from("children")
    .select("id, full_name")
    .in(
      "class_id",
      classIds.length ? classIds : ["00000000-0000-0000-0000-000000000000"]
    );

  const { data: links } = await supabase
    .from("parent_children")
    .select("child_id")
    .in(
      "child_id",
      (kids ?? []).length ? (kids ?? []).map((k) => k.id) : ["00000000-0000-0000-0000-000000000000"]
    );

  const linked = new Set((links ?? []).map((l) => l.child_id));

  return (kids ?? []).map((k) => ({
    name: k.full_name,
    parentName: linked.has(k.id) ? "Berdaftar" : "—",
    registered: linked.has(k.id),
    readsThisWeek: "–",
  }));
}

export interface MyClass {
  id: string;
  name: string;
  level: number;
  join_code: string;
  studentCount: number;
}

/** All classes this teacher teaches, with child counts and join codes. */
export async function getMyClasses(): Promise<MyClass[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user?.id ?? "")
    .single();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, level, join_code")
    .eq("teacher_id", profile?.id ?? "")
    .order("level")
    .order("name");

  if (!classes?.length) return [];

  const { data: kids } = await supabase
    .from("children")
    .select("id, class_id")
    .in("class_id", classes.map((c) => c.id));

  return classes.map((c) => ({
    ...c,
    studentCount: (kids ?? []).filter((k) => k.class_id === c.id).length,
  }));
}

/** Teacher's own messages with consent form ids (for the responses view). */
export interface MyConsentForm {
  form_id: string;
  message_id: string | null;
  title: string;
}

export async function getMyConsentForms(): Promise<MyConsentForm[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: forms } = await supabase
    .from("consent_forms")
    .select("id, message_id, title")
    .eq("created_by", user?.id ?? "")
    .order("created_at", { ascending: false });

  return (forms ?? []).map((f) => ({ form_id: f.id, message_id: f.message_id, title: f.title }));
}

export interface ConsentResponseRow {
  form_id: string;
  child_name: string;
  response: string;
  parent_name: string;
  signed_at: string;
}

export async function getConsentResponses(formIds: string[]): Promise<ConsentResponseRow[]> {
  if (formIds.length === 0) return [];
  const supabase = await createClient();

  const { data: responses } = await supabase
    .from("consent_responses")
    .select("form_id, response, parent_name, signed_at, child_id, children(full_name)")
    .in("form_id", formIds)
    .order("signed_at", { ascending: false });

  return (responses ?? []).map((r) => {
    const kids = r.children as unknown as { full_name?: string }[] | { full_name?: string } | null;
    const childName = Array.isArray(kids) ? kids[0]?.full_name : kids?.full_name;
    return {
      form_id: r.form_id,
      child_name: childName ?? "—",
      response: r.response,
      parent_name: r.parent_name,
      signed_at: r.signed_at,
    };
  });
}

// ---------------------------------------------------------------------------
// Teaching assignments (Tugasan Mengajar) — academic-year aware.
// ---------------------------------------------------------------------------

export interface ClassOption {
  id: string;
  name: string;
  level: number;
}

export interface AcademicYearInfo {
  id: string;
  name: string;
}

export interface SubjectOption {
  id: string;
  name: string;
}

export interface ClassTeacherAssignment {
  classId: string;
  className: string;
  classLevel: number;
}

export interface SubjectAssignment {
  subjectId: string;
  subjectName: string;
  /** Classes the teacher teaches this subject to this year. */
  classes: ClassOption[];
}

export interface TeachingAssignments {
  year: AcademicYearInfo | null;
  /** Current-year guru kelas assignment, if any. */
  classTeacher: ClassTeacherAssignment | null;
  subjects: SubjectAssignment[];
}

export async function getAcademicYear(): Promise<AcademicYearInfo | null> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase
    .from("academic_years")
    .select("id, name")
    .eq("is_current", true)
    .limit(1);
  return data?.[0] ?? null;
}

/** Full assignment view for the Tugasan Mengajar page (current year). */
export async function getTeachingAssignments(): Promise<TeachingAssignments> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const year = await getAcademicYear();
  if (!year || !user) {
    return { year, classTeacher: null, subjects: [] };
  }

  const [classRows, subjectRows] = await Promise.all([
    supabase
      .from("teacher_class_assignments")
      .select("class_id, is_class_teacher, classes(id, name, level)")
      .eq("teacher_id", user.id)
      .eq("academic_year_id", year.id)
      .eq("is_class_teacher", true),
    supabase
      .from("teacher_subject_assignments")
      .select("subject_id, class_id, subjects(name), classes(id, name, level)")
      .eq("teacher_id", user.id)
      .eq("academic_year_id", year.id)
      .order("class_id"),
  ]);

  const homeroom = (classRows.data ?? [])[0];
  const classTeacher = homeroom
    ? {
        classId: homeroom.class_id,
        className: (homeroom.classes as unknown as { name: string })?.name ?? "—",
        classLevel:
          (homeroom.classes as unknown as { level: number })?.level ?? 0,
      }
    : null;

  // Group subject rows by subject.
  const bySubject = new Map<string, SubjectAssignment>();
  for (const row of subjectRows.data ?? []) {
    const subjectName =
      (row.subjects as unknown as { name: string } | null)?.name ?? "—";
    const cls = row.classes as unknown as {
      id: string;
      name: string;
      level: number;
    } | null;
    let entry = bySubject.get(row.subject_id);
    if (!entry) {
      entry = { subjectId: row.subject_id, subjectName, classes: [] };
      bySubject.set(row.subject_id, entry);
    }
    if (cls) {
      entry.classes.push({ id: cls.id, name: cls.name, level: cls.level });
    }
  }

  return { year, classTeacher, subjects: [...bySubject.values()] };
}

export interface AnnouncementOptions {
  year: AcademicYearInfo | null;
  /** Classes where the teacher is guru kelas this year. */
  classTeacherClasses: ClassOption[];
  /** Subject assignments this year, grouped per subject. */
  subjects: SubjectAssignment[];
}

/** What the create-announcement page may offer the teacher. */
export async function getAnnouncementOptions(): Promise<AnnouncementOptions> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const year = await getAcademicYear();
  if (!year || !user) {
    return { year, classTeacherClasses: [], subjects: [] };
  }

  const [classRows, subjectRows] = await Promise.all([
    supabase
      .from("teacher_class_assignments")
      .select("class_id, classes(id, name, level)")
      .eq("teacher_id", user.id)
      .eq("academic_year_id", year.id)
      .eq("is_class_teacher", true),
    supabase
      .from("teacher_subject_assignments")
      .select("subject_id, class_id, subjects(name), classes(id, name, level)")
      .eq("teacher_id", user.id)
      .eq("academic_year_id", year.id)
      .order("class_id"),
  ]);

  const classTeacherClasses = (classRows.data ?? [])
    .map((r) => r.classes as unknown as { id: string; name: string; level: number } | null)
    .filter((c): c is ClassOption => c !== null);

  const bySubject = new Map<string, SubjectAssignment>();
  for (const row of subjectRows.data ?? []) {
    const subjectName =
      (row.subjects as unknown as { name: string } | null)?.name ?? "—";
    const cls = row.classes as unknown as {
      id: string;
      name: string;
      level: number;
    } | null;
    let entry = bySubject.get(row.subject_id);
    if (!entry) {
      entry = { subjectId: row.subject_id, subjectName, classes: [] };
      bySubject.set(row.subject_id, entry);
    }
    if (cls) {
      entry.classes.push({ id: cls.id, name: cls.name, level: cls.level });
    }
  }

  return {
    year,
    classTeacherClasses,
    subjects: [...bySubject.values()],
  };
}

/** All classes (safe subset) via the list_class_directory RPC. */
export async function getClassDirectory(): Promise<ClassOption[]> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.rpc("list_class_directory");
  return (data ?? []) as ClassOption[];
}

/** Subject catalog for pickers. */
export async function getSubjectCatalog(): Promise<SubjectOption[]> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase
    .from("subjects")
    .select("id, name")
    .order("name");
  return (data ?? []) as SubjectOption[];
}

// ---------------------------------------------------------------------------
// Dashboard overview: homeroom class + subject × class grid with counts.
// ---------------------------------------------------------------------------

export interface OverviewClass {
  id: string;
  name: string;
  students: number;
  /** Children with at least one registered parent. */
  linked: number;
  joinCode: string | null;
}

export interface TeachingOverview {
  year: AcademicYearInfo | null;
  homeroom: OverviewClass | null;
  subjects: { subjectId: string; subjectName: string; classes: OverviewClass[] }[];
}

export async function getTeachingOverview(): Promise<TeachingOverview> {
  const assignments = await getTeachingAssignments();
  const classIds = [
    ...new Set(
      [
        assignments.classTeacher?.classId,
        ...assignments.subjects.flatMap((s) => s.classes.map((c) => c.id)),
      ].filter((id): id is string => !!id),
    ),
  ];

  const supabase = await createClient();
  const students = new Map<string, number>();
  const linked = new Map<string, number>();
  const codes = new Map<string, string | null>();

  if (classIds.length) {
    const [{ data: kids }, { data: cls }] = await Promise.all([
      supabase.from("children").select("id, class_id").in("class_id", classIds),
      supabase.from("classes").select("id, join_code").in("id", classIds),
    ]);
    for (const c of cls ?? []) codes.set(c.id as string, (c.join_code as string) ?? null);

    const kidIds = (kids ?? []).map((k) => k.id as string);
    const linkedKids = new Set<string>();
    if (kidIds.length) {
      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .in("child_id", kidIds);
      for (const l of links ?? []) linkedKids.add(l.child_id as string);
    }
    for (const k of kids ?? []) {
      const classId = k.class_id as string;
      students.set(classId, (students.get(classId) ?? 0) + 1);
      if (linkedKids.has(k.id as string)) {
        linked.set(classId, (linked.get(classId) ?? 0) + 1);
      }
    }
  }

  const toOverview = (id: string, name: string): OverviewClass => ({
    id,
    name,
    students: students.get(id) ?? 0,
    linked: linked.get(id) ?? 0,
    joinCode: codes.get(id) ?? null,
  });

  return {
    year: assignments.year,
    homeroom: assignments.classTeacher
      ? toOverview(assignments.classTeacher.classId, assignments.classTeacher.className)
      : null,
    subjects: assignments.subjects.map((s) => ({
      subjectId: s.subjectId,
      subjectName: s.subjectName,
      classes: s.classes.map((c) => toOverview(c.id, c.name)),
    })),
  };
}
