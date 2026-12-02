import { RosterTable } from "../components/RosterTable";
import {
  getAverageReadPercent,
  getClassRoster,
  getTeacher,
} from "@/lib/teacher/data";

export const metadata = {
  title: "Kelas Saya – Portal Cikgu",
};

export default async function TeacherClassPage() {
  const [teacher, roster, avgRead] = await Promise.all([
    getTeacher(),
    getClassRoster(),
    getAverageReadPercent(),
  ]);

  const unregistered = roster.filter((r) => !r.registered).length;
  const registeredParents = `${teacher.registeredParents}/${teacher.totalStudents}`;

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4">
        <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
          Kelas saya: {teacher.className}
        </h1>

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
    </main>
  );
}
