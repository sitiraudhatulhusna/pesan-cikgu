import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "../gate";
import { TeacherApprovals, type TeacherAccount } from "./TeacherApprovals";

export const metadata = { title: "Pengesahan cikgu – Pesan Cikgu Admin" };

function ApprovalsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-9 w-64 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-40 w-full animate-pulse rounded-[20px] bg-[#ECEEF3]" />
      <div className="h-64 w-full animate-pulse rounded-[20px] bg-[#ECEEF3]" />
    </div>
  );
}

async function ApprovalsData() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_teacher_accounts");

  const accounts: TeacherAccount[] = ((data ?? []) as TeacherAccount[]).map((a) => ({
    id: a.id,
    full_name: a.full_name,
    email: a.email,
    status: a.status,
    created_at: a.created_at,
    status_changed_at: a.status_changed_at,
  }));

  return <TeacherApprovals initial={accounts} loadError={error ? error.message : null} />;
}

export default function AdminTeacherApprovalsPage() {
  return (
    <Suspense fallback={<ApprovalsSkeleton />}>
      <ApprovalsData />
    </Suspense>
  );
}
