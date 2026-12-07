"use client";

import Link from "next/link";
import type { TeachingOverview } from "@/lib/teacher/data";
import { useL } from "@/lib/i18n/useL";

/**
 * Adapts to the teacher: homeroom card only for a guru kelas, subject card
 * only when subjects are assigned, and a set-up prompt when neither exists.
 */
export function TeachingOverviewBody({ overview }: { overview: TeachingOverview }) {
  const L = useL();
  const { homeroom, subjects, year } = overview;
  const students = (n: number) => `${n} ${L("murid", n === 1 ? "student" : "students")}`;

  if (!homeroom && subjects.length === 0) {
    return (
      <section className="rounded-[22px] border-2 border-dashed border-[#D9CFF5] bg-[#FBF9FF] p-5">
        <h2 className="tp-heading m-0 text-xl font-extrabold">
          {L("Kelas & subjek saya", "My classes & subjects")}
        </h2>
        <p className="mt-1 text-sm font-bold text-[#5B6475]">
          {L(
            `Anda belum ada tugasan mengajar${year ? ` untuk ${year.name}` : ""}. Tetapkan kelas (guru kelas) atau subjek yang anda ajar supaya boleh menghantar pesanan.`,
            `You have no teaching assignments${year ? ` for ${year.name}` : ""} yet. Set your class (class teacher) or the subjects you teach so you can send messages.`,
          )}
        </p>
        <Link
          href="/teacher/assignments"
          className="mt-3 inline-flex h-10 items-center rounded-xl bg-[#6D28D9] px-4 text-sm font-black text-white"
        >
          {L("Tetapkan Tugasan Mengajar →", "Set teaching assignments →")}
        </Link>
      </section>
    );
  }

  return (
    <div className="flex flex-wrap gap-4">
      {homeroom && (
        <section className="flex min-w-[260px] flex-[1_1_300px] flex-col gap-2 rounded-[22px] border-2 border-[#E9E5F2] bg-[#F8F5FF] p-5">
          <span className="text-xs font-black tracking-wide text-[#5B3A99]">
            {L("GURU KELAS", "CLASS TEACHER")}
          </span>
          <h2 className="tp-heading m-0 text-2xl font-extrabold text-[#3B1A78]">{homeroom.name}</h2>
          <p className="m-0 text-sm font-extrabold text-[#5B3A99]">
            {students(homeroom.students)} ·{" "}
            {L(
              `${homeroom.linked} ada ibu bapa berdaftar`,
              `${homeroom.linked} with a registered parent`,
            )}
          </p>
          {homeroom.joinCode && (
            <p className="m-0 text-sm font-bold text-[#5B6475]">
              {L("Kod kelas", "Class code")}:{" "}
              <span className="rounded-lg bg-white px-2 py-0.5 font-black tracking-widest text-[#3B1A78]">
                {homeroom.joinCode}
              </span>
            </p>
          )}
          <Link href="/teacher/class" className="mt-1 text-sm font-black text-[#6D28D9]">
            {L("Lihat senarai murid →", "View student list →")}
          </Link>
        </section>
      )}

      {subjects.length > 0 && (
        <section className="flex min-w-[260px] flex-[1_1_300px] flex-col gap-3 rounded-[22px] border-2 border-[#E5EAF2] bg-[#F7FAFF] p-5">
          <span className="text-xs font-black tracking-wide text-[#315D9B]">
            {L("SUBJEK SAYA", "MY SUBJECTS")}
          </span>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {subjects.map((s) => (
              <li key={s.subjectId} className="flex flex-col gap-1.5">
                <span className="text-[15px] font-black text-[#1F2937]">{s.subjectName}</span>
                <span className="flex flex-wrap gap-1.5">
                  {s.classes.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#244777]"
                    >
                      {c.name} · {students(c.students)}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/teacher/assignments" className="text-sm font-black text-[#315D9B]">
            {L("Urus subjek →", "Manage subjects →")}
          </Link>
        </section>
      )}
    </div>
  );
}
