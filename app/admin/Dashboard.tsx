"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { READ_THRESHOLD, WEEK_LABEL } from "@/lib/mock-admin";
import type { Message, MessageCategory } from "@/lib/types";
import { useNotices } from "./NoticesContext";

type Level = "all" | "t1" | "t2";

const LEVELS: { key: Level; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "t1", label: "Tahun 1–3" },
  { key: "t2", label: "Tahun 4–6" },
];

type Stats = {
  classes: { id: string; name: string; level: number; teacher: unknown }[] | null;
  profiles: { id: string; role: string; class_id: string | null }[] | null;
  messageCount: number | null;
  formsCount: number | null;
  signaturesCount: number | null;
  reads: { reader_id: string }[] | null;
};

const KIND_LABELS: Record<MessageCategory, { label: string; cls: string }> = {
  Announcement: { label: "Pengumuman", cls: "bg-[#E6EFFF] text-[#1D4ED8]" },
  Homework: { label: "Kerja rumah", cls: "bg-[#FFF7DB] text-[#8A4B08]" },
  Event: { label: "Acara", cls: "bg-[#E2F7EA] text-[#047857]" },
  Payment: { label: "Bayaran", cls: "bg-[#FFE6EE] text-[#7A0F38]" },
  Consent: { label: "Kebenaran", cls: "bg-[#F1EBFF] text-[#6D28D9]" },
};

const KPI_STYLES = [
  "bg-[#2563EB] text-white [&>span]:text-[#DCE7FF]",
  "bg-[#FFF7DB] text-[#3B2A00] [&>span]:text-[#6B4E00]",
  "bg-[#FFE6EE] text-[#7A0F38] [&>span]:text-[#9B1C4B]",
  "bg-[#E2F7EA] text-[#065F46] [&>span]:text-[#2F6B55]",
];

export function Dashboard({
  profileName,
  stats,
}: {
  profileName: string;
  stats: Stats;
}) {
  const [level, setLevel] = useState<Level>("all");
  const [pinged, setPinged] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const { notices } = useNotices();

  const classes = useMemo(() => {
    const rows = (stats.classes ?? []).map((c) => {
      const parents = (stats.profiles ?? []).filter(
        (p) => p.role === "parent" && p.class_id === c.id
      );
      const readPct = parents.length
        ? Math.round(
            (parents.filter((p) =>
              (stats.reads ?? []).some((r) => r.reader_id === p.id)
            ).length /
              parents.length) *
              100
          )
        : 0;
      return {
        id: c.id,
        name: c.name,
        level: c.level,
        teacher:
          (Array.isArray(c.teacher)
            ? ((c.teacher[0] as { full_name?: string } | undefined)?.full_name ?? null)
            : ((c.teacher as { full_name?: string } | null)?.full_name ?? null)) ?? "—",
        students: parents.length,
        readingRate: readPct,
      };
    });
    return rows;
  }, [stats]);

  const avg = classes.length
    ? Math.round(classes.reduce((a, c) => a + c.readingRate, 0) / classes.length)
    : 0;
  const parents = (stats.profiles ?? []).filter((p) => p.role === "parent");
  const parentsTotal = classes.reduce((a, c) => a + c.students, 0);

  const kpis = [
    { label: "Purata kadar bacaan", value: `${avg}%`, note: "Purata semua kelas" },
    {
      label: "Ibu bapa aktif",
      value: `${parents.length}/${parentsTotal}`,
      note: "Ibu bapa berdaftar / murid",
    },
    {
      label: "Borang ditandatangani",
      value:
        stats.formsCount && stats.signaturesCount !== null && stats.formsCount > 0
          ? `${Math.min(100, Math.round((stats.signaturesCount / stats.formsCount) * 100))}%`
          : "—",
      note: "Lawatan & aktiviti bulan ini",
    },
    {
      label: "Pesanan minggu ini",
      value: String(stats.messageCount ?? 0),
      note: "Notis 7 hari lepas",
    },
  ];

  const low = classes.filter((c) => c.readingRate < READ_THRESHOLD);
  const inLevel = (lv: number) =>
    level === "all" || (level === "t1" ? lv <= 3 : lv >= 4);
  const bars = classes.filter((c) => inLevel(c.level));

  function say(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function ping(c: { id: string; name: string; teacher: string }) {
    if (pinged[c.id]) return;
    setPinged((p) => ({ ...p, [c.id]: true }));
    say(`Ingatan dihantar kepada ${c.teacher}`);
    const supabase = createClient();
    const msg: Message = {
      id: crypto.randomUUID(),
      category: "Announcement",
      priority: "urgent",
      title: `Ingatan: ${c.name}`,
      body: `Kadar bacaan ${c.name} di bawah ${READ_THRESHOLD}%. Sila semak.`,
      audience: "kelas",
      className: c.name,
      sender: profileName || "Admin",
      createdAt: new Date().toISOString(),
    };
    await supabase
      .from("messages")
      .insert({
        category: msg.category,
        priority: msg.priority,
        title: msg.title,
        body: msg.body,
        audience: "kelas",
        class_id: c.id,
        sender_id: (await supabase.auth.getUser()).data.user?.id,
      });
  }

  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">{WEEK_LABEL}</div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">Papan pemuka sekolah</h1>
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
            <span className="font-heading text-4xl font-extrabold leading-[1.1]">{k.value}</span>
            <span className="text-[13px] font-extrabold">{k.note}</span>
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
          <div className="flex flex-col gap-2.5">
            {bars.map((c) => {
              const lowRead = c.readingRate < READ_THRESHOLD;
              return (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="w-[82px] flex-none text-sm font-extrabold">{c.name}</span>
                  <span className="block h-[22px] flex-1 overflow-hidden rounded-lg bg-[#F3F5F9]">
                    <span
                      className="block h-full rounded-lg bg-[#2563EB] transition-[width] duration-500 data-[low=true]:bg-[#F59E0B]"
                      data-low={lowRead}
                      style={{ width: `${c.readingRate}%` }}
                    />
                  </span>
                  <span
                    className={`w-11 flex-none text-right text-sm font-black ${
                      lowRead ? "text-[#8A4B08]" : "text-[#1F2937]"
                    }`}
                  >
                    {c.readingRate}%
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-extrabold text-[#5B6475]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#2563EB]" />75% dan ke atas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F59E0B]" />Bawah 75%: perlu perhatian
            </span>
          </div>
        </section>

        <section className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-3xl bg-[#FFF7DB] p-[18px]">
            <h2 className="m-0 text-[17px] font-black text-[#3B2A00]">Perlu perhatian</h2>
            {low.length === 0 && (
              <p className="text-sm font-bold text-[#6B4E00]">
                Semua kelas melepasi 75% bulan ini. Kerja bagus!
              </p>
            )}
            {low.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl bg-white p-2.5 px-3"
              >
                <span className="flex flex-col">
                  <span className="text-[15px] font-black">
                    {c.name} · {c.readingRate}%
                  </span>
                  <span className="text-xs font-bold text-[#5B6475]">{c.teacher}</span>
                </span>
                <button
                  onClick={() => ping(c)}
                  className={`h-9 rounded-[10px] px-3 text-[13px] font-black transition active:scale-[0.98] ${
                    pinged[c.id]
                      ? "border-2 border-[#A7E3C3] bg-[#E2F7EA] text-[#047857]"
                      : "border-2 border-[#1F2937] bg-[#1F2937] text-white"
                  }`}
                >
                  {pinged[c.id] ? "Dihantar" : "Ingatkan guru"}
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 rounded-3xl border-2 border-[#ECEEF3] p-[18px]">
            <h2 className="m-0 text-[17px] font-black">Notis terkini</h2>
            {notices.map((n) => (
              <div
                key={n.id}
                className="flex items-start gap-2.5 border-b-2 border-[#F3F5F9] py-2"
              >
                <span
                  className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-black ${KIND_LABELS[n.category].cls}`}
                >
                  {KIND_LABELS[n.category].label}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-extrabold">{n.title}</span>
                  <span className="text-xs font-bold text-[#5B6475]">{n.meta}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-7 right-7 z-30 flex items-center gap-2.5 rounded-2xl bg-[#1F2937] px-[18px] py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(17,24,39,0.25)]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5EE0A6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          {toast}
        </div>
      )}
    </div>
  );
}
