"use client";

import type { PostCategory, TeacherPost } from "@/lib/teacher/types";
import { Icon, type IconName } from "./Icon";
import { RemindButton } from "./RemindButton";
import { MessageActions } from "./MessageActions";

// Category → [label, chip background, chip/icon color] (prototype C()).
const CATEGORY: Record<
  PostCategory,
  [label: string, bg: string, fg: string, icon: IconName]
> = {
  hw: ["Kerja rumah", "#F1EBFF", "#6D28D9", "hw"],
  bag: ["Peringatan barang", "#FFF2D1", "#8A4B08", "bag"],
  evt: ["Aktiviti", "#E2F7EA", "#047857", "evt"],
  con: ["Borang kebenaran", "#FFE6EE", "#B0174F", "con"],
  pay: ["Bayaran", "#FFF2D1", "#8A4B08", "pay"],
  ann: ["Pengumuman", "#E6EFFF", "#1D4ED8", "ann"],
};

function progressBarColor(pct: number) {
  return pct >= 80 ? "#10A36B" : pct >= 50 ? "#2563EB" : "#F59E0B";
}

// Prototype priority styling: high → yellow, urgent → red (pris map).
const PRIORITY: Record<
  Exclude<TeacherPost["priority"], "normal">,
  [label: string, bg: string, fg: string]
> = {
  high: ["Penting", "#FFF2D1", "#8A4B08"],
  urgent: ["Segera", "#FFE4DE", "#B42318"],
};

export function PostCard({
  post,
  isOwner = true,
}: {
  post: TeacherPost;
  /** Show Edit/Padam — only the sender sees them. */
  isOwner?: boolean;
}) {
  const [label, bg, fg, icon] = CATEGORY[post.category];
  const pct = post.total ? Math.round((post.read / post.total) * 100) : 0;
  const unread = post.total - post.read;
  const cs = post.consentSummary;

  return (
    <article className="tp-card flex flex-col gap-3 rounded-[22px] border-2 border-[#ECEEF3] bg-white p-4 sm:flex-row sm:items-center sm:gap-3.5">
      <span
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
        style={{ background: bg, color: fg }}
      >
        <Icon name={icon} size={25} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap gap-1.5">
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-extrabold"
            style={{ background: bg, color: fg }}
          >
            {label}
          </span>
          {post.isNew && (
            <span className="tp-pop rounded-full bg-[#FFC83D] px-2.5 py-0.5 text-xs font-black text-[#3B2A00]">
              Baru dihantar
            </span>
          )}
          {post.weekly && (
            <span className="rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-xs font-extrabold text-[#475066]">
              Ulang mingguan
            </span>
          )}
          {post.priority !== "normal" && (
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-extrabold"
              style={{
                background: PRIORITY[post.priority][1],
                color: PRIORITY[post.priority][2],
              }}
            >
              {PRIORITY[post.priority][0]}
            </span>
          )}
        </span>
        <span className="text-base font-black text-[#1F2937]">{post.title}</span>
        <span className="text-[13px] font-bold text-[#5B6475]">
          {post.dueLabel}
        </span>
      </span>

      <span className="flex w-full flex-col gap-1.5 sm:w-48">
        <span className="text-right text-sm font-black text-[#1D4ED8]">
          {post.read}/{post.total} dibaca
        </span>
        <span className="block h-2.5 overflow-hidden rounded-full bg-[#EEF1F6]">
          <span
            className="tp-bar block h-full rounded-full"
            style={{
              width: `${pct}%`,
              background: progressBarColor(pct),
            }}
          />
        </span>
        {unread > 0 && (
          <RemindButton messageId={post.id} unreadCount={unread} />
        )}
        {/* Edit + Padam: right-aligned under the read progress; phones get
            the same row (MessageActions handles the layout). */}
        {isOwner && (
          <MessageActions
            messageId={post.id}
            impact={
              { reads: post.read, form_responses: cs ? cs.approved + cs.denied : 0 } as const
            }
            className="mt-1 sm:mt-1.5"
          />
        )}
        {cs && (
          <span className="mt-1 flex flex-wrap gap-1.5 text-xs font-black">
            <span className="rounded-full bg-[#E2F7EA] px-2.5 py-1 text-[#047857]">
              {cs.approved} benarkan
            </span>
            <span className="rounded-full bg-[#FFE4DE] px-2.5 py-1 text-[#B42318]">
              {cs.denied} tidak benarkan
            </span>
            <span className="rounded-full bg-[#FFF2D1] px-2.5 py-1 text-[#8A4B08]">
              {cs.pending} belum jawab
            </span>
          </span>
        )}
      </span>
      {cs && cs.rows.length > 0 && (
        <details className="w-full rounded-xl bg-[#F8F7FC] p-3 text-sm">
          <summary className="cursor-pointer font-black text-[#6D28D9]">
            Jawapan borang kebenaran
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {cs.rows.map((r, i) => (
              <li key={`${r.childName}-${i}`} className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-[#1F2937]">{r.childName}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-black ${
                    r.response === "Saya benarkan"
                      ? "bg-[#E2F7EA] text-[#047857]"
                      : "bg-[#FFE4DE] text-[#B42318]"
                  }`}
                >
                  {r.response}
                </span>
                <span className="text-xs font-bold text-[#5B6475]">
                  {r.parentName} ·{" "}
                  {new Date(r.signedAt).toLocaleString("ms-MY", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
