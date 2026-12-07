import { Suspense } from "react";
import { connection } from "next/server";
import { RosterTable } from "../components/RosterTable";
import { ClassManager } from "./ClassManager";
import { ClassStatsBody, MyClassHeading } from "./ClassText";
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
      <MyClassHeading className={teacher.className} />

      <ClassManager initialClasses={myClasses} />

      <ClassStatsBody
        registeredParents={registeredParents}
        avgRead={avgRead}
        unregistered={unregistered}
      />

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
