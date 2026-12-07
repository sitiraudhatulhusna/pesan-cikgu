"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MessageCategory } from "@/lib/types";
import type { AdminStats, AdminClassRow } from "./gate";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const READ_THRESHOLD = 75;

const KIND_LABELS: Record<MessageCategory, { label: string; cls: string }> = {
  Announcement: { label: "Pengumuman", cls: "bg-[#E6EFFF] text-[#6D28D9]" },
  Homework: { label: "Kerja rumah", cls: "bg-[#FFF7DB] text-[#8A4B08]" },
  Event: { label: "Acara", cls: "bg-[#E2F7EA] text-[#047857]" },
  Payment: { label: "Bayaran", cls: "bg-[#FFE6EE] text-[#7A0F38]" },
  Consent: { label: "Kebenaran", cls: "bg-[#F1EBFF] text-[#6D28D9]" },
};

type Level = "all" | "t1" | "t2";



const KPI_STYLES = [
  "bg-[#6D28D9] text-white [&>span]:text-[#E9D5FF]",
  "bg-[#FFF7DB] text-[#3B2A00] [&>span]:text-[#6B4E00]",
  "bg-[#FFE6EE] text-[#7A0F38] [&>span]:text-[#9B1C4B]",
  "bg-[#E2F7EA] text-[#065F46] [&>span]:text-[#2F6B55]",
];

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ms-MY", {
    day: "numeric",
    month: "short",
  });
}

export function Dashboard({ stats }: { stats: AdminStats }) {
  const [level, setLevel] = useState<Level>("all");
  const [reminded, setReminded] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const { t } = useLanguage();

  const classes = stats.classes;
  const LEVELS: { key: Level; label: string }[] = [
    { key: 'all', label: t('adminAll') },
    { key: 't1', label: t('adminYears13') },
    { key: 't2', label: t('adminYears46') },
  ];

  // Purata kadar bacaan across classes with measurable data.
  const measured = classes.filter((c) => c.readingRate !== null);
  const avg = measured.length
    ? Math.round(measured.reduce((a, c) => a + (c.readingRate ?? 0), 0) / measured.length)
    : null;

  // KPI cards: big number only; a smaller unit/label line; note at the bottom.
  const kpis: {
    label: string;
    big: string | null; // null → render `text` in the smaller font instead
    text?: string;
    unit?: string;
    note: string;
    sub?: string;
  }[] = [
    {
      label: t("adminReadRate"),
      big: avg === null ? null : `${avg}`,
      text: avg === null ? "Tiada data" : undefined,
      unit: avg === null ? undefined : "%",
      note: avg === null ? t("adminNoMessages") : t("adminAvgAll"),
    },
    {
      label: t("adminParentsRegistered"),
      big: String(stats.parentsJoined),
      unit: t("adminParentsUnit"),
      note: `${stats.studentCount} murid · melalui kod kelas`,
      sub:
        stats.parentCount > stats.parentsJoined
          ? `${stats.parentCount - stats.parentsJoined} ${t("adminNotJoined")}`
          : undefined,
    },
    {
      label: t("adminForms"),
      big: stats.formsSignedPct === null ? null : `${stats.formsSignedPct}`,
      text: stats.formsSignedPct === null ? "0" : undefined,
      unit: stats.formsSignedPct === null ? undefined : "%",
      note: stats.formsSignedPct === null ? t("adminNoForms") : t("adminThisMonth"),
    },
    {
      label: t("adminWeekMessages"),
      big: String(stats.messagesThisWeek),
      unit: "pesanan",
      note: t("adminWeekNote"),
    },
  ];

  const inLevel = (lv: number) =>
    level === "all" || (level === "t1" ? lv <= 3 : lv >= 4);
  const bars = classes.filter((c) => inLevel(c.level));

  // Perlu perhatian: classes WITH messages under 75%.
  const low = classes.filter(
    (c) => c.readingRate !== null && c.readingRate < READ_THRESHOLD
  );

  function say(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function remind(c: AdminClassRow) {
    if (reminded[c.id]) return;
    setReminded((p) => ({ ...p, [c.id]: true }));
    say(`Ingatan dihantar kepada ${c.teacher}`);
    const supabase = createClient();
    const { error } = await supabase
      .from("class_reminders")
      .upsert({ class_id: c.id, reminded_at: new Date().toISOString() });
    if (error) {
      setReminded((p) => {
        const next = { ...p };
        delete next[c.id];
        return next;
      });
      say(`Gagal: ${error.message}`);
    }
  }

  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">{stats.weekLabel}</div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">{t("adminSchoolDashboard")}</h1>
        </div>
        <a
          href="/admin/notis"
          className="flex h-12 items-center rounded-2xl bg-[#FFC83D] px-5 text-[15px] font-black text-[#3B2A00] shadow-[0_5px_0_#D9A21A] transition active:scale-[0.98]"
        >
          + Notis seluruh sekolah
        </a>
      </div>

      <div className="flex flex-wrap gap-3.5">
        {kpis.map((k, i) => (
          <div
            key={k.label}
            className={`flex min-w-[200px] flex-1 flex-col gap-1.5 rounded-[22px] p-[18px] ${KPI_STYLES[i]}`}
          >
            <span className="text-sm font-extrabold">{k.label}</span>
            {k.big !== null ? (
              <span className="flex items-baseline gap-1.5">
                <span className="font-heading text-4xl font-extrabold leading-[1.1]">
                  {k.big}
                </span>
                {k.unit && (
                  <span className="text-[13px] font-extrabold leading-tight">{k.unit}</span>
                )}
              </span>
            ) : (
              <span className="flex items-baseline gap-1.5">
                <span className="font-heading text-4xl font-extrabold leading-[1.1]">
                  {k.text}
                </span>
              </span>
            )}
            <span className="text-[13px] font-extrabold">{k.note}</span>
            {k.sub && <span className="text-xs font-bold opacity-80">{k.sub}</span>}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <section className="flex min-w-0 flex-[2_1_420px] flex-col gap-3.5 rounded-3xl border-2 border-[#ECEEF3] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="m-0 text-lg font-black">Kadar bacaan ikut kelas</h2>
            <div className="flex gap-1.5 rounded-2xl bg-[#F3F5F9] p-1">
              {LEVELS.map((l) => (
                <button
                  key={l.key}
                  onClick={() => setLevel(l.key)}
                  aria-pressed={level === l.key}
                  className={`h-[34px] rounded-[10px] px-3 text-[13px] font-black ${
                    level === l.key
                      ? "bg-white text-[#1F2937] shadow-[0_2px_6px_rgba(17,24,39,0.08)]"
                      : "bg-transparent text-[#5B6475]"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          {classes.length === 0 ? (
            <p className="m-0 text-sm font-bold text-[#5B6475]">Belum ada kelas.</p>
          ) : bars.length === 0 ? (
            <p className="m-0 text-sm font-bold text-[#5B6475]">
              Tiada kelas dalam julat tahun ini.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {bars.map((c) => {
                const lowRead = c.readingRate !== null && c.readingRate < READ_THRESHOLD;
                return (
                  <div key={c.id} className="flex items-center gap-3">
                    <span className="w-[82px] flex-none text-sm font-extrabold">{c.name}</span>
                    <span className="block h-[22px] flex-1 overflow-hidden rounded-lg bg-[#F3F5F9]">
                      {c.readingRate !== null ? (
                        <span
                          className="block h-full rounded-lg bg-[#6D28D9] transition-[width] duration-500 data-[low=true]:bg-[#F59E0B]"
                          data-low={lowRead}
                          style={{ width: `${c.readingRate}%` }}
                        />
                      ) : (
                        <span className="block h-full rounded-lg bg-[#F3F5F9]" />
                      )}
                    </span>
                    <span
                      className={`w-11 flex-none text-right text-sm font-black ${
                        lowRead ? "text-[#8A4B08]" : "text-[#1F2937]"
                      }`}
                    >
                      {c.readingRate === null ? "—" : `${c.readingRate}%`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap gap-4 text-xs font-extrabold text-[#5B6475]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#6D28D9]" />75% dan ke atas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F59E0B]" />Bawah 75%: perlu perhatian
            </span>
          </div>
        </section>

        <section className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-3xl bg-[#FFF7DB] p-[18px]">
            <h2 className="m-0 text-[17px] font-black text-[#3B2A00]">{t("adminNeedsAttention")}</h2>
            {low.length === 0 ? (
              <p className="m-0 text-sm font-bold text-[#6B4E00]">
                Tiada kelas di bawah 75%. Kerja bagus!
              </p>
            ) : (
              low.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col gap-2 rounded-2xl bg-white p-2.5 px-3"
                >
                  <span className="flex flex-col">
                    <span className="whitespace-nowrap text-[15px] font-black">
                      {c.name.toUpperCase()} · {c.readingRate}%
                    </span>
                    <span className="text-xs font-bold text-[#5B6475]">{c.teacher}</span>
                  </span>
                  <button
                    onClick={() => remind(c)}
                    className="h-10 w-full rounded-[10px] px-3 text-[13px] font-black transition active:scale-[0.98]"
                    style={
                      reminded[c.id]
                        ? { background: "#E2F7EA", color: "#047857", border: "2px solid #A7E3C3" }
                        : { background: "#1F2937", color: "#fff", border: "2px solid #1F2937" }
                    }
                  >
                    {reminded[c.id] ? t("adminReminded") : t("adminRemind")}
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex flex-col gap-2.5 rounded-3xl border-2 border-[#ECEEF3] p-[18px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-[17px] font-black">{t("adminLatestNotices")}</h2>
              <a
                href="/admin/notis"
                className="text-xs font-black text-[#6D28D9] underline hover:no-underline"
              >
                {t("adminSeeAll")}
              </a>
            </div>
            {stats.notices.length === 0 ? (
              <p className="m-0 text-sm font-bold text-[#5B6475]">Belum ada notis sekolah.</p>
            ) : (
              stats.notices.map((n) => {
                // Urgent school notices are "Kecemasan" regardless of category.
                const isEmergency = n.priority === "urgent";
                const label = isEmergency
                  ? "Kecemasan"
                  : n.category === "Announcement"
                    ? "Cuti"
                    : n.category === "Event"
                      ? "Acara"
                      : (KIND_LABELS[n.category as MessageCategory]?.label ?? n.category);
                const badgeCls = isEmergency
                  ? "bg-[#B42318] text-white"
                  : n.category === "Announcement"
                    ? "bg-[#E6EFFF] text-[#1D4ED8]"
                    : n.category === "Event"
                      ? "bg-[#E2F7EA] text-[#047857]"
                      : (KIND_LABELS[n.category as MessageCategory]?.cls ?? "bg-[#F3F5F9] text-[#5B6475]");
                return (
                  <div
                    key={n.id}
                    className="flex items-start gap-2.5 border-b-2 border-[#F3F5F9] py-2"
                  >
                    <span
                      className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-black ${badgeCls}`}
                    >
                      {label}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-extrabold" title={n.title}>
                        {n.title}
                      </span>
                      <span className="text-xs font-bold text-[#5B6475]">
                        {fmtDate(n.created_at)} ·{" "}
                        {n.readPct === null ? "—" : `${n.readPct}% dibaca`}
                      </span>
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-7 right-7 z-30 flex items-center gap-2.5 rounded-2xl bg-[#1F2937] px-[18px] py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(17,24,39,0.25)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
