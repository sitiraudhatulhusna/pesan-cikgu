import Link from "next/link";
import { getTeachingOverview } from "@/lib/teacher/data";

/**
 * "Kelas & subjek saya" on the teacher dashboard. Adapts to the teacher:
 * homeroom card only for a guru kelas, subject card only when subjects are
 * assigned, and a prompt to set up Tugasan Mengajar when neither exists.
 */
export async function TeachingOverview() {
  const overview = await getTeachingOverview();
  const { homeroom, subjects, year } = overview;

  if (!homeroom && subjects.length === 0) {
    return (
      <section className="rounded-[22px] border-2 border-dashed border-[#D9CFF5] bg-[#FBF9FF] p-5">
        <h2 className="tp-heading m-0 text-xl font-extrabold">Kelas &amp; subjek saya</h2>
        <p className="mt-1 text-sm font-bold text-[#5B6475]">
          Anda belum ada tugasan mengajar{year ? ` untuk ${year.name}` : ""}. Tetapkan kelas
          (guru kelas) atau subjek yang anda ajar supaya boleh menghantar pesanan.
        </p>
        <Link
          href="/teacher/assignments"
          className="mt-3 inline-flex h-10 items-center rounded-xl bg-[#6D28D9] px-4 text-sm font-black text-white"
        >
          Tetapkan Tugasan Mengajar →
        </Link>
      </section>
    );
  }

  return (
    <div className="flex flex-wrap gap-4">
      {homeroom && (
        <section className="flex min-w-[260px] flex-[1_1_300px] flex-col gap-2 rounded-[22px] border-2 border-[#E9E5F2] bg-[#F8F5FF] p-5">
          <span className="text-xs font-black tracking-wide text-[#5B3A99]">GURU KELAS</span>
          <h2 className="tp-heading m-0 text-2xl font-extrabold text-[#3B1A78]">{homeroom.name}</h2>
          <p className="m-0 text-sm font-extrabold text-[#5B3A99]">
            {homeroom.students} murid · {homeroom.linked} ada ibu bapa berdaftar
          </p>
          {homeroom.joinCode && (
            <p className="m-0 text-sm font-bold text-[#5B6475]">
              Kod kelas:{" "}
              <span className="rounded-lg bg-white px-2 py-0.5 font-black tracking-widest text-[#3B1A78]">
                {homeroom.joinCode}
              </span>
            </p>
          )}
          <Link href="/teacher/class" className="mt-1 text-sm font-black text-[#6D28D9]">
            Lihat senarai murid →
          </Link>
        </section>
      )}

      {subjects.length > 0 && (
        <section className="flex min-w-[260px] flex-[1_1_300px] flex-col gap-3 rounded-[22px] border-2 border-[#E5EAF2] bg-[#F7FAFF] p-5">
          <span className="text-xs font-black tracking-wide text-[#315D9B]">SUBJEK SAYA</span>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {subjects.map((s) => (
              <li key={s.subjectId} className="flex flex-col gap-1.5">
                <span className="text-[15px] font-black text-[#1F2937]">{s.subjectName}</span>
                <span className="flex flex-wrap gap-1.5">
                  {s.classes.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#244777]"
                      title={`${c.students} murid`}
                    >
                      {c.name} · {c.students} murid
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/teacher/assignments" className="text-sm font-black text-[#315D9B]">
            Urus subjek →
          </Link>
        </section>
      )}
    </div>
  );
}
