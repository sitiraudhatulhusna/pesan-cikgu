import { Suspense } from "react";
import { AssignmentsManager } from "../components/AssignmentsManager";
import {
  getAcademicYear,
  getClassDirectory,
  getSubjectCatalog,
  getTeachingAssignments,
} from "@/lib/teacher/data";

export const metadata = {
  title: "Tugasan Mengajar – Portal Cikgu",
};

function AssignmentsSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-5">
      <div className="h-9 w-72 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-40 w-full animate-pulse rounded-2xl bg-[#ECEEF3]" />
      <div className="h-64 w-full animate-pulse rounded-2xl bg-[#ECEEF3]" />
    </div>
  );
}

async function AssignmentsData() {
  const [year, assignments, classDirectory, subjectCatalog] =
    await Promise.all([
      getAcademicYear(),
      getTeachingAssignments(),
      getClassDirectory(),
      getSubjectCatalog(),
    ]);

  return (
    <AssignmentsManager
      // Key by assignment content so saved changes re-mount the form with
      // fresh server data instead of stale useState initial values.
      key={`${assignments.classTeacher?.classId ?? "none"}-${assignments.subjects
        .map((s) => `${s.subjectId}:${s.classes.map((c) => c.id).join(",")}`)
        .join("|")}`}
      year={year}
      initialClassTeacher={assignments.classTeacher}
      initialSubjects={assignments.subjects}
      classDirectory={classDirectory}
      subjectCatalog={subjectCatalog}
    />
  );
}

export default function AssignmentsPage() {
  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <Suspense fallback={<AssignmentsSkeleton />}>
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-5">
          <AssignmentsData />
        </div>
      </Suspense>
    </main>
  );
}
