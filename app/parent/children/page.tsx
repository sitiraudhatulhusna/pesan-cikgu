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
};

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

  // Open the dialog automatically when ?kod= is present (WhatsApp link).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- auto-open dialog from URL param
    if (kodParam) setJoinOpen(true);
  }, [kodParam]);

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
      .select("id, full_name, class_id")
      .in("id", childIds);

    if (childError) {
      setError(friendlyError(childError));
    } else {
      setChildren(data || []);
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

    const { data, error } = await supabase.rpc("join_class", {
      code: joinCode.trim(),
      child_name: childName.trim(),
    });

    setJoinBusy(false);
    if (error) {
      setJoinError(friendlyError(error));
      return;
    }
    setJoinSuccess(
      isMalay
        ? `${childName.trim()} telah ditambah ke kelas.`
        : `${childName.trim()} has been added to the class.`
    );
    setJoinOpen(false);
    setJoinCode("");
    setChildName("");
    await loadChildren();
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

                  <p className="text-sm text-gray-500">
                    {isMalay ? "ID Murid" : "Student ID"}:{" "}
                    {child.id.slice(0, 8)}
                  </p>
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
            className="flex w-full max-w-[420px] flex-col gap-4 rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="m-0 text-xl font-black text-[#1F2937]">
              {isMalay ? "Tambah anak" : "Add child"}
            </h2>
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
    <Suspense fallback={<p className="p-5 text-sm font-bold text-[#5B6475]">Sedang memuat…</p>}>
      <ChildrenPageInner />
    </Suspense>
  );
}
