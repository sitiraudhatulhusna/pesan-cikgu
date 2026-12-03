"use client";

import { useMemo, useState } from "react";
import type { PostCategory, TeacherPost } from "@/lib/teacher/types";
import { PostCard } from "./PostCard";

// Category filters, exact codes from the brief. Semua = no category filter.
const CATEGORY_FILTERS: Array<{ code: PostCategory | "all"; label: string }> = [
  { code: "all", label: "Semua" },
  { code: "ann", label: "Pengumuman" },
  { code: "hw", label: "Kerja rumah" },
  { code: "evt", label: "Aktiviti" },
  { code: "pay", label: "Bayaran" },
  { code: "con", label: "Borang kebenaran" },
  { code: "bag", label: "Peringatan barang" },
];

const STATUS_FILTERS: Array<{
  code: "all" | "incomplete" | "read";
  label: string;
}> = [
  { code: "all", label: "Semua" },
  { code: "incomplete", label: "Belum lengkap" },
  { code: "read", label: "Semua dah baca" },
];

const CHIP_OFF = {
  background: "#fff",
  color: "#1F2937",
  border: "2px solid #ECEEF3",
} as const;
const CHIP_ON = {
  background: "#6D28D9",
  color: "#fff",
  border: "2px solid #6D28D9",
} as const;

export function PostsBrowser({ posts }: { posts: TeacherPost[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PostCategory | "all">("all");
  const [status, setStatus] = useState<"all" | "incomplete" | "read">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (status === "incomplete" && p.read >= p.total) return false;
      if (status === "read" && p.read !== p.total) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [posts, query, category, status]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <label className="flex w-full flex-col gap-1.5 sm:w-72">
          <span className="text-[15px] font-black">Cari pesanan</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pesanan…"
            className="h-12 rounded-[14px] border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>
        <p className="text-[13px] font-bold text-[#5B6475] self-end pb-3">
          {filtered.length} daripada {posts.length} pesanan
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-black tracking-wide text-[#5B6475]">
          KATEGORI
        </span>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.code}
              type="button"
              aria-pressed={category === f.code}
              onClick={() => setCategory(f.code)}
              className="h-10 rounded-full px-3.5 text-sm font-black"
              style={category === f.code ? CHIP_ON : CHIP_OFF}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-black tracking-wide text-[#5B6475]">
          STATUS
        </span>
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.code}
              type="button"
              aria-pressed={status === f.code}
              onClick={() => setStatus(f.code)}
              className="h-10 rounded-full px-3.5 text-sm font-black"
              style={status === f.code ? CHIP_ON : CHIP_OFF}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-[22px] border-2 border-dashed border-[#ECEEF3] p-8 text-center text-[15px] font-extrabold text-[#5B6475]">
          Tiada pesanan sepadan. Cuba perkataan lain.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
