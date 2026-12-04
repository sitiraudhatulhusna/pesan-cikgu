import { PostsBrowser } from "../components/PostsBrowser";
import { getMyPosts } from "@/lib/teacher/data";

export const metadata = {
  title: "Pesanan Saya – Portal Cikgu",
};

export default async function TeacherPostsPage() {
  const posts = await getMyPosts();

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
        <div>
          <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
            Pesanan Saya
          </h1>
          <p className="mt-1.5 max-w-xl text-[15px] font-bold text-[#5B6475]">
            Urus semua pesanan yang anda hantar kepada ibu bapa: semak siapa
            yang sudah baca, cari pesanan dan tapis ikut kategori atau status.
          </p>
        </div>

        <p className="text-sm font-extrabold text-[#5B6475]">
          Jumlah pesanan: <span className="text-[#6D28D9]">{posts.length}</span>
        </p>

        <PostsBrowser posts={posts} />
      </div>
    </main>
  );
}
