import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ClassesPage } from "./ClassesPage";
import { requireAdmin, unwrapTeacher } from "../gate";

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

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, role, class_id");

  return (
    <ClassesPage
      classes={(classes ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        level: c.level,
        teacher: unwrapTeacher(c.teacher)?.full_name ?? "—",
      }))}
      profiles={(profiles ?? []).map((p) => ({
        id: p.id,
        full_name: p.full_name,
        role: p.role,
        class_id: p.class_id,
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
