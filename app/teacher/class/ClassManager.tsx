"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MyClass } from "@/lib/teacher/data";

export function ClassManager({ initialClasses }: { initialClasses: MyClass[] }) {
  const supabase = createClient();
  const [classes, setClasses] = useState<MyClass[]>(initialClasses);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [level, setLevel] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<MyClass | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [justCreatedIds, setJustCreatedIds] = useState<Set<string>>(new Set());

  async function createClass(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Sila log masuk.");
      setBusy(false);
      return;
    }

    const { data, error } = await supabase
      .from("classes")
      .insert({
        name: name.trim(),
        level: Number(level),
        teacher_id: user.id,
      })
      .select("id, name, level, join_code")
      .single();

    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }

    const cls: MyClass = { ...data, studentCount: 0 };
    setClasses((prev) => [...prev, cls]);
    setCreated(cls);
    setJustCreatedIds((prev) => new Set(prev).add(cls.id));
    setOpen(false);
    setName("");
    setLevel("1");
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  }

  function whatsappShare(cls: MyClass) {
    const link = `${window.location.origin}/parent/children?kod=${cls.join_code}`;
    const msg = `Assalamualaikum. Sila daftar anak anda ke ${cls.name} di Pesan Cikgu. Kod kelas: ${cls.join_code}. Pautan: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 tp-heading text-2xl font-extrabold">Kelas &amp; kod penyertaan</h2>
        <button
          onClick={() => setOpen(true)}
          className="flex h-11 items-center rounded-2xl bg-[#6D28D9] px-5 text-[15px] font-black text-white shadow-[0_5px_0_#4C1D95] transition active:scale-[0.98]"
        >
          + Cipta kelas
        </button>
      </div>

      {classes.length === 0 ? (
        <p className="m-0 rounded-2xl border-2 border-[#ECEEF3] bg-white p-5 text-sm font-bold text-[#5B6475]">
          Anda belum cipta kelas mana-mana. Tekan &quot;+ Cipta kelas&quot; untuk mula.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <div
              key={c.id}
              className="flex flex-col gap-3 rounded-[22px] border-2 border-[#ECEEF3] bg-white p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="tp-heading text-xl font-extrabold text-[#3B1A78]">{c.name}</span>
                <span className="rounded-full bg-[#F1EBFF] px-3 py-1 text-xs font-black text-[#6D28D9]">
                  {c.studentCount} murid
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-[#F8F5FF] p-3">
                <span className="flex flex-col">
                  <span className="text-[11px] font-black tracking-wide text-[#5B3A99]">
                    KOD KELAS
                  </span>
                  <span className="tp-heading text-3xl font-extrabold leading-none tracking-widest text-[#3B1A78]">
                    {c.join_code}
                  </span>
                </span>
                <span className="flex-1" />
                <button
                  onClick={() => copyCode(c.join_code)}
                  className="h-9 rounded-xl bg-white px-3 text-xs font-black text-[#6D28D9] shadow-[0_3px_0_#D9CFF5]"
                >
                  {copied === c.join_code ? "✓ Disalin" : "Salin kod"}
                </button>
                <button
                  onClick={() => whatsappShare(c)}
                  className="h-9 rounded-xl bg-[#10A36B] px-3 text-xs font-black text-white shadow-[0_3px_0_#0B7A4E]"
                >
                  WhatsApp
                </button>
              </div>

              {justCreatedIds.has(c.id) && (
                <p className="m-0 text-xs font-extrabold text-[#047857]">
                  ✓ Kelas baharu dicipta — kongsi kod di atas bersama ibu bapa.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {created && (
        <div className="rounded-[22px] bg-[#E2F7EA] p-5">
          <p className="m-0 text-sm font-extrabold text-[#065F46]">
            Kelas {created.name} dicipta! Kod: <strong className="tracking-widest">{created.join_code}</strong>
          </p>
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1F2937]/50 p-4"
          onClick={() => setOpen(false)}
        >
          <form
            onSubmit={createClass}
            className="flex w-full max-w-[420px] flex-col gap-4 rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="m-0 text-xl font-black text-[#1F2937]">Cipta kelas</h2>

            <label className="flex flex-col gap-1.5 text-sm font-black">
              Nama kelas
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth. 3 Amanah"
                className="h-12 rounded-xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-black">
              Tahap (Tahun)
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="h-12 rounded-xl border-2 border-[#E2E5EC] bg-white px-3.5 text-base font-bold outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((l) => (
                  <option key={l} value={l}>
                    Tahun {l}
                  </option>
                ))}
              </select>
            </label>

            {error && (
              <p className="m-0 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">{error}</p>
            )}

            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={busy || name.trim() === ""}
                className="h-12 flex-1 rounded-xl bg-[#6D28D9] text-sm font-black text-white disabled:opacity-40"
              >
                {busy ? "Mencipta…" : "Cipta"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-12 flex-1 rounded-xl border-2 border-[#ECEEF3] text-sm font-black text-[#374151]"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
