"use client";

import { useMemo, useState } from "react";
import { CLASSES, READ_THRESHOLD } from "@/lib/mock-admin";

export function ClassesPage() {
  const [q, setQ] = useState("");
  const [toast, setToast] = useState(false);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return CLASSES.filter(
      (c) => !needle || `${c.name} ${c.teacher}`.toLowerCase().includes(needle)
    );
  }, [q]);

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            12 kelas · 34 guru · 680 ibu bapa
          </div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">Kelas &amp; akaun</h1>
        </div>
        <button
          onClick={() => {
            setToast(true);
            setTimeout(() => setToast(false), 2600);
          }}
          className="flex h-12 items-center rounded-2xl bg-[#2563EB] px-5 text-[15px] font-black text-white shadow-[0_5px_0_#1A47B0] transition active:scale-[0.98]"
        >
          + Tambah akaun
        </button>
      </div>

      <label className="flex h-[50px] max-w-[420px] items-center gap-2.5 rounded-2xl bg-[#F3F5F9] px-4 text-[#5B6475]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Cari kelas atau guru"
          placeholder="Cari kelas atau guru"
          className="min-w-0 flex-1 border-none bg-transparent text-[15px] font-bold text-[#1F2937] outline-none placeholder:text-[#5B6475]"
        />
      </label>

      <div className="overflow-x-auto rounded-[20px] border-2 border-[#ECEEF3]">
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#FBFCFE] text-left text-xs font-black text-[#5B6475]">
              <th className="px-4 py-3.5">KELAS</th>
              <th className="px-4 py-3.5">GURU KELAS</th>
              <th className="px-4 py-3.5">MURID</th>
              <th className="px-4 py-3.5">IBU BAPA BERDAFTAR</th>
              <th className="px-4 py-3.5">KADAR BACAAN</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t-2 border-[#F3F5F9]">
                <td className="px-4 py-3 font-black">{c.name}</td>
                <td className="px-4 py-3 font-bold">{c.teacher}</td>
                <td className="px-4 py-3 font-bold">{c.students}</td>
                <td className="px-4 py-3">
                  <span className="font-extrabold">
                    {c.parentsRegistered}/{c.students}
                  </span>
                  {c.parentsRegistered < c.students && (
                    <span className="ml-1.5 rounded-full bg-[#FFF2D1] px-2 py-0.5 text-xs font-black text-[#8A4B08]">
                      {c.students - c.parentsRegistered} belum daftar
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[13px] font-black ${
                      c.readingRate < READ_THRESHOLD
                        ? "bg-[#FFF2D1] text-[#8A4B08]"
                        : "bg-[#E2F7EA] text-[#047857]"
                    }`}
                  >
                    {c.readingRate}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        <p className="text-sm font-bold text-[#5B6475]">Tiada kelas sepadan.</p>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-7 right-7 z-30 flex items-center gap-2.5 rounded-2xl bg-[#1F2937] px-[18px] py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(17,24,39,0.25)]"
        >
          Demo: borang tambah akaun guru / ibu bapa
        </div>
      )}
    </div>
  );
}
