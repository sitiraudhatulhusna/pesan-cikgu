import { createClient } from "@/lib/supabase/server";
import type {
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

export async function getTeacher(): Promise<TeacherProfile> {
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

  const { data: kids } = await supabase
    .from("children")
    .select("id")
    .eq("class_id", cls?.[0]?.id ?? "");

  return {
    name: profile?.full_name ?? "Cikgu",
    school: "SK Taman Ceria",
    className: cls?.[0]?.name ?? "—",
    totalStudents: kids?.length ?? 0,
    registeredParents: kids?.length ?? 0,
  };
}

export async function getMyPosts(): Promise<TeacherPost[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: msgs } = await supabase
    .from("messages")
    .select("id, category, title, deadline, created_at, priority")
    .eq("sender_id", user?.id ?? "")
    .order("created_at", { ascending: false })
    .limit(20);

  const { data: myClasses } = await supabase
    .from("classes")
    .select("id")
    .eq("teacher_id", user?.id ?? "");

  const classIds = (myClasses ?? []).map((c) => c.id);

  const { data: kids } = await supabase
    .from("children")
    .select("id")
    .in(
      "class_id",
      classIds.length ? classIds : ["00000000-0000-0000-0000-000000000000"]
    );

  const total = kids?.length ?? 0;

  const { data: reads } = await supabase
    .from("message_reads")
    .select("message_id")
    .in(
      "message_id",
      (msgs ?? []).length ? (msgs ?? []).map((m) => m.id) : ["00000000-0000-0000-0000-000000000000"]
    );

  const readCount = new Map<string, number>();
  for (const r of reads ?? []) {
    readCount.set(r.message_id, (readCount.get(r.message_id) ?? 0) + 1);
  }

  return (msgs ?? []).map((m) => ({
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
    done: 0,
    total,
    weekly: false,
    priority:
      m.priority === "urgent" ? "urgent" : m.priority === "high" ? "high" : "normal",
  }));
}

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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

  const { count: reminderCount } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("sender_id", user?.id ?? "")
    .gte("created_at", weekAgo);

  return {
    formsSigned: "—",
    bagReady: "—",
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

/** Signed-form summary for the weekly summary card: forms fully answered. */
export async function getSignedFormsSummary(): Promise<string> {
  const forms = await getMyConsentForms();
  if (forms.length === 0) return "—";
  const responses = await getConsentResponses(forms.map((f) => f.form_id));
  const answered = new Set(responses.map((r) => `${r.form_id}:${r.child_name}`)).size;
  return `${answered}/${forms.length}`;
}
