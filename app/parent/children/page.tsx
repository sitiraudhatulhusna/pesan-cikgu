"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { friendlyError } from "@/lib/errors";

type Child = {
  id: string;
  full_name: string;
  class_id: string | null;
  family_code: string;
  classes: { name: string } | { name: string }[] | null;
};

const classNameOf = (c: Child) =>
  (Array.isArray(c.classes) ? c.classes[0]?.name : c.classes?.name) ?? "—";

/** "ABCD-EFGH" for readability; the RPC ignores the dash. */
const prettyCode = (code: string) =>
  code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;

function ChildrenPageInner() {
  const supabase = createClient();
  const { language } = useLanguage();
  const searchParams = useSearchParams();

  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Join-class form state.
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState(searchParams?.get("kod")?.toUpperCase() ?? "");
  const [childName, setChildName] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const kodParam = searchParams?.get("kod");
  const keluargaParam = searchParams?.get("keluarga");

  // "kelas" = new child via class code; "keluarga" = link a child the other
  // parent already registered, via the family code.
  const [joinMode, setJoinMode] = useState<"kelas" | "keluarga">(
    keluargaParam ? "keluarga" : "kelas",
  );
  const [familyCode, setFamilyCode] = useState(keluargaParam?.toUpperCase() ?? "");
  const [copied, setCopied] = useState<string | null>(null);

  // Open the dialog automatically when ?kod= is present (WhatsApp link).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- auto-open dialog from URL param
    if (kodParam || keluargaParam) setJoinOpen(true);
  }, [kodParam, keluargaParam]);

  const isMalay = language === "ms";

  async function loadChildren() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError(
        isMalay
          ? "Sila log masuk untuk melihat maklumat anak."
          : "Please log in to view your children's information."
      );
      setLoading(false);
      return;
    }

    const { data: links, error: linkError } =
      await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);

    if (linkError) {
      setError(friendlyError(linkError));
      setLoading(false);
      return;
    }

    const childIds = (links || []).map(
      (item) => item.child_id
    );

    if (childIds.length === 0) {
      setChildren([]);
      setLoading(false);
      return;
    }

    const { data, error: childError } = await supabase
      .from("children")
      .select("id, full_name, class_id, family_code, classes(name)")
      .in("id", childIds);

    if (childError) {
      setError(friendlyError(childError));
    } else {
      setChildren((data as unknown as Child[]) || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader sets loading state asynchronously
    loadChildren();
  }, [isMalay]);

  async function joinClass(e: React.FormEvent) {
    e.preventDefault();
    setJoinBusy(true);
    setJoinError(null);

    const { error } =
      joinMode === "keluarga"
        ? await supabase.rpc("link_child_by_family_code", { p_code: familyCode.trim() })
        : await supabase.rpc("join_class", {
            code: joinCode.trim(),
            child_name: childName.trim(),
          });

    setJoinBusy(false);
    if (error) {
      setJoinError(friendlyError(error));
      return;
    }
    setJoinSuccess(
      joinMode === "keluarga"
        ? isMalay
          ? "Anak berjaya dihubungkan ke akaun anda."
          : "Child linked to your account."
        : isMalay
          ? `${childName.trim()} telah ditambah ke kelas.`
          : `${childName.trim()} has been added to the class.`
    );
    setJoinOpen(false);
    setJoinCode("");
    setChildName("");
    setFamilyCode("");
    await loadChildren();
  }

  function copyFamilyCode(code: string) {
    void navigator.clipboard?.writeText(prettyCode(code));
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  }

  function shareFamilyCode(child: Child) {
    const link = `${window.location.origin}/parent/children?keluarga=${child.family_code}`;
    const msg = isMalay
      ? `Daftar di Pesan Cikgu dan hubungkan ${child.full_name} ke akaun anda. Kod keluarga: ${prettyCode(child.family_code)}. Pautan: ${link}`
      : `Sign up on Pesan Cikgu and link ${child.full_name} to your account. Family code: ${prettyCode(child.family_code)}. Link: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }

  return (
    <ParentPageShell
      title={isMalay ? "Anak Saya" : "My Children"}
      subtitle={
        isMalay
          ? "Lihat profil dan maklumat persekolahan anak anda."
          : "View your children's profiles and school information."
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm font-bold text-[#6B6480]">
          {isMalay
            ? "Tambah anak dengan kod kelas daripada cikgu."
            : "Add a child with the class code from the teacher."}
        </p>
        <button
          onClick={() => setJoinOpen(true)}
          className="rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-black text-white hover:bg-[#5B21B6]"
        >
          {isMalay ? "+ Tambah anak" : "+ Add child"}
        </button>
      </div>

      {joinSuccess && (
        <p className="mb-4 rounded-xl bg-green-50 p-4 text-sm font-bold text-green-700">
          {joinSuccess}
        </p>
      )}

      {loading ? (
        <p className="p-5 text-sm text-gray-500">
          {isMalay ? "Sedang memuatkan..." : "Loading..."}
        </p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      ) : children.length === 0 ? (
        <ParentCard title={isMalay ? "Profil Anak" : "Child Profiles"}>
          <EmptyState
            text={
              isMalay
                ? "Tiada anak dihubungkan dengan akaun anda buat masa ini."
                : "No children are currently linked to your account."
            }
          />
        </ParentCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {children.map((child) => (
            <ParentCard
              key={child.id}
              title={isMalay ? "Profil Anak" : "Child Profile"}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F1EBFF] text-2xl font-black text-[#6D28D9]">
                  {child.full_name?.charAt(0) || "?"}
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-[#3B1A78]">
                    {child.full_name}
                  </h3>

                  <p className="text-sm font-bold text-[#6B6480]">
                    {isMalay ? "Kelas" : "Class"}: {classNameOf(child)}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-[#F8F5FF] p-3.5">
                <p className="m-0 text-xs font-black tracking-wide text-[#5B3A99]">
                  {isMalay ? "KOD KELUARGA" : "FAMILY CODE"}
                </p>
                <p className="m-0 mt-1 text-xl font-black tracking-widest text-[#3B1A78]">
                  {prettyCode(child.family_code)}
                </p>
                <p className="m-0 mt-1 text-xs font-bold text-[#6B6480]">
                  {isMalay
                    ? "Beri kod ini kepada pasangan / penjaga lain supaya mereka nampak anak yang sama (tanpa daftar dua kali). Jangan kongsi dengan orang lain."
                    : "Give this to the other parent / guardian so they see the same child (no double registration). Do not share it with anyone else."}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyFamilyCode(child.family_code)}
                    className="h-9 rounded-xl border-2 border-[#D9CFF5] bg-white px-3 text-xs font-black text-[#6D28D9]"
                  >
                    {copied === child.family_code
                      ? isMalay
                        ? "✓ Disalin"
                        : "✓ Copied"
                      : isMalay
                        ? "Salin kod"
                        : "Copy code"}
                  </button>
                  <button
                    type="button"
                    onClick={() => shareFamilyCode(child)}
                    className="h-9 rounded-xl bg-[#25D366] px-3 text-xs font-black text-white"
                  >
                    WhatsApp
                  </button>
                </div>
              </div>
            </ParentCard>
          ))}
        </div>
      )}
      {joinOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1F2937]/50 p-4"
          onClick={() => setJoinOpen(false)}
        >
          <form
            onSubmit={joinClass}
            className="flex max-h-[90dvh] w-full overflow-y-auto max-w-[420px] flex-col gap-4 rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="m-0 text-xl font-black text-[#1F2937]">
              {isMalay ? "Tambah anak" : "Add child"}
            </h2>
            <div className="grid grid-cols-2 gap-2" role="tablist">
              {(["kelas", "keluarga"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={joinMode === m}
                  onClick={() => {
                    setJoinMode(m);
                    setJoinError(null);
                  }}
                  className={`rounded-xl border-2 px-2 py-2 text-xs font-black ${
                    joinMode === m
                      ? "border-[#6D28D9] bg-[#F1EBFF] text-[#6D28D9]"
                      : "border-[#ECEEF3] bg-white text-[#374151]"
                  }`}
                >
                  {m === "kelas"
                    ? isMalay
                      ? "Anak baru (kod kelas)"
                      : "New child (class code)"
                    : isMalay
                      ? "Sudah didaftar pasangan"
                      : "Registered by partner"}
                </button>
              ))}
            </div>

            {joinMode === "keluarga" ? (
              <label className="flex flex-col gap-1.5 text-sm font-black">
                {isMalay ? "Kod keluarga" : "Family code"}
                <input
                  required
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value.toUpperCase())}
                  placeholder="cth. ABCD-EFGH"
                  maxLength={9}
                  className="h-11 rounded-xl border-2 border-[#E2E5EC] px-3 text-sm font-bold tracking-widest outline-none"
                />
                <span className="text-xs font-semibold text-[#6B6480]">
                  {isMalay
                    ? "Minta kod ini daripada ibu/bapa yang sudah mendaftar anak (Anak Saya → Kod keluarga)."
                    : "Ask the parent who already registered the child (My Children → Family code)."}
                </span>
              </label>
            ) : (
            <>
            <label className="flex flex-col gap-1.5 text-sm font-black">
              {isMalay ? "Kod kelas" : "Class code"}
              <input
                required
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="cth. A7K2QP"
                maxLength={6}
                className="h-11 rounded-xl border-2 border-[#E2E5EC] px-3 text-sm font-bold tracking-widest outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-black">
              {isMalay ? "Nama penuh anak" : "Child's full name"}
              <input
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="h-11 rounded-xl border-2 border-[#E2E5EC] px-3 text-sm font-bold outline-none"
              />
            </label>
            <p className="m-0 rounded-xl bg-[#FFF7DB] p-3 text-xs font-bold text-[#8A4B08]">
              {isMalay
                ? "Pasangan anda sudah daftar anak ini? Pilih \"Sudah didaftar pasangan\" supaya anak tidak didaftar dua kali."
                : "Your partner already registered this child? Choose \"Registered by partner\" to avoid a duplicate."}
            </p>
            </>
            )}
            {joinError && (
              <p className="m-0 rounded-xl bg-red-50 p-3 text-sm text-red-600">{joinError}</p>
            )}
            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={joinBusy}
                className="h-12 flex-1 rounded-xl bg-[#6D28D9] text-sm font-black text-white disabled:opacity-40"
              >
                {joinBusy ? "…" : isMalay ? "Simpan" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                className="h-12 flex-1 rounded-xl border-2 border-[#ECEEF3] text-sm font-black text-[#374151]"
              >
                {isMalay ? "Batal" : "Cancel"}
              </button>
            </div>
          </form>
        </div>
      )}
    </ParentPageShell>
  );
}
export default function ChildrenPage() {
  return (
    <Suspense fallback={<p className="p-5 text-sm font-bold text-[#5B6475]">Sedang memuat… · Loading…</p>}>
      <ChildrenPageInner />
    </Suspense>
  );
}
