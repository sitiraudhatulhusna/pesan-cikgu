import Link from "next/link";
import { Icon } from "./Icon";
import { SidebarNav } from "./SidebarNav";
import { getTeacher } from "@/lib/teacher/data";

export async function Sidebar() {
  const teacher = await getTeacher();

  return (
    <aside className="flex w-full flex-col gap-1.5 border-b-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-5 md:border-r-2 md:border-b-0 lg:w-[260px] lg:min-w-[220px] lg:max-w-[260px]">
      <Link
        href="/teacher"
        className="mb-4 flex items-center gap-2.5 px-2 text-[#1F2937] no-underline"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#6D28D9] text-white">
          <Icon name="logo" size={22} />
        </span>
        <span className="flex flex-col">
          <span className="tp-heading text-[21px] font-extrabold leading-tight">
            Pesan Cikgu
          </span>
          <span className="text-xs font-extrabold text-[#5B6475]">
            Portal cikgu
          </span>
        </span>
      </Link>

      <SidebarNav />

      <div className="mt-4 flex flex-col gap-1 rounded-[18px] bg-[#F1EBFF] p-3.5 lg:mx-2">
        <span className="text-xs font-black tracking-wide text-[#5B3A99]">
          KELAS SAYA
        </span>
        <span className="tp-heading text-2xl font-extrabold leading-tight text-[#3B1A78]">
          {teacher.className}
        </span>
        <span className="text-[13px] font-extrabold text-[#5B3A99]">
          {teacher.totalStudents} murid · {teacher.registeredParents} ibu bapa
          berdaftar
        </span>
      </div>

      <div className="mt-4 px-2 text-xs font-black text-[#5B6475] lg:mt-auto">
        Cikgu {teacher.name.split(" ").slice(1).join(" ")} · {teacher.school}
      </div>
    </aside>
  );
}
