import { Suspense } from "react";
import { connection } from "next/server";
import { RosterTable } from "../components/RosterTable";
import { ClassManager } from "./ClassManager";
import {
  getAverageReadPercent,
  getClassRoster,
  getMyClasses,
  getTeacher,
} from "@/lib/teacher/data";

export const metadata = {
  title: "Kelas Saya – Portal Cikgu",
};

function ClassSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4">
      <div className="h-9 w-72 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="flex flex-wrap gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 min-w-[180px] flex-1 animate-pulse rounded-[22px] bg-[#ECEEF3]" />
        ))}
      </div>
      <div className="h-80 w-full animate-pulse rounded-2xl bg-[#ECEEF3]" />
    </div>
  );
}

async function ClassData() {
  await connection();
  const [teacher, roster, avgRead, myClasses] = await Promise.all([
    getTeacher(),
    getClassRoster(),
    getAverageReadPercent(),
    getMyClasses(),
  ]);

  const unregistered = roster.filter((r) => !r.registered).length;
  const registeredParents = `${teacher.registeredParents}/${teacher.totalStudents}`;

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4">
      <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
        Kelas saya: {teacher.className}
      </h1>

      <ClassManager initialClasses={myClasses} />

      <div className="flex flex-wrap gap-3">
        <div className="min-w-[180px] flex-[1_1_180px] rounded-[22px] bg-[#E2F7EA] p-4">
          <div className="tp-heading text-3xl font-extrabold leading-none text-[#065F46]">
            {registeredParents}
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#2F6B55]">
            ibu bapa berdaftar
          </div>
        </div>
        <div className="min-w-[180px] flex-[1_1_180px] rounded-[22px] bg-[#E6EFFF] p-4">
          <div className="tp-heading text-3xl font-extrabold leading-none text-[#1E3A8A]">
            {avgRead}%
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#1D4ED8]">
            purata dibaca
          </div>
        </div>
        <div className="min-w-[180px] flex-[1_1_180px] rounded-[22px] bg-[#FFF2D1] p-4">
          <div className="tp-heading text-3xl font-extrabold leading-none text-[#5B3A00]">
            {unregistered}
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#8A4B08]">
            belum daftar
          </div>
        </div>
      </div>

      <RosterTable rows={roster} />
    </div>
  );
}

export default function TeacherClassPage() {
  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <Suspense fallback={<ClassSkeleton />}>
        <ClassData />
      </Suspense>
    </main>
  );
}
