import { Suspense } from "react";
import { Dashboard } from "./Dashboard";
import { fetchAdminStats, requireAdmin } from "./gate";

export const metadata = { title: "Papan pemuka – Pesan Cikgu Admin" };

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-56 animate-pulse rounded bg-[#ECEEF3]" />
          <div className="h-9 w-80 animate-pulse rounded bg-[#ECEEF3]" />
        </div>
        <div className="h-12 w-56 animate-pulse rounded-2xl bg-[#ECEEF3]" />
      </div>
      <div className="flex flex-wrap gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 min-w-[200px] flex-1 animate-pulse rounded-[22px] bg-[#ECEEF3]" />
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="h-96 min-w-[420px] flex-[2_1_420px] animate-pulse rounded-3xl bg-[#ECEEF3]" />
        <div className="h-96 min-w-[280px] flex-1 animate-pulse rounded-3xl bg-[#ECEEF3]" />
      </div>
    </div>
  );
}

async function DashboardData() {
  const profile = await requireAdmin();
  const stats = await fetchAdminStats();
  return <Dashboard profileName={profile.full_name} stats={stats} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData />
    </Suspense>
  );
}
