import { Suspense } from "react";
import { PostsBrowser } from "../components/PostsBrowser";
import { PostsHeading } from "../components/PostsHeading";
import { getMyPosts } from "@/lib/teacher/data";

export const metadata = {
  title: "Pesanan Saya – Portal Cikgu",
};

function PostsSkeleton() {
  return (
    <div className="flex w-full max-w-[1120px] flex-col gap-5">
      <div className="h-9 w-64 animate-pulse rounded bg-[#ECEEF3]" />
      <div className="h-24 w-full animate-pulse rounded-2xl bg-[#ECEEF3]" />
      <div className="h-24 w-full animate-pulse rounded-2xl bg-[#ECEEF3]" />
    </div>
  );
}

async function PostsData() {
  const posts = await getMyPosts();

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
      <PostsHeading total={posts.length} />

      <PostsBrowser posts={posts} />
    </div>
  );
}

export default function TeacherPostsPage() {
  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <Suspense fallback={<PostsSkeleton />}>
        <PostsData />
      </Suspense>
    </main>
  );
}
