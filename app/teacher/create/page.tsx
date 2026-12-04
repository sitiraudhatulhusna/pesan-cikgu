"use client";

import { useEffect, useState } from "react";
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

export default function CreateMessagePage() {
  const router = useRouter();
  const supabase = createClient();

  const [category, setCategory] = useState<MessageCategory>("Announcement");
  const [priority, setPriority] = useState<MessagePriority>("normal");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [deadline, setDeadline] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const [requiresConsent, setRequiresConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [classId, setClassId] = useState<string | null>(null);
  const [className, setClassName] = useState<string>("");

  useEffect(() => {
    async function loadMyClass() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cls } = await supabase
        .from("classes")
        .select("id, name")
        .eq("teacher_id", user.id)
        .limit(1);
      if (cls && cls.length > 0) {
        setClassId(cls[0].id);
        setClassName(cls[0].name);
      }
    }
    loadMyClass();
  }, [supabase]);

  async function submit(e: React.FormEvent) {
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

    const checklist = checklistText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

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

    // Consent form creation when required.
    if (requiresConsent) {
      const { error: formError } = await supabase.from("consent_forms").insert({
        message_id: msg.id,
        title: title.trim(),
        class_id: classId,
        created_by: user.id,
      });
      if (formError) {
        // Non-fatal: message is sent, form failed.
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
        }))
      );

      if (rows.length) {
        const { error: bagError } = await supabase
          .from("bag_items")
          .insert(rows);
        if (bagError) {
          setError(`Mesej dihantar tetapi senarai beg gagal: ${bagError.message}`);
          setBusy(false);
          return;
        }
      }
    }

    setBusy(false);
    router.push("/teacher/posts");
  }

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            {className ? `Kelas ${className}` : "Tiada kelas"}
          </div>
          <h1 className="tp-heading m-0 text-3xl font-extrabold">Cipta pesanan</h1>
        </div>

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
              className="h-5 w-5 accent-[#6D28D9]"
            />
            Perlukan borang kebenaran (tandatangan ibu bapa)
          </label>

          {error && (
            <p className="m-0 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !classId}
            className="h-[52px] rounded-2xl bg-[#6D28D9] text-base font-black text-white shadow-[0_5px_0_#4C1D95] disabled:opacity-40"
          >
            {busy ? "Menghantar…" : "Hantar kepada kelas"}
          </button>
          {!classId && (
            <p className="m-0 text-sm font-bold text-[#B42318]">
              Anda bukan guru kelas mana-mana kelas lagi — pesanan tidak boleh dihantar.
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
