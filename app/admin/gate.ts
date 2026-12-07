import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export interface AdminProfile {
  id: string;
  full_name: string;
  role: string;
}

/**
 * Loads the signed-in user's profile and enforces the admin role.
 * Redirects unauthenticated users to the landing page (auth modal) and
 * non-admins to their own portal. connection() keeps the dynamic date
 * reads below out of prerendering.
 */
export async function requireAdmin(): Promise<AdminProfile> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/");

  if (profile.role !== "admin") {
    if (profile.role === "teacher") redirect("/teacher");
    redirect("/parent");
  }

  return profile;
}

const MONTHS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];

/** Monday–Friday week label in Malaysia time, e.g. "Minggu 7 – 11 Dis 2026". */
export function currentWeekLabel(now: Date): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [y, m, d] = fmt.format(now).split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun … 6 Sat
  const mondayOffset = dow === 0 ? -6 : 1 - dow;

  const fmtDay = (offset: number) => {
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    return { day: dt.getUTCDate(), month: dt.getUTCMonth(), year: dt.getUTCFullYear() };
  };
  const mon = fmtDay(mondayOffset);
  const fri = fmtDay(mondayOffset + 4);
  return `Minggu ${mon.day} – ${fri.day} ${MONTHS[fri.month]} ${fri.year}`;
}

/** Start of the current Malaysia-time week (Monday 00:00 MY) as ISO. */
export function weekStartIso(now: Date): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [y, m, d] = fmt.format(now).split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  // Monday 00:00 in MY time = Monday 16:00 UTC of the previous day.
  const monday = new Date(Date.UTC(y, m - 1, d + mondayOffset));
  monday.setUTCHours(16, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - 1);
  return monday.toISOString();
}

export interface AdminClassRow {
  id: string;
  name: string;
  level: number;
  teacher: string;
  students: number;
  parents: number;
  /** students with at least one registered parent (ibu & bapa count once) */
  linkedStudents: number;
  messageCount: number;
  /** reads ÷ (messages × parents), 0–100; null when nothing measurable */
  readingRate: number | null;
}

export interface AdminNoticeRow {
  id: string;
  category: string;
  priority: string;
  title: string;
  created_at: string;
  updated_at?: string | null;
  /** % of parents who have read it; null when no parents exist */
  readPct: number | null;
}

export interface AdminStats {
  weekLabel: string;
  classes: AdminClassRow[];
  parentCount: number;
  /** parents linked to at least one class (distinct) */
  parentsJoined: number;
  studentCount: number;
  /** null = "Tiada borang lagi" */
  formsSignedPct: number | null;
  messagesThisWeek: number;
  notices: AdminNoticeRow[];
  /** true when at least one class has messages (KPI gate) */
  hasClassMessages: boolean;
}

function unwrapName(t: unknown): string {
  const arr = t as { full_name?: string }[] | { full_name?: string } | null;
  return (Array.isArray(arr) ? arr[0]?.full_name : arr?.full_name) ?? "—";
}

/** Server-side stats for the admin dashboard. All reads go through RLS. */
export async function fetchAdminStats(): Promise<AdminStats> {
  await connection();
  const supabase = await createClient();

  const now = new Date();
  const weekLabel = currentWeekLabel(now);
  const weekStart = weekStartIso(now);
  const monthStartIso = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  ).toISOString();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, level, teacher:profiles!classes_teacher_id_fkey(full_name)")
    .order("level")
    .order("name");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, role");

  const { data: children } = await supabase
    .from("children")
    .select("id, class_id");

  const { data: messages } = await supabase
    .from("messages")
    .select("id, class_id, audience, created_at")
    .is("deleted_at", null);

  const { data: reads } = await supabase
    .from("message_reads")
    .select("message_id, reader_id, child_id");

  const { data: parentChildren } = await supabase
    .from("parent_children")
    .select("parent_id, child_id");

  const parentCount = (profiles ?? []).filter((p) => p.role === "parent").length;

  // child → class map
  const childClass = new Map<string, string>();
  for (const ch of children ?? []) {
    if (ch.class_id) childClass.set(ch.id, ch.class_id);
  }

  // parents per class, students per class
  const parentsByClass = new Map<string, Set<string>>();
  const linkedByClass = new Map<string, Set<string>>();
  const studentsByClass = new Map<string, number>();
  for (const pc of parentChildren ?? []) {
    const cls = childClass.get(pc.child_id);
    if (cls) {
      if (!parentsByClass.has(cls)) parentsByClass.set(cls, new Set());
      parentsByClass.get(cls)!.add(pc.parent_id);
      if (!linkedByClass.has(cls)) linkedByClass.set(cls, new Set());
      linkedByClass.get(cls)!.add(pc.child_id);
    }
  }
  for (const [, cls] of childClass) {
    studentsByClass.set(cls, (studentsByClass.get(cls) ?? 0) + 1);
  }

  // Distinct parents who read each message (receipts are per child, so a
  // parent with two children would otherwise count twice and pass 100%).
  const readersByMessage = new Map<string, Set<string>>();
  for (const r of reads ?? []) {
    const set = readersByMessage.get(r.message_id) ?? new Set<string>();
    set.add(r.reader_id);
    readersByMessage.set(r.message_id, set);
  }
  const readsByMessage = new Map<string, number>();
  for (const [id, set] of readersByMessage) readsByMessage.set(id, set.size);

  const classRows: AdminClassRow[] = (classes ?? []).map((c) => {
    const classMsgs = (messages ?? []).filter(
      (m) => m.audience === "kelas" && m.class_id === c.id
    );
    const parents = parentsByClass.get(c.id)?.size ?? 0;
    const students = studentsByClass.get(c.id) ?? 0;

    let totalReads = 0;
    for (const m of classMsgs) totalReads += readsByMessage.get(m.id) ?? 0;

    const denominator = classMsgs.length * parents;
    const readingRate =
      classMsgs.length > 0 && parents > 0
        ? Math.min(100, Math.round((totalReads / denominator) * 100))
        : null;

    return {
      id: c.id,
      name: c.name,
      level: c.level,
      teacher: unwrapName(c.teacher),
      students,
      parents,
      linkedStudents: linkedByClass.get(c.id)?.size ?? 0,
      messageCount: classMsgs.length,
      readingRate,
    };
  });

  const hasClassMessages = classRows.some((c) => c.messageCount > 0);

  const messagesThisWeek = (messages ?? []).filter(
    (m) => m.created_at >= weekStart
  ).length;

  // Consent: answered ÷ (forms this month × children), null when no forms.
  const { count: formsThisMonth } = await supabase
    .from("consent_forms")
    .select("*", { count: "exact", head: true })
    .gte("created_at", monthStartIso);

  let formsSignedPct: number | null = null;
  if ((formsThisMonth ?? 0) > 0) {
    const { count: answered } = await supabase
      .from("consent_responses")
      .select("*", { count: "exact", head: true })
      .gte("signed_at", monthStartIso);
    const expected = (formsThisMonth ?? 0) * Math.max(1, children?.length ?? 0);
    formsSignedPct =
      expected > 0 ? Math.min(100, Math.round(((answered ?? 0) / expected) * 100)) : null;
  }

  // Latest school-wide notices with real read %.
  const { data: schoolMsgs } = await supabase
    .from("messages")
    .select("id, category, priority, title, created_at, updated_at")
    .eq("audience", "sekolah")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(4);

  const notices: AdminNoticeRow[] = (schoolMsgs ?? []).map((m) => ({
    id: m.id,
    category: m.category,
    priority: m.priority,
    title: m.title,
    created_at: m.created_at,
    updated_at: (m.updated_at as string | null) ?? null,
    readPct:
      parentCount > 0
        ? Math.min(100, Math.round(((readsByMessage.get(m.id) ?? 0) / parentCount) * 100))
        : null,
  }));

  // Distinct parents actually linked to a class via parent_children.
  const parentsJoined = new Set(
    (parentChildren ?? [])
      .map((pc) => pc.parent_id)
      .filter((pid) => (profiles ?? []).some((p) => p.id === pid && p.role === "parent"))
  ).size;

  return {
    weekLabel,
    classes: classRows,
    parentCount,
    parentsJoined,
    studentCount: children?.length ?? 0,
    formsSignedPct,
    messagesThisWeek,
    notices,
    hasClassMessages,
  };
}
