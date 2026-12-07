import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ClassesPage } from "./ClassesPage";
import { fetchAdminStats, requireAdmin } from "../gate";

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

  // Shared stats source — same function the dashboard uses, so counts
  // (ibu bapa berdaftar / sudah sertai kelas) can never diverge.
  const stats = await fetchAdminStats();
  const supabase = await createClient();

  // Invites with signup status.
  const { data: invites } = await supabase
    .from("invites")
    .select("id, email, role, status, created_at")
    .order("created_at", { ascending: false });

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, role");

  return (
    <ClassesPage
      classes={stats.classes}
      invites={(invites ?? []).map((i) => ({
        id: i.id,
        email: i.email,
        role: i.role as "teacher" | "parent",
        status: i.status as "pending" | "accepted",
        created_at: i.created_at,
      }))}
      profiles={(profiles ?? []).map((p) => ({
        id: p.id,
        full_name: p.full_name,
        role: p.role,
      }))}
      parentCount={stats.parentCount}
      parentsJoined={stats.parentsJoined}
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
