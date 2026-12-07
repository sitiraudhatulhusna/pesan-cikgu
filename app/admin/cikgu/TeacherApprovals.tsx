"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export interface TeacherAccount {
  id: string;
  full_name: string | null;
  email: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  status_changed_at: string | null;
}

const STATUS_LABEL: Record<TeacherAccount["status"], string> = {
  pending: "Menunggu",
  approved: "Diluluskan",
  rejected: "Ditolak",
};

const STATUS_STYLE: Record<TeacherAccount["status"], string> = {
  pending: "bg-[#FFF7DB] text-[#8A4B08]",
  approved: "bg-[#E2F7EA] text-[#047857]",
  rejected: "bg-[#FFE4DE] text-[#B42318]",
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/**
 * Admin list of teacher accounts. New @moe-dl.edu.my sign-ups arrive as
 * "Menunggu"; until approved they cannot open the teacher portal (gate) and
 * every teacher-only database rule refuses them (rls_my_role = 'pending').
 */
export function TeacherApprovals({
  initial,
  loadError,
}: {
  initial: TeacherAccount[];
  loadError: string | null;
}) {
  const [accounts, setAccounts] = useState<TeacherAccount[]>(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    loadError ? friendlyError(loadError) : null,
  );
  const [toast, setToast] = useState<string | null>(null);

  async function setStatus(account: TeacherAccount, status: TeacherAccount["status"]) {
    setBusyId(account.id);
    setError(null);
    const { error: rpcError } = await createClient().rpc("set_teacher_status", {
      p_teacher: account.id,
      p_status: status,
    });
    setBusyId(null);
    if (rpcError) {
      setError(friendlyError(rpcError));
      return;
    }
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === account.id
          ? { ...a, status, status_changed_at: new Date().toISOString() }
          : a,
      ),
    );
    setToast(
      `${account.full_name || account.email}: ${STATUS_LABEL[status].toLowerCase()}`,
    );
    setTimeout(() => setToast(null), 2600);
  }

  const pending = accounts.filter((a) => a.status === "pending");
  const others = accounts.filter((a) => a.status !== "pending");

  return (
    <div className="flex flex-col gap-[18px]">
      <div>
        <p className="m-0 text-sm font-extrabold text-[#5B6475]">Akaun cikgu</p>
        <h1 className="m-0 text-3xl font-extrabold text-[#1F2937]">Pengesahan cikgu</h1>
        <p className="mt-1.5 max-w-xl text-[15px] font-bold text-[#5B6475]">
          Cikgu yang mendaftar dengan e-mel @moe-dl.edu.my perlu diluluskan sebelum
          boleh log masuk ke portal cikgu.
        </p>
      </div>

      {error && (
        <p role="alert" className="m-0 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <section className="rounded-[20px] border-2 border-[#ECEEF3] bg-white p-5">
        <h2 className="m-0 flex items-center gap-2 text-xl font-extrabold">
          Menunggu pengesahan
          <span className="rounded-full bg-[#FFF7DB] px-2.5 py-0.5 text-sm font-black text-[#8A4B08]">
            {pending.length}
          </span>
        </h2>

        {pending.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[#F8F7FB] p-4 text-sm font-bold text-[#5B6475]">
            Tiada akaun cikgu yang menunggu pengesahan.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {pending.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-4"
              >
                <div className="min-w-0">
                  <p className="m-0 text-[15px] font-black text-[#1F2937]">
                    {a.full_name || "(tiada nama)"}
                  </p>
                  <p className="m-0 break-all text-sm font-bold text-[#5B6475]">{a.email}</p>
                  <p className="m-0 text-xs font-bold text-[#9299A6]">
                    Daftar: {formatDate(a.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus(a, "approved")}
                    disabled={busyId !== null}
                    className="h-10 rounded-xl bg-[#047857] px-4 text-sm font-black text-white disabled:opacity-50"
                  >
                    Lulus
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(a, "rejected")}
                    disabled={busyId !== null}
                    className="h-10 rounded-xl border-2 border-[#FECACA] bg-white px-4 text-sm font-black text-[#B42318] disabled:opacity-50"
                  >
                    Tolak
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[20px] border-2 border-[#ECEEF3] bg-white p-5">
        <h2 className="m-0 text-xl font-extrabold">Semua akaun cikgu</h2>
        {others.length === 0 ? (
          <p className="mt-3 text-sm font-bold text-[#5B6475]">Belum ada akaun lain.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[18px] border-2 border-[#ECEEF3]">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="bg-[#FBFCFE] text-left text-xs font-black text-[#5B6475]">
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">E-mel</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {others.map((a) => (
                  <tr key={a.id} className="border-t-2 border-[#ECEEF3]">
                    <td className="px-4 py-3 font-black">{a.full_name || "—"}</td>
                    <td className="break-all px-4 py-3 font-bold text-[#5B6475]">{a.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-black ${STATUS_STYLE[a.status]}`}
                      >
                        {STATUS_LABEL[a.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {a.status === "approved" ? (
                        <button
                          type="button"
                          onClick={() => setStatus(a, "rejected")}
                          disabled={busyId !== null}
                          className="text-xs font-black text-[#B42318] underline disabled:opacity-50"
                        >
                          Tarik balik kelulusan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setStatus(a, "approved")}
                          disabled={busyId !== null}
                          className="text-xs font-black text-[#047857] underline disabled:opacity-50"
                        >
                          Luluskan
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toast && (
        <div
          role="status"
          className="fixed bottom-7 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-[#1F2937] px-4 py-3 text-sm font-extrabold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
