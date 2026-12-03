import { HeroBanner } from "./components/HeroBanner";
import { NeedsAction } from "./components/NeedsAction";
import { PostCard } from "./components/PostCard";
import { WeeklySummaryCard } from "./components/WeeklySummaryCard";
import { getMyPosts, getNeedsAction } from "@/lib/teacher/data";

export default async function TeacherDashboardPage() {
  const [posts, needsAction] = await Promise.all([
    getMyPosts(),
    getNeedsAction(),
  ]);

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-extrabold text-[#5B6475]">
              Isnin, 30 November 2026
            </div>
            <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
              Papan pemuka
            </h1>
          </div>
        </div>

        <HeroBanner />

        <div className="flex flex-wrap items-start gap-4.5">
          <section className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
            <h2 className="tp-heading m-0 text-2xl font-extrabold">
              Pesanan saya
            </h2>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </section>

          <section className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5">
            <NeedsAction items={needsAction} />
            <WeeklySummaryCard />
          </section>
        </div>
      </div>
    </main>
  );
}
