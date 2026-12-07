"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useNotices } from "../NoticesContext";
import type { Message, MessageCategory, MessagePriority } from "@/lib/types";

const KINDS: { key: MessageCategory; priority: MessagePriority; label: string; active: string }[] = [
  { key: "Announcement", priority: "normal", label: "Cuti", active: "bg-[#E6EFFF] text-[#1D4ED8] border-[#1D4ED8]" },
  { key: "Event", priority: "normal", label: "Acara", active: "bg-[#E2F7EA] text-[#047857] border-[#047857]" },
  { key: "Announcement", priority: "urgent", label: "Kecemasan", active: "bg-[#FFE4DE] text-[#B42318] border-[#B42318]" },
];

export function NoticePage({
  parentCount,
  teacherCount,
}: {
  parentCount: number;
  teacherCount: number;
}) {
  const [selected, setSelected] = useState(KINDS[0]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [lastTitle, setLastTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const { addNotice } = useNotices();

  const isEmergency = selected.priority === "urgent";
  const audienceLine = `Dihantar kepada ${parentCount} ibu bapa dan ${teacherCount} cikgu`;

  async function send() {
    // Tarikh is required: the parent calendar needs a day to place the notice.
    if (!startDate) {
      setDateError("Sila pilih tarikh notis.");
      return;
    }
    if (endDate && endDate < startDate) {
      setDateError("Tarikh tamat mesti sama atau selepas tarikh mula.");
      return;
    }
    setDateError(null);
    setBusy(true);
    const finalTitle = title.trim() || "Notis sekolah";
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .insert({
        category: selected.key,
        priority: selected.priority,
        title: finalTitle,
        body,
        audience: "sekolah",
        deadline: startDate,
        end_date: endDate || null,
      })
      .select("id")
      .single();

    if (error) {
      setError(error.message);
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
      sender: "Admin · SK Taman Ceria",
      createdAt: new Date().toISOString(),
    };
    addNotice(msg);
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
    setDateError(null);
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-[18px]">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            {audienceLine}
          </div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">Notis seluruh sekolah</h1>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-3xl bg-[#E2F7EA] p-7">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#10A36B]">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <h2 className="m-0 text-[22px] font-black text-[#065F46]">
            {`Notis dihantar kepada ${parentCount} ibu bapa`}
          </h2>
          <p className="m-0 text-[15px] font-bold text-[#2F6B55]">
            &quot;{lastTitle}&quot; kini dipaparkan dalam feed setiap ibu bapa dan di Notis
            terkini.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/admin"
              className="flex h-[46px] items-center rounded-2xl bg-[#10A36B] px-[18px] text-[15px] font-black text-white"
            >
              Lihat papan pemuka
            </a>
            <button
              onClick={reset}
              className="h-[46px] rounded-2xl border-2 border-[#A7E3C3] bg-white px-[18px] text-[15px] font-black text-[#065F46]"
            >
              Tulis notis lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-[18px]">
      <div>
        <div className="text-sm font-extrabold text-[#5B6475]">
          {audienceLine}
        </div>
        <h1 className="mt-0.5 font-heading text-3xl font-black">Notis seluruh sekolah</h1>
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border-2 border-[#ECEEF3] p-[22px]">
        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-black">Jenis notis</span>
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
                {k.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          Tajuk
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          Mesej
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            className="resize-y rounded-2xl border-2 border-[#E2E5EC] p-3 px-3.5 text-[15px] font-semibold leading-[1.5] text-[#1F2937] outline-none"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[15px] font-black">
            Tarikh <span className="text-[13px] font-bold text-[#B42318]">(wajib)</span>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[15px] font-black">
            Tarikh tamat
            <span className="text-[13px] font-bold text-[#5B6475]">
              (pilihan — untuk acara berbilang hari seperti cuti)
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
            Notis kecemasan dipin di atas senarai pesanan setiap ibu bapa dengan label merah.
          </div>
        )}

        {error && <p className="m-0 text-sm font-bold text-[#B42318]">{error}</p>}

        <button
          onClick={send}
          disabled={busy}
          className={`h-[54px] rounded-2xl text-base font-black text-white transition active:scale-[0.98] disabled:opacity-50 ${
            isEmergency
              ? "bg-[#D92D20] shadow-[0_5px_0_#A11B12]"
              : "bg-[#2563EB] shadow-[0_5px_0_#1A47B0]"
          }`}
        >
          {busy ? "Menghantar…" : "Hantar kepada seluruh sekolah"}
        </button>
      </div>
    </div>
  );
}
