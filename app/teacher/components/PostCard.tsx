"use client";

import type { PostCategory, TeacherPost } from "@/lib/teacher/types";
import { Icon, type IconName } from "./Icon";
import { RemindButton } from "./RemindButton";
import { MessageActions } from "./MessageActions";
import { useLanguage, type TranslationKey } from "@/lib/i18n/LanguageProvider";
import { useL } from "@/lib/i18n/useL";

// Category → [label, chip background, chip/icon color] (prototype C()).
const CATEGORY: Record<
  PostCategory,
  [labelKey: TranslationKey, bg: string, fg: string, icon: IconName]
> = {
  hw: ["catHomework", "#F1EBFF", "#6D28D9", "hw"],
  bag: ["catHomework", "#FFF2D1", "#8A4B08", "bag"],
  evt: ["catEvent", "#E2F7EA", "#047857", "evt"],
  con: ["catConsent", "#FFE6EE", "#B0174F", "con"],
  pay: ["catPayment", "#FFF2D1", "#8A4B08", "pay"],
  ann: ["catAnnouncement", "#E6EFFF", "#1D4ED8", "ann"],
};

function progressBarColor(pct: number) {
  return pct >= 80 ? "#10A36B" : pct >= 50 ? "#2563EB" : "#F59E0B";
}

// Prototype priority styling: high → yellow, urgent → red (pris map).
const PRIORITY: Record<
  Exclude<TeacherPost["priority"], "normal">,
  [labelKey: TranslationKey, bg: string, fg: string]
> = {
  high: ["tPriorityHigh", "#FFF2D1", "#8A4B08"],
  urgent: ["tPriorityUrgent", "#FFE4DE", "#B42318"],
};

export function PostCard({
  post,
  isOwner = true,
}: {
  post: TeacherPost;
  /** Show Edit/Padam — only the sender sees them. */
  isOwner?: boolean;
}) {
  const L = useL();
  const { t, language } = useLanguage();
  const [labelKey, bg, fg, icon] = CATEGORY[post.category];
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

      {/* Left side: badges on ONE row (flex-nowrap on desktop so they never
          stack; the title gets a wider column via the right side's shrink
          and min-w below) and a single-line title where possible. */}
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
          <span
            className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold"
            style={{ background: bg, color: fg }}
          >
            {t(labelKey)}
          </span>
          {post.priority !== "normal" && (
            <span
              className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold"
              style={{
                background: PRIORITY[post.priority][1],
                color: PRIORITY[post.priority][2],
              }}
            >
              {t(PRIORITY[post.priority][0])}
            </span>
          )}
          {post.isNew && (
            <span className="tp-pop shrink-0 rounded-full bg-[#FFC83D] px-2.5 py-0.5 text-xs font-black text-[#3B2A00]">
              {t("tNewSent")}
            </span>
          )}
          {post.weekly && (
            <span className="shrink-0 rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-xs font-extrabold text-[#475066]">
              {t("tWeekly")}
            </span>
          )}
        </span>
        <span className="truncate text-base font-black text-[#1F2937]" title={post.title}>
          {post.title}
        </span>
        {post.targetLabel && (
          <span className="truncate text-xs font-black text-[#6D28D9]">
            {targetText(post.targetLabel, L)}
          </span>
        )}
        <span className="truncate text-[13px] font-bold text-[#5B6475]">
          {post.dueLabel}
        </span>
      </span>

      {/* Right column: 3 stacked rows, 8px gap (desktop ~260px).
          Phone: same rows full-width — "Bacaan" label on the reads row and
          the Ingatkan button fills the remaining width next to the icons. */}
      <span className="flex w-full flex-col gap-2 sm:w-[240px] sm:min-w-[200px] sm:shrink">
        <span className="flex items-center justify-between sm:justify-end">
          <span className="text-[13px] font-extrabold text-[#5B6475] sm:hidden">
            {language === "ms" ? "Bacaan" : "Reads"}
          </span>
          <span className="text-right text-sm font-black text-[#1D4ED8]">
            {post.read}/{post.total} {t("tRead")}
          </span>
        </span>

        <span className="block h-1.5 overflow-hidden rounded-full bg-[#EEF1F6]">
          <span
            className="tp-bar block h-full rounded-full"
            style={{
              width: `${pct}%`,
              background: progressBarColor(pct),
            }}
          />
        </span>

        <span className="flex items-center justify-end gap-2">
          {unread > 0 ? (
            <RemindButton
              messageId={post.id}
              unreadCount={unread}
              className="flex-1 sm:flex-none"
            />
          ) : (
            <span className="flex flex-1 items-center justify-end text-xs font-black text-[#047857] sm:flex-none">
              ✓ {t("tAllRead")}
            </span>
          )}
          {isOwner && <MessageActions messageId={post.id} />}
        </span>

        {cs && (
          <span className="mt-1 flex flex-wrap gap-1.5 text-xs font-black">
            <span className="rounded-full bg-[#E2F7EA] px-2.5 py-1 text-[#047857]">
              {cs.approved} {t("tApprove")}
            </span>
            <span className="rounded-full bg-[#FFE4DE] px-2.5 py-1 text-[#B42318]">
              {cs.denied} {t("tDeny")}
            </span>
            <span className="rounded-full bg-[#FFF2D1] px-2.5 py-1 text-[#8A4B08]">
              {cs.pending} {t("tPending")}
            </span>
          </span>
        )}
      </span>
      {cs && cs.rows.length > 0 && (
        <details className="w-full rounded-xl bg-[#F8F7FC] p-3 text-sm">
          <summary className="cursor-pointer font-black text-[#6D28D9]">
            {t("tConsentAnswers")}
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

/**
 * Post target key from the data layer: "kelas|1 Amanah" (class-teacher post)
 * or "subjek|Matematik|2 Bijak" (subject post) → localized label.
 */
export function targetText(key: string, L: (ms: string, en: string) => string): string {
  const [kind, a = "", b = ""] = key.split("|");
  return kind === "subjek" ? `${a} · ${b}` : `${L("Guru Kelas", "Class teacher")} · ${a}`;
}
