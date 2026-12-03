"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { READ_THRESHOLD } from "@/lib/mock-admin";

type Role = "guru" | "ibu bapa";

interface NewAccount {
  role: Role;
  name: string;
  email: string;
  className: string;
}

export interface ClassRow {
  id: string;
  name: string;
  level: number;
  teacher: string;
}

export interface ProfileRow {
  id: string;
  full_name: string;
  role: string;
  class_id: string | null;
}

export function ClassesPage({
  classes,
  profiles,
}: {
  classes: ClassRow[];
  profiles: ProfileRow[];
}) {
  const [q, setQ] = useState("");
  const [accounts, setAccounts] = useState<NewAccount[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function say(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return classes
      .filter(
        (c) =>
          !needle ||
          `${c.name} ${c.teacher}`.toLowerCase().includes(needle)
      )
      .map((c) => {
        const parents = profiles.filter(
          (p) => p.role === "parent" && p.class_id === c.id
        );
        return {
          id: c.id,
          name: c.name,
          teacher: c.teacher,
          students: parents.length,
          registered: parents.length,
          readingRate: 0,
        };
      });
  }, [classes, profiles, q]);

  async function saveAccount(acc: NewAccount) {
    const supabase = createClient();
    const cls = classes.find((c) => c.name === acc.className);
    const { error } = await supabase.from("invites").insert({
      email: acc.email,
      role: acc.role === "guru" ? "teacher" : "parent",
      class_id: acc.role === "ibu bapa" ? (cls?.id ?? null) : null,
    });
    if (error) {
      say(`Gagal menyimpan: ${error.message}`);
      return false;
    }
    setAccounts((prev) => [...prev, acc]);
    say(`Jemputan dihantar kepada ${acc.email} (demo)`);
    return true;
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            {classes.length} kelas · {profiles.filter((p) => p.role === "teacher").length} guru ·{" "}
            {profiles.filter((p) => p.role === "parent").length} ibu bapa
          </div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">Kelas &amp; akaun</h1>
        </div>
        <button
          onClick={() => setModalOpen(true)}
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
              <th className="px-4 py-3.5">IBU BAPA BERDAFTAR</th>
              <th className="px-4 py-3.5">KADAR BACAAN</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t-2 border-[#F3F5F9]">
                <td className="px-4 py-3 font-black">{c.name}</td>
                <td className="px-4 py-3 font-bold">{c.teacher}</td>
                <td className="px-4 py-3">
                  <span className="font-extrabold">
                    {c.registered}/{c.students}
                  </span>
                  {c.registered < c.students && (
                    <span className="ml-1.5 rounded-full bg-[#FFF2D1] px-2 py-0.5 text-xs font-black text-[#8A4B08]">
                      {c.students - c.registered} belum daftar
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
                    —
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

      {accounts.length > 0 && (
        <div className="rounded-2xl border-2 border-[#ECEEF3] p-4 text-sm font-bold text-[#5B6475]">
          <span className="text-[#1F2937]">Jemputan baharu: </span>
          {accounts
            .map((a) => `${a.name} · ${a.role}${a.className ? ` · ${a.className}` : ""}`)
            .join(" | ")}
        </div>
      )}

      {modalOpen && (
        <AddAccountModal
          classes={classes.map((c) => c.name)}
          onClose={() => setModalOpen(false)}
          onSave={async (acc) => {
            if (await saveAccount(acc)) setModalOpen(false);
          }}
        />
      )}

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

function AddAccountModal({
  classes,
  onClose,
  onSave,
}: {
  classes: string[];
  onClose: () => void;
  onSave: (acc: NewAccount) => void | Promise<void>;
}) {
  const [role, setRole] = useState<Role>("guru");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [className, setClassName] = useState("");
  const [busy, setBusy] = useState(false);

  const valid = name.trim() !== "" && email.trim() !== "" && !busy;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1F2937]/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-[440px] flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_20px_50px_rgba(17,24,39,0.3)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Tambah akaun"
      >
        <h2 className="m-0 font-heading text-[22px] font-black">Tambah akaun</h2>

        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-black">Peranan</span>
          <div className="flex gap-2.5">
            {(["guru", "ibu bapa"] as Role[]).map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                aria-pressed={role === r}
                className={`h-11 flex-1 rounded-2xl border-2 text-[15px] font-black transition active:scale-[0.98] ${
                  role === r
                    ? "border-[#2563EB] bg-[#EAF2FF] text-[#1D4ED8]"
                    : "border-[#ECEEF3] bg-white text-[#374151]"
                }`}
              >
                {r === "guru" ? "Guru" : "Ibu bapa"}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          Nama
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={role === "guru" ? "Cikgu …" : "Nama penuh"}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          E-mel
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@contoh.com"
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          Kelas
          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] bg-white px-3.5 text-base font-bold text-[#1F2937] outline-none"
          >
            <option value="">— Pilih kelas —</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <div className="flex gap-2.5 pt-1">
          <button
            onClick={async () => {
              if (!valid) return;
              setBusy(true);
              await onSave({ role, name: name.trim(), email: email.trim(), className });
              setBusy(false);
            }}
            disabled={!valid}
            className="h-[50px] flex-1 rounded-2xl bg-[#2563EB] text-[15px] font-black text-white shadow-[0_5px_0_#1A47B0] transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            {busy ? "Menyimpan…" : "Simpan"}
          </button>
          <button
            onClick={onClose}
            className="h-[50px] flex-1 rounded-2xl border-2 border-[#ECEEF3] bg-white text-[15px] font-black text-[#374151]"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
