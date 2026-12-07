"use client";

import Link from "next/link";
import { useL } from "@/lib/i18n/useL";

/** Create page: teacher has no class or subject this academic year. */
export function NoAssignmentsNotice() {
  const L = useL();
  return (
    <p className="rounded-card border-2 border-[#FFE4DE] bg-[#FFF7F5] p-5 text-[15px] font-bold text-[#B42318]">
      {L(
        "Tiada tugasan mengajar untuk tahun persekolahan semasa. Sila tetapkan guru kelas atau subjek anda di ",
        "No teaching assignments for the current school year. Please set your class or subjects under ",
      )}
      <Link href="/teacher/assignments" className="font-extrabold underline">
        {L("Tugasan Mengajar", "Teaching assignments")}
      </Link>
      {L(" dahulu.", " first.")}
    </p>
  );
}
