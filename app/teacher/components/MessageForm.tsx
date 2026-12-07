"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { MessageCategory, MessagePriority } from "@/lib/types";

const CATEGORIES: { key: MessageCategory; label: string }[] = [
  { key: "Announcement", label: "Pengumuman" },
  { key: "Homework", label: "Kerja rumah" },
  { key: "Event", label: "Aktiviti" },
  { key: "Payment", label: "Bayaran" },
  { key: "Consent", label: "Borang kebenaran" },
];

const PRIORITIES: { key: MessagePriority; label: string }[] = [
  { key: "normal", label: "Biasa" },
  { key: "high", label: "Penting" },
  { key: "urgent", label: "Segera" },
];

export interface MessageFormValues {
  category: MessageCategory;
  priority: MessagePriority;
  title: string;
  body: string;
  deadline: string;
  checklistText: string;
  requiresConsent: boolean;
  /** Optional end date (school-wide notices, migration 008). */
  endDate?: string;
}

/**
 * Consent forms with responses cannot have "Perlu persetujuan" turned off —
 * the edit page passes consentLocked={true} when it detects responses.
 */
export function MessageForm({
  mode,
  messageId,
  initial,
  classId,
  consentLocked = false,
  showEndDate = false,
  doneRedirect,
}: {
  mode: "create" | "edit";
  /** Required in edit mode. */
  messageId?: string;
  initial?: Partial<MessageFormValues>;
  /** Kept for API parity with the create page header (rendered by the caller). */
  className?: string | null;
  classId: string | null;
  /** Edit mode: block turning off consent when responses exist. */
  consentLocked?: boolean;
  /** Show the optional end-date input (admin school-wide notices). */
  showEndDate?: boolean;
  /** Where to navigate after create/edit. */
  doneRedirect?: string;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<MessageCategory>(
    initial?.category ?? "Announcement",
  );
  const [priority, setPriority] = useState<MessagePriority>(
    initial?.priority ?? "normal",
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [deadline, setDeadline] = useState(initial?.deadline ?? "");
  const [endDateState, setEndDateState] = useState(initial?.endDate ?? "");
  const [checklistText, setChecklistText] = useState(
    initial?.checklistText ?? "",
  );
  const [requiresConsent, setRequiresConsent] = useState(
    initial?.requiresConsent ?? false,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const checklist = checklistText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (mode === "create") {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Sila log masuk.");
        setBusy(false);
        return;
      }

      const { data: msg, error: msgError } = await supabase
        .from("messages")
        .insert({
          category,
          priority,
          title: title.trim(),
          body: body.trim(),
          deadline: deadline || null,
          checklist: checklist.length ? checklist : null,
          requires_consent: requiresConsent,
          audience: "kelas",
          class_id: classId,
          sender_id: user.id,
        })
        .select("id")
        .single();

      if (msgError) {
        setError(msgError.message);
        setBusy(false);
        return;
      }

      if (requiresConsent) {
        const { error: formError } = await supabase
          .from("consent_forms")
          .insert({
            message_id: msg.id,
            title: title.trim(),
            class_id: classId,
            created_by: user.id,
          });
        if (formError) {
          setError(`Mesej dihantar tetapi borang gagal: ${formError.message}`);
          setBusy(false);
          return;
        }
      }

      // bag_items: one row per checklist item per child in the class.
      if (checklist.length && deadline && classId) {
        const { data: kids } = await supabase
          .from("children")
          .select("id")
          .eq("class_id", classId);

        const rows = (kids ?? []).flatMap((k) =>
          checklist.map((label) => ({
            child_id: k.id,
            for_date: deadline,
            label,
            source_message_id: msg.id,
            created_by: user.id,
          })),
        );

        if (rows.length) {
          const { error: bagError } = await supabase
            .from("bag_items")
            .insert(rows);
          if (bagError) {
            setError(
              `Mesej dihantar tetapi senarai beg gagal: ${bagError.message}`,
            );
            setBusy(false);
            return;
          }
        }
      }

      setBusy(false);
      router.push(doneRedirect ?? "/teacher/posts");
      return;
    }

    // EDIT: everything through the security definer function — the message,
    // consent form title and bag_items stay consistent in one place.
    const { error: rpcError } = await supabase.rpc("update_my_message", {
      p_message_id: messageId,
      p_title: title.trim(),
      p_body: body.trim(),
      p_category: category,
      p_priority: priority,
      p_deadline: deadline || null,
      p_checklist: checklist.length ? checklist : null,
      p_requires_consent: requiresConsent,
      p_end_date: (showEndDate ? endDateState : (initial?.endDate ?? null)) || null,
    });

    if (rpcError) {
      setError(rpcError.message);
      setBusy(false);
      return;
    }

    setBusy(false);
    router.push(doneRedirect ?? "/teacher/posts");
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-3xl border-2 border-[#ECEEF3] bg-white p-6"
    >
      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-black">Kategori</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              aria-pressed={category === c.key}
              className={`h-10 rounded-xl border-2 px-3.5 text-sm font-black ${
                category === c.key
                  ? "border-[#6D28D9] bg-[#F1EBFF] text-[#6D28D9]"
                  : "border-[#ECEEF3] bg-white text-[#374151]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-black">Keutamaan</span>
        <div className="flex gap-2">
          {PRIORITIES.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPriority(p.key)}
              aria-pressed={priority === p.key}
              className={`h-10 rounded-xl border-2 px-3.5 text-sm font-black ${
                priority === p.key
                  ? "border-[#6D28D9] bg-[#F1EBFF] text-[#6D28D9]"
                  : "border-[#ECEEF3] bg-white text-[#374151]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        Tajuk
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-12 rounded-xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        Mesej
        <textarea
          required
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="resize-y rounded-xl border-2 border-[#E2E5EC] p-3 text-[15px] font-semibold outline-none"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        Tarikh akhir (untuk Beg untuk esok)
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="h-12 rounded-xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
        />
      </label>

      {showEndDate && (
        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          Tarikh tamat
          <span className="text-[13px] font-bold text-[#5B6475]">
            (pilihan — untuk acara berbilang hari seperti cuti)
          </span>
          <input
            type="date"
            value={endDateState}
            min={deadline || undefined}
            onChange={(e) => setEndDateState(e.target.value)}
            className="h-12 rounded-xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
          />
        </label>
      )}

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        Senarai semak (satu baris satu item)
        <textarea
          rows={3}
          value={checklistText}
          onChange={(e) => setChecklistText(e.target.value)}
          placeholder={"Buku cerita\nBotol air"}
          className="resize-y rounded-xl border-2 border-[#E2E5EC] p-3 text-[15px] font-semibold outline-none"
        />
      </label>

      <label className="flex items-center gap-3 text-[15px] font-black">
        <input
          type="checkbox"
          checked={requiresConsent}
          onChange={(e) => setRequiresConsent(e.target.checked)}
          disabled={consentLocked}
          className="h-5 w-5 accent-[#6D28D9]"
        />
        Perlukan borang kebenaran (tandatangan ibu bapa)
      </label>
      {consentLocked && (
        <p className="m-0 rounded-xl bg-[#FFF7DB] p-3 text-sm font-bold text-[#8A4B08]">
          Borang kebenaran ini sudah dijawab ibu bapa — ia tidak boleh ditarik
          balik.
        </p>
      )}

      {error && (
        <p className="m-0 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || (mode === "create" && !classId)}
        className="h-[52px] rounded-2xl bg-[#6D28D9] text-base font-black text-white shadow-[0_5px_0_#4C1D95] disabled:opacity-40"
      >
        {busy
          ? mode === "create"
            ? "Menghantar…"
            : "Menyimpan…"
          : mode === "create"
            ? "Hantar kepada kelas"
            : "Simpan perubahan"}
      </button>
      {mode === "create" && !classId && (
        <p className="m-0 text-sm font-bold text-[#B42318]">
          Anda bukan guru kelas mana-mana kelas lagi — pesanan tidak boleh
          dihantar.
        </p>
      )}
    </form>
  );
}
