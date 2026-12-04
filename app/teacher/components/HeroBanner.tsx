import { getAverageReadPercent, getMyPosts, getTeacher } from "@/lib/teacher/data";

export async function HeroBanner() {
  const [teacher, posts, avgRead] = await Promise.all([
    getTeacher(),
    getMyPosts(),
    getAverageReadPercent(),
  ]);

  const pendingParents = posts.reduce((a, p) => a + (p.total - p.read), 0);
  const heroLine =
    avgRead >= 80
      ? `Kelas ${teacher.className} sedang cemerlang minggu ini!`
      : "Jom ingatkan ibu bapa yang belum baca";

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[32px] bg-[#6D28D9] p-6 text-white md:p-7">
      {/* Decorative circles, as in the prototype. */}
      <span
        aria-hidden="true"
        className="absolute -top-15 -right-12 h-47 w-47 rounded-full bg-[#FF8FAB]"
      />
      <span
        aria-hidden="true"
        className="absolute -top-15 -right-12 h-47 w-47 rounded-full shadow-[0_0_0_20px_rgba(255,143,171,0.22)]"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-17 -left-10 h-45 w-45 rounded-full bg-white/8"
      />

      <div className="relative max-w-[460px] flex-[1_1_320px]">
        <div className="text-sm font-black text-[#EDE4FF]">
          Guru kelas {teacher.className} · {teacher.school}
        </div>
        <h2 className="tp-heading mt-1 text-3xl font-extrabold leading-[1.08] md:text-4xl">
          {heroLine}
        </h2>
      </div>

      <div className="relative mr-0 flex flex-wrap gap-3 md:mr-20">
        <div className="min-w-30 rounded-[20px] bg-white/15 px-4.5 py-3.5">
          <div className="tp-heading text-3xl font-extrabold leading-none">
            {avgRead}%
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#EDE4FF]">
            purata dibaca
          </div>
        </div>
        <div className="min-w-30 rounded-[20px] bg-white/15 px-4.5 py-3.5">
          <div className="tp-heading text-3xl font-extrabold leading-none">
            {posts.length}
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#EDE4FF]">
            pesanan aktif
          </div>
        </div>
        <div className="min-w-30 rounded-[20px] bg-[#FFD43B] px-4.5 py-3.5 text-[#3B2A00]">
          <div className="tp-heading text-3xl font-extrabold leading-none">
            {pendingParents}
          </div>
          <div className="mt-1 text-[13px] font-extrabold">belum tanda</div>
        </div>
      </div>
    </div>
  );
}
