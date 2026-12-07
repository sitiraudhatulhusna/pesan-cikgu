"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useNotices } from "../NoticesContext";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { Message, MessageCategory, MessagePriority } from "@/lib/types";
import { useL } from "@/lib/i18n/useL";

// `label` is the stable id (BM); `en` is shown when English is selected.
const KINDS: { key: MessageCategory; priority: MessagePriority; label: string; en: string; active: string }[] = [
  { key: "Announcement", priority: "normal", label: "Cuti", en: "Holiday", active: "bg-[#E6EFFF] text-[#6D28D9] border-[#6D28D9]" },
  { key: "Event", priority: "normal", label: "Acara", en: "Event", active: "bg-[#E2F7EA] text-[#047857] border-[#047857]" },
  { key: "Announcement", priority: "urgent", label: "Kecemasan", en: "Emergency", active: "bg-[#FFE4DE] text-[#B42318] border-[#B42318]" },
];

const BADGES: Record<MessageCategory, { label: string; en: string; cls: string }> = {
  Announcement: { label: "Cuti", en: "Holiday", cls: "bg-[#E6EFFF] text-[#6D28D9]" },
  Homework: { label: "Kerja rumah", en: "Homework", cls: "bg-[#FFF7DB] text-[#8A4B08]" },
  Event: { label: "Acara", en: "Event", cls: "bg-[#E2F7EA] text-[#047857]" },
  Payment: { label: "Bayaran", en: "Payment", cls: "bg-[#FFE6EE] text-[#7A0F38]" },
  Consent: { label: "Kebenaran", en: "Consent", cls: "bg-[#F1EBFF] text-[#6D28D9]" },
};

let dateLocale = "ms-MY";
function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" });
}

function dateRange(deadline: string | null, end: string | null): string {
  if (!deadline) return "—";
  if (end && end !== deadline) return `${fmtDate(deadline)} – ${fmtDate(end)}`;
  return fmtDate(deadline);
}

/** A school-wide notice the admin has sent (for the "Notis dihantar" list). */
export interface SentNotice {
  id: string;
  category: string;
  priority: string;
  title: string;
  deadline: string | null;
  end_date: string | null;
  created_at: string;
}

export function NoticePage({
  parentCount,
  teacherCount,
  senderId,
  initialNotices,
}: {
  parentCount: number;
  teacherCount: number;
  /** Server-resolved admin id — never taken from the browser. */
  senderId: string;
  initialNotices: SentNotice[];
}) {
  const [selected, setSelected] = useState(KINDS[0]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sent, setSent] = useState(false);
  const [lastTitle, setLastTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [sentList, setSentList] = useState<SentNotice[]>(initialNotices);
  const { addNotice } = useNotices();
  const { t } = useLanguage();
  const L = useL();
  dateLocale = L("ms-MY", "en-GB");

  const isEmergency = selected.priority === "urgent";
  const audienceLine = `${t("adminAudience")} ${parentCount} ${t("adminParents")} ${teacherCount} ${t("adminTeachers")}`;

  async function send() {
    if (!startDate) {
      setDateError(t("adminErrStart"));
      return;
    }
    if (endDate && endDate < startDate) {
      setDateError(t("adminErrEnd"));
      return;
    }
    setDateError(null);
    setBusy(true);
    setError(null);
    const finalTitle = title.trim() || L("Notis sekolah", "School notice");
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .insert({
        // sender_id is the logged-in admin (resolved server-side in page.tsx
        // via requireAdmin()); never taken from a browser field.
        sender_id: senderId,
        category: selected.key,
        priority: selected.priority,
        title: finalTitle,
        body,
        audience: "sekolah",
        // class_id stays NULL for a school-wide notice.
        deadline: startDate,
        end_date: endDate || null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[admin/notis] insert failed:", error);
      setError(t("adminErrSend"));
      setBusy(false);
      return;
    }

    const msg: Message = {
      id: data.id,
      category: selected.key,
      priority: selected.priority,
      title: finalTitle,
      body,
      audience: "sekolah",
      sender: "Admin",
      createdAt: new Date().toISOString(),
    };
    addNotice(msg);
    setSentList((prev) => [
      {
        id: data.id,
        category: selected.key,
        priority: selected.priority,
        title: finalTitle,
        deadline: startDate,
        end_date: endDate || null,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
    setLastTitle(finalTitle);
    setSent(true);
    setBusy(false);
  }

  function reset() {
    setSent(false);
    setTitle("");
    setBody("");
    setStartDate("");
    setEndDate("");
    setSelected(KINDS[0]);
    setDateError(null);
    setError(null);
  }

  const form = (
    <div className="flex flex-col gap-4 rounded-3xl border-2 border-[#ECEEF3] p-[22px]">
      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-black">{t("adminNoticeType")}</span>
        <div className="flex flex-wrap gap-2.5">
          {KINDS.map((k) => (
            <button
              key={k.label}
              onClick={() => setSelected(k)}
              aria-pressed={selected.label === k.label}
              className={`h-11 rounded-2xl border-2 px-[18px] text-[15px] font-black transition active:scale-[0.98] ${
                selected.label === k.label ? k.active : "border-[#ECEEF3] bg-white text-[#374151]"
              }`}
            >
              {L(k.label, k.en)}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        {t("adminFieldTitle")}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        {t("adminFieldMessage")}
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          className="resize-y rounded-2xl border-2 border-[#E2E5EC] p-3 px-3.5 text-[15px] font-semibold leading-[1.5] text-[#1F2937] outline-none"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          {t("adminFieldStart")} <span className="text-[13px] font-bold text-[#B42318]">*</span>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          {t("adminFieldEnd")}
          <span className="text-[13px] font-bold text-[#5B6475]">
            {t("adminFieldEndHint")}
          </span>
          <input
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>
      </div>
      {dateError && <p className="m-0 text-sm font-bold text-[#B42318]">{dateError}</p>}

      {isEmergency && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-[#FFE4DE] p-3 px-3.5 text-sm font-extrabold text-[#B42318]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
            <path d="M12 3l10 18H2z" />
            <path d="M12 10v5M12 18v.5" />
          </svg>
          {t("adminEmergencyNote")}
        </div>
      )}

      {error && <p className="m-0 text-sm font-bold text-[#B42318]">{error}</p>}

      <button
        onClick={send}
        disabled={busy}
        className={`h-[54px] rounded-2xl text-base font-black text-white transition active:scale-[0.98] disabled:opacity-50 ${
          isEmergency
            ? "bg-[#D92D20] shadow-[0_5px_0_#A11B12]"
            : "bg-[#6D28D9] shadow-[0_5px_0_#4C1D95]"
        }`}
      >
        {busy ? t("adminSending") : t("adminSend")}
      </button>
    </div>
  );

  const sentPanel = (
    <div className="flex flex-col gap-2 rounded-3xl border-2 border-[#ECEEF3] p-[18px]">
      <h2 className="m-0 text-[17px] font-black">{t("adminSentList")}</h2>
      {sentList.length === 0 ? (
        <p className="m-0 text-sm font-bold text-[#5B6475]">
          {t("adminSentEmpty")}
        </p>
      ) : (
        sentList.map((n) => (
          <div key={n.id} className="flex items-start gap-2.5 border-b-2 border-[#F3F5F9] py-2">
            <span
              className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-black ${
                n.priority === "urgent"
                  ? "bg-[#B42318] text-white"
                  : (BADGES[n.category as MessageCategory]?.cls ?? "bg-[#F3F5F9] text-[#5B6475]")
              }`}
            >
              {n.priority === "urgent"
                ? L("Kecemasan", "Emergency")
                : BADGES[n.category as MessageCategory]
                  ? L(
                      BADGES[n.category as MessageCategory].label,
                      BADGES[n.category as MessageCategory].en,
                    )
                  : n.category}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-extrabold">{n.title}</span>
              <span className="text-xs font-bold text-[#5B6475]">
                {dateRange(n.deadline, n.end_date)} · {t("adminSentOn")} {fmtDate(n.created_at)}
              </span>
            </span>
          </div>
        ))
      )}
    </div>
  );

  if (sent) {
    return (
      <div className="flex flex-col gap-[18px]">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">{audienceLine}</div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">{L("Notis seluruh sekolah", "School-wide notice")}</h1>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-3xl bg-[#E2F7EA] p-7">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#10A36B]">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <h2 className="m-0 text-[22px] font-black text-[#065F46]">
            {L("Notis dihantar", "Notice sent")}
          </h2>
          <p className="m-0 text-[15px] font-bold text-[#2F6B55]">
            &quot;{lastTitle}&quot;{" "}
            {L(
              "kini dipaparkan dalam senarai pesanan setiap ibu bapa dan di Notis terkini.",
              "now appears in every parent's messages and under Latest notices.",
            )}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/admin"
              className="flex h-[46px] items-center rounded-2xl bg-[#10A36B] px-[18px] text-[15px] font-black text-white"
            >
              {L("Lihat papan pemuka", "View dashboard")}
            </a>
            <button
              onClick={reset}
              className="h-[46px] rounded-2xl border-2 border-[#A7E3C3] bg-white px-[18px] text-[15px] font-black text-[#065F46]"
            >
              {L("Tulis notis lain", "Write another notice")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <div>
        <div className="text-sm font-extrabold text-[#5B6475]">{audienceLine}</div>
        <h1 className="mt-0.5 font-heading text-3xl font-black">{L("Notis seluruh sekolah", "School-wide notice")}</h1>
      </div>

      {/* Form left, sent list right on desktop; stacked on phones. */}
      <div className="flex flex-col gap-[18px] lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-[18px] lg:max-w-[720px]">{form}</div>
        <div className="w-full lg:w-[340px] lg:shrink-0">{sentPanel}</div>
      </div>
    </div>
  );
}
