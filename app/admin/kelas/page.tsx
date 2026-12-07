import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ClassesPage } from "./ClassesPage";
import { requireAdmin, type AdminClassRow } from "../gate";

export const metadata = { title: "Kelas & akaun – Pesan Cikgu Admin" };

function ClassesSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-52 animate-pulse rounded bg-[#ECEEF3]" />
          <div className="h-9 w-64 animate-pulse rounded bg-[#ECEEF3]" />
        </div>
        <div className="h-12 w-44 animate-pulse rounded-2xl bg-[#ECEEF3]" />
      </div>
      <div className="h-[50px] w-full max-w-[420px] animate-pulse rounded-2xl bg-[#ECEEF3]" />
      <div className="h-96 w-full animate-pulse rounded-[20px] bg-[#ECEEF3]" />
    </div>
  );
}

async function ClassesData() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, level, teacher:profiles!classes_teacher_id_fkey(full_name)")
    .order("level")
    .order("name");

  const { data: children } = await supabase
    .from("children")
    .select("id, class_id");

  const { data: parentChildren } = await supabase
    .from("parent_children")
    .select("parent_id, child_id");

  const { data: messages } = await supabase
    .from("messages")
    .select("id, class_id, audience")
    .is("deleted_at", null);

  const { data: reads } = await supabase
    .from("message_reads")
    .select("message_id");

  // child → class
  const childClass = new Map<string, string>();
  for (const ch of children ?? []) {
    if (ch.class_id) childClass.set(ch.id, ch.class_id);
  }

  // parents per class, students per class
  const parentsByClass = new Map<string, Set<string>>();
  const studentsByClass = new Map<string, number>();
  for (const pc of parentChildren ?? []) {
    const cls = childClass.get(pc.child_id);
    if (cls) {
      if (!parentsByClass.has(cls)) parentsByClass.set(cls, new Set());
      parentsByClass.get(cls)!.add(pc.parent_id);
    }
  }
  for (const [, cls] of childClass) {
    studentsByClass.set(cls, (studentsByClass.get(cls) ?? 0) + 1);
  }

  const readsByMessage = new Map<string, number>();
  for (const r of reads ?? []) {
    readsByMessage.set(r.message_id, (readsByMessage.get(r.message_id) ?? 0) + 1);
  }

  const classRows: AdminClassRow[] = (classes ?? []).map((c) => {
    const teacher =
      (Array.isArray(c.teacher)
        ? (c.teacher[0] as { full_name?: string } | undefined)?.full_name
        : (c.teacher as { full_name?: string } | null)?.full_name) ?? "—";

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
      teacher,
      students,
      parents,
      messageCount: classMsgs.length,
      readingRate,
    };
  });

  // Invites with signup status (profile exists for that email?).
  const { data: invites } = await supabase
    .from("invites")
    .select("id, email, role, status, created_at")
    .order("created_at", { ascending: false });

  const { data: profilesForEmails } = await supabase
    .from("profiles")
    .select("id, full_name, role");

  // Invite status uses the invites.status column (pending/accepted).
  // "Sudah daftar" = accepted. Checking auth.users emails is not possible
  // via the anon API, so accepted status is set by the team manually.

  return (
    <ClassesPage
      classes={classRows}
      invites={(invites ?? []).map((i) => ({
        id: i.id,
        email: i.email,
        role: i.role as "teacher" | "parent",
        status: i.status as "pending" | "accepted",
        created_at: i.created_at,
      }))}
      profiles={(profilesForEmails ?? []).map((p) => ({
        id: p.id,
        full_name: p.full_name,
        role: p.role,
      }))}
    />
  );
}

export default function AdminKelasPage() {
  return (
    <Suspense fallback={<ClassesSkeleton />}>
      <ClassesData />
    </Suspense>
  );
}
