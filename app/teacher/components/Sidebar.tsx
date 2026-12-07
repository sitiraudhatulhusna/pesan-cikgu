import { Suspense } from "react";
import { getTeacher } from "@/lib/teacher/data";
import { LogoutButton } from "@/components/LogoutButton";
import { SidebarShell, ClassCardBody, UserNameRow } from "./SidebarShell";

function SidebarClassSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-2 rounded-[18px] bg-[#F1EBFF] p-3.5 lg:mx-2">
      <div className="h-3 w-20 animate-pulse rounded bg-[#D9CFF5]" />
      <div className="h-7 w-24 animate-pulse rounded bg-[#D9CFF5]" />
      <div className="h-3 w-40 animate-pulse rounded bg-[#D9CFF5]" />
    </div>
  );
}

export function Sidebar() {
  return (
    <SidebarShell>
      {/* Class card: desktop only — the dashboard shows the same info on phones. */}
      <div className="hidden lg:block">
        <Suspense fallback={<SidebarClassSkeleton />}>
          <SidebarClassCard />
        </Suspense>
      </div>

      {/* Phones: name + log out on one row. Desktop: stacked at the bottom. */}
      <div className="mt-1 flex flex-row items-center justify-between gap-2 px-2 lg:mt-auto lg:flex-col lg:items-stretch">
        <Suspense fallback={<span className="text-xs font-black text-[#5B6475]">…</span>}>
          <SidebarUserName />
        </Suspense>
        <LogoutButton className="flex h-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] px-3.5 text-sm font-extrabold text-[#1D4ED8] lg:h-10" />
      </div>
    </SidebarShell>
  );
}

async function SidebarClassCard() {
  const teacher = await getTeacher();
  return <ClassCardBody teacher={teacher} />;
}

async function SidebarUserName() {
  const teacher = await getTeacher();
  return <UserNameRow teacher={teacher} />;
}
