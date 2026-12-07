import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { NoticePage } from "./NoticePage";
import { requireAdmin } from "../gate";

export const metadata = { title: "Notis sekolah – Pesan Cikgu Admin" };

function NotisSkeleton() {
  return (
    <div className="flex max-w-[720px] flex-col gap-[18px]">
      <div className="h-4 w-64 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-9 w-72 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-96 w-full animate-pulse rounded-3xl bg-[#ECEEF3]" />
    </div>
  );
}

async function NotisData() {
  await requireAdmin();
  const supabase = await createClient();

  const { count: parentCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "parent");

  const { count: teacherCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "teacher");

  return (
    <NoticePage
      parentCount={parentCount ?? 0}
      teacherCount={teacherCount ?? 0}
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
