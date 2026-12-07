import { getAverageReadPercent, getMyPosts, getTeacher } from "@/lib/teacher/data";
import { HeroBody } from "./HeroBody";

export async function HeroBanner() {
  const [teacher, posts, avgRead] = await Promise.all([
    getTeacher(),
    getMyPosts(),
    getAverageReadPercent(),
  ]);

  const pendingParents = posts.reduce((a, p) => a + (p.total - p.read), 0);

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

      <HeroBody
        teacher={teacher}
        avgRead={avgRead}
        postsLength={posts.length}
        pendingParents={pendingParents}
      />
    </div>
  );
}
