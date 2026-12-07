"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { AdminClassRow } from "../gate";
import { useL } from "@/lib/i18n/useL";

const READ_THRESHOLD = 75;

export interface InviteRow {
  id: string;
  email: string;
  role: "teacher" | "parent";
  status: "pending" | "accepted";
  created_at: string;
}

export interface ProfileBrief {
  id: string;
  full_name: string;
  role: string;
}

type Role = "teacher" | "parent";

export function ClassesPage({
  classes,
  invites,
  profiles,
  parentCount,
  parentsJoined,
}: {
  classes: AdminClassRow[];
  invites: InviteRow[];
  profiles: ProfileBrief[];
  /** All parent accounts (role='parent'), shared definition with the dashboard. */
  parentCount: number;
  /** Parents linked to at least one class via parent_children. */
  parentsJoined: number;
}) {
  const supabase = createClient();
  const { t } = useLanguage();
  const L = useL();
  const [q, setQ] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [inviteList, setInviteList] = useState<InviteRow[]>(invites);

  function say(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return classes.filter(
      (c) => !needle || `${c.name} ${c.teacher}`.toLowerCase().includes(needle)
    );
  }, [classes, q]);

  // "Sudah daftar" can't be checked against auth.users via the API;
  // treat invites whose email appears in profiles as registered.
  const registeredEmails = new Set(
    profiles.map((p) => `${p.id}`).length ? profiles.map((p) => p.id) : []
  );
  // The profiles table doesn't store emails; invite.status is the source.
  function statusOf(inv: InviteRow) {
    return inv.status === "accepted" ? t("adminRegistered") : t("adminWaiting");
  }

  async function saveInvite(email: string, role: Role, classId: string | null) {
    const { data, error } = await supabase
      .from("invites")
      .insert({ email, role, class_id: classId, status: "pending" })
      .select("id, email, role, status, created_at")
      .single();
    if (error) {
      say(`${t("adminReminderFail")} ${error.message}`);
      return false;
    }
    setInviteList((prev) => [
      {
        id: data.id,
        email: data.email,
        role: data.role as Role,
        status: data.status as "pending" | "accepted",
        created_at: data.created_at,
      },
      ...prev,
    ]);
    return true;
  }

  async function copyInviteLink(inv: InviteRow) {
    const url = `${window.location.origin}/`;
    const msg =
      inv.role === "teacher"
        ? L(
            `Anda dijemput menjadi cikgu di Pesan Cikgu. Daftar di ${url} dengan e-mel ${inv.email}.`,
            `You are invited to join Pesan Cikgu as a teacher. Sign up at ${url} with ${inv.email}.`,
          )
        : L(
            `Anda dijemput menjadi ibu bapa di Pesan Cikgu. Daftar di ${url} dengan e-mel ${inv.email}.`,
            `You are invited to join Pesan Cikgu as a parent. Sign up at ${url} with ${inv.email}.`,
          );
    try {
      await navigator.clipboard.writeText(msg);
      say(t("adminInviteCopied"));
    } catch {
      say(L("Gagal menyalin", "Copy failed"));
    }
  }

  const teacherCount = profiles.filter((p) => p.role === "teacher").length;

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            {L(`${classes.length} kelas`, `${classes.length} ${classes.length === 1 ? "class" : "classes"}`)} ·{" "}
            {L(`${teacherCount} cikgu`, `${teacherCount} ${teacherCount === 1 ? "teacher" : "teachers"}`)} ·{" "}
            {parentsJoined} {t("adminParentsInClass")}
            {parentCount > parentsJoined && (
              <span className="font-bold text-[#8A4B08]">
                {" "}
                · {parentCount - parentsJoined} {t("adminNotJoined")}
              </span>
            )}
          </div>
          <h1 className="mt-0.5 font-heading text-3xl font-black">{t("adminKelasTitle")}</h1>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex h-12 items-center rounded-2xl bg-[#6D28D9] px-5 text-[15px] font-black text-white shadow-[0_5px_0_#4C1D95] transition active:scale-[0.98]"
        >
          {L("+ Tambah akaun", "+ Add account")}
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
          aria-label={t("adminSearchPh")}
          placeholder={t("adminSearchPh")}
          className="min-w-0 flex-1 border-none bg-transparent text-[15px] font-bold text-[#1F2937] outline-none placeholder:text-[#5B6475]"
        />
      </label>

      <div className="overflow-x-auto rounded-[20px] border-2 border-[#ECEEF3]">
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#FBFCFE] text-left text-xs font-black text-[#5B6475]">
              <th className="px-4 py-3.5">{t("adminColClass")}</th>
              <th className="px-4 py-3.5">{t("adminColTeacher")}</th>
              <th className="px-4 py-3.5">{t("adminColStudents")}</th>
              <th className="px-4 py-3.5">{t("adminColParents")}</th>
              <th className="px-4 py-3.5">{t("adminColRate")}</th>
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
                    {c.linkedStudents}/{c.students}
                  </span>
                  {c.linkedStudents < c.students && (
                    <span className="ml-1.5 rounded-full bg-[#FFF2D1] px-2 py-0.5 text-xs font-black text-[#8A4B08]">
                      {c.students - c.linkedStudents} {t("adminWaiting").toLowerCase()}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {c.readingRate === null ? (
                    <span className="rounded-full bg-[#F3F5F9] px-2.5 py-1 text-[13px] font-black text-[#5B6475]">
                      —
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-1 text-[13px] font-black ${
                        c.readingRate < READ_THRESHOLD
                          ? "bg-[#FFF2D1] text-[#8A4B08]"
                          : "bg-[#E2F7EA] text-[#047857]"
                      }`}
                    >
                      {c.readingRate}%
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? (
        <p className="m-0 text-sm font-bold text-[#5B6475]">
          {classes.length === 0 ? t("adminNoClasses") : t("adminNotMatching")}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 rounded-[20px] border-2 border-[#ECEEF3] p-4">
        <h2 className="m-0 text-[15px] font-black">{t("adminInvites")}</h2>
        {inviteList.length === 0 ? (
          <p className="m-0 text-sm font-bold text-[#5B6475]">{t("adminNoInvites")}</p>
        ) : (
          inviteList.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F9FC] p-3"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-extrabold text-[#1F2937]">{inv.email}</span>
                <span className="text-xs font-bold text-[#5B6475]">
                  {inv.role === "teacher" ? t("adminRoleTeacher") : t("adminRoleParent")} ·{" "}
                  {new Date(inv.created_at).toLocaleDateString("ms-MY")}
                </span>
              </span>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-black ${
                  inv.status === "accepted"
                    ? "bg-[#E2F7EA] text-[#047857]"
                    : "bg-[#FFF2D1] text-[#8A4B08]"
                }`}
              >
                {statusOf(inv)}
              </span>
              <button
                onClick={() => copyInviteLink(inv)}
                className="h-11 rounded-xl bg-white px-3 text-xs font-black text-[#6D28D9] shadow-[0_2px_0_#E9D5FF]"
              >
                {L("Salin pautan jemputan", "Copy invite link")}
              </button>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <AddAccountModal
          classes={classes}
          onClose={() => setModalOpen(false)}
          onSave={async (email, role, classId) => {
            if (await saveInvite(email, role, classId)) {
              setModalOpen(false);
              say(t("adminInviteSaved"));
            }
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
  classes: AdminClassRow[];
  onClose: () => void;
  onSave: (email: string, role: Role, classId: string | null) => Promise<void>;
}) {
  const L = useL();
  const { t } = useLanguage();
  const [role, setRole] = useState<Role>("teacher");
  const [email, setEmail] = useState("");
  const [classId, setClassId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = /^\S+@\S+\.\S+$/.test(email.trim()) && !busy;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1F2937]/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full overflow-y-auto max-w-[440px] flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_20px_50px_rgba(17,24,39,0.3)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={L("Tambah akaun", "Add account")}
      >
        <h2 className="m-0 font-heading text-[22px] font-black">{L("Tambah akaun", "Add account")}</h2>

        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-black">{t("adminRole")}</span>
          <div className="flex gap-2.5">
            {(["teacher", "parent"] as Role[]).map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                aria-pressed={role === r}
                className={`h-11 flex-1 rounded-2xl border-2 text-[15px] font-black transition active:scale-[0.98] ${
                  role === r
                    ? "border-[#6D28D9] bg-[#F1EBFF] text-[#6D28D9]"
                    : "border-[#ECEEF3] bg-white text-[#374151]"
                }`}
              >
                {r === "teacher" ? t("adminRoleTeacher") : t("adminRoleParent")}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          {L("E-mel", "Email")}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={L("nama@contoh.com", "name@example.com")}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold text-[#1F2937] outline-none"
          />
        </label>

        {role === "parent" && (
          <label className="flex flex-col gap-1.5 text-[15px] font-black">
            {L("Kelas (pilihan)", "Class (optional)")}
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] bg-white px-3.5 text-base font-bold text-[#1F2937] outline-none"
            >
              <option value="">{t("adminNone")}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {error && (
          <p className="m-0 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">{error}</p>
        )}

        <div className="flex gap-2.5 pt-1">
          <button
            onClick={async () => {
              if (!valid) return;
              setBusy(true);
              setError(null);
              try {
                await onSave(email.trim(), role, role === "parent" ? classId || null : null);
              } finally {
                setBusy(false);
              }
            }}
            disabled={!valid}
            className="h-[50px] flex-1 rounded-2xl bg-[#6D28D9] text-[15px] font-black text-white shadow-[0_5px_0_#4C1D95] transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            {busy ? L("Menyimpan…", "Saving…") : L("Simpan", "Save")}
          </button>
          <button
            onClick={onClose}
            className="h-[50px] flex-1 rounded-2xl border-2 border-[#ECEEF3] bg-white text-[15px] font-black text-[#374151]"
          >
            {L("Batal", "Cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
