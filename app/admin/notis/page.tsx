import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { NoticePage, type SentNotice } from "./NoticePage";
import { requireAdmin } from "../gate";

export const metadata = { title: "Notis sekolah – Pesan Cikgu Admin" };

function NotisSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]">
      <div className="h-4 w-64 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-9 w-72 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-96 w-full animate-pulse rounded-3xl bg-[#ECEEF3]" />
    </div>
  );
}

async function NotisData() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { count: parentCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "parent");

  const { count: teacherCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "teacher");

  // Notices this admin has sent (for the "Notis dihantar" list).
  const { data: sent } = await supabase
    .from("messages")
    .select("id, category, priority, title, deadline, end_date, created_at")
    .eq("audience", "sekolah")
    .eq("sender_id", admin.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(10);

  const initialNotices: SentNotice[] = (sent ?? []).map((n) => ({
    id: n.id,
    category: n.category,
    priority: n.priority,
    title: n.title,
    deadline: n.deadline,
    end_date: n.end_date,
    created_at: n.created_at,
  }));

  return (
    <NoticePage
      parentCount={parentCount ?? 0}
      teacherCount={teacherCount ?? 0}
      senderId={admin.id}
      initialNotices={initialNotices}
    />
  );
}

export default function AdminNotisPage() {
  return (
    <Suspense fallback={<NotisSkeleton />}>
      <NotisData />
    </Suspense>
  );
}
