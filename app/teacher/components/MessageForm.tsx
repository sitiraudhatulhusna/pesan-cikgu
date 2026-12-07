"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { MessageCategory, MessagePriority } from "@/lib/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type {
  ClassOption,
  SubjectAssignment,
} from "@/lib/teacher/data";
import { friendlyError } from "@/lib/errors";
import { useL } from "@/lib/i18n/useL";

const CATEGORIES: { key: MessageCategory; ms: string; en: string }[] = [
  { key: "Announcement", ms: "Pengumuman", en: "Announcement" },
  { key: "Homework", ms: "Kerja rumah", en: "Homework" },
  { key: "Event", ms: "Aktiviti", en: "Activity" },
  { key: "Payment", ms: "Bayaran", en: "Payment" },
  { key: "Consent", ms: "Borang kebenaran", en: "Consent form" },
];

const PRIORITIES: { key: MessagePriority; ms: string; en: string }[] = [
  { key: "normal", ms: "Biasa", en: "Normal" },
  { key: "high", ms: "Penting", en: "Important" },
  { key: "urgent", ms: "Segera", en: "Urgent" },
];

export interface MessageFormValues {
  category: MessageCategory;
  priority: MessagePriority;
  title: string;
  body: string;
  deadline: string;
  checklistText: string;
  requiresConsent: boolean;
}

/**
 * Consent forms with responses cannot have "Perlu persetujuan" turned off —
 * the edit page passes consentLocked={true} when it detects responses.
 *
 * Create mode takes `options` (from getAnnouncementOptions): the teacher picks
 * "Pesanan Guru Kelas" (any class they lead) or "Pesanan Guru Subjek"
 * (subject → one of its assigned classes). The insert RLS policy is the
 * server-side authority — unassigned combos are rejected even if tampered.
 */
export interface CreateMessageOptions {
  classTeacherClasses: ClassOption[];
  subjects: SubjectAssignment[];
}

export function MessageForm({
  mode,
  messageId,
  initial,
  classId,
  consentLocked = false,
  options,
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
  /** Required in create mode. */
  options?: CreateMessageOptions;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const L = useL();
  const hasOptions = mode === "create" && options !== undefined;
  const canClassMessage = (options?.classTeacherClasses.length ?? 0) > 0;
  const canSubjectMessage = (options?.subjects.length ?? 0) > 0;

  type MessageKind = "kelas" | "subjek";
  const [kind, setKind] = useState<MessageKind>(
    canClassMessage ? "kelas" : "subjek",
  );
  // Class message target (guru kelas only).
  const [pickedClassId, setPickedClassId] = useState<string>(
    options?.classTeacherClasses[0]?.id ?? "",
  );
  // Subject message target: subject first, then one of its classes.
  const [pickedSubjectId, setPickedSubjectId] = useState<string>(
    options?.subjects[0]?.subjectId ?? "",
  );
  const pickedSubject = options?.subjects.find(
    (s) => s.subjectId === pickedSubjectId,
  );
  const [pickedSubjectClassId, setPickedSubjectClassId] = useState<string>(
    pickedSubject?.classes[0]?.id ?? "",
  );
  // Reset the class pick when the subject changes.
  function onSubjectChange(subjectId: string) {
    setPickedSubjectId(subjectId);
    const subject = options?.subjects.find((s) => s.subjectId === subjectId);
    setPickedSubjectClassId(subject?.classes[0]?.id ?? "");
  }

  // Effective class/subject for the insert + submission gating.
  const effectiveClassId = hasOptions
    ? kind === "kelas"
      ? pickedClassId
      : pickedSubjectClassId
    : classId;
  const effectiveSubjectId = hasOptions
    ? kind === "subjek"
      ? pickedSubjectId
      : null
    : null;
  const canSubmit =
    mode === "edit" ||
    (kind === "kelas" && !!effectiveClassId) ||
    (kind === "subjek" && !!effectiveSubjectId && !!effectiveClassId);

  const [category, setCategory] = useState<MessageCategory>(
    initial?.category ?? "Announcement",
  );
  const [priority, setPriority] = useState<MessagePriority>(
    initial?.priority ?? "normal",
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [deadline, setDeadline] = useState(initial?.deadline ?? "");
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
        setError(L("Sila log masuk.", "Please log in."));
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
          class_id: effectiveClassId,
          subject_id: effectiveSubjectId,
          sender_id: user.id,
        })
        .select("id")
        .single();

      if (msgError) {
        setError(friendlyError(msgError));
        setBusy(false);
        return;
      }

      if (requiresConsent) {
        const { error: formError } = await supabase
          .from("consent_forms")
          .insert({
            message_id: msg.id,
            title: title.trim(),
            class_id: effectiveClassId,
            created_by: user.id,
          });
        if (formError) {
          setError(
            `${L("Mesej dihantar tetapi borang gagal", "Message sent but the consent form failed")}: ${friendlyError(formError)}`,
          );
          setBusy(false);
          return;
        }
      }

      // bag_items: one row per checklist item per child in the class.
      if (checklist.length && deadline && effectiveClassId) {
        const { data: kids } = await supabase
          .from("children")
          .select("id")
          .eq("class_id", effectiveClassId);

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
              `${L("Mesej dihantar tetapi senarai beg gagal", "Message sent but the bag list failed")}: ${friendlyError(bagError)}`,
            );
            setBusy(false);
            return;
          }
        }
      }

      setBusy(false);
      router.push("/teacher/posts");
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
    });

    if (rpcError) {
      setError(friendlyError(rpcError));
      setBusy(false);
      return;
    }

    setBusy(false);
    router.push("/teacher/posts");
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-3xl border-2 border-[#ECEEF3] bg-white p-6"
    >
      {hasOptions && (canClassMessage || canSubjectMessage) && (
        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-black">{t("tMessageType")}</span>
          <div className="flex flex-wrap gap-2">
            {canClassMessage && (
              <button
                type="button"
                onClick={() => setKind("kelas")}
                aria-pressed={kind === "kelas"}
                className={`h-10 rounded-xl border-2 px-3.5 text-sm font-black ${
                  kind === "kelas"
                    ? "border-[#6D28D9] bg-[#F1EBFF] text-[#6D28D9]"
                    : "border-[#ECEEF3] bg-white text-[#374151]"
                }`}
              >
                {t("tKindClass")}
              </button>
            )}
            {canSubjectMessage && (
              <button
                type="button"
                onClick={() => setKind("subjek")}
                aria-pressed={kind === "subjek"}
                className={`h-10 rounded-xl border-2 px-3.5 text-sm font-black ${
                  kind === "subjek"
                    ? "border-[#6D28D9] bg-[#F1EBFF] text-[#6D28D9]"
                    : "border-[#ECEEF3] bg-white text-[#374151]"
                }`}
              >
                {t("tKindSubject")}
              </button>
            )}
          </div>

          {kind === "kelas" && options!.classTeacherClasses.length > 1 && (
            <label className="flex flex-col gap-1.5 text-sm font-black">
              {t("tKindClassPick")}
              <select
                value={pickedClassId}
                onChange={(e) => setPickedClassId(e.target.value)}
                className="h-12 rounded-input border-2 border-line bg-white px-3.5 text-[15px] font-bold text-[#1F2937] outline-none"
              >
                {options!.classTeacherClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {kind === "subjek" && (
            <div className="flex flex-wrap gap-3">
              <label className="flex flex-col gap-1.5 text-sm font-black">
                {t("tKindSubjectPick")}
                <select
                  value={pickedSubjectId}
                  onChange={(e) => onSubjectChange(e.target.value)}
                  className="h-12 min-w-52 rounded-input border-2 border-line bg-white px-3.5 text-[15px] font-bold text-[#1F2937] outline-none"
                >
                  {options!.subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-black">
                {t("tKindSubjectClassPick")}
                <select
                  value={pickedSubjectClassId}
                  onChange={(e) => setPickedSubjectClassId(e.target.value)}
                  className="h-12 min-w-52 rounded-input border-2 border-line bg-white px-3.5 text-[15px] font-bold text-[#1F2937] outline-none"
                >
                  {(pickedSubject?.classes ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-black">{t("tCategory")}</span>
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
              {L(c.ms, c.en)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-black">{t("tPriority")}</span>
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
              {L(p.ms, p.en)}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        {t("tTitle")}
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-12 rounded-xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        {t("tMessage")}
        <textarea
          required
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="resize-y rounded-xl border-2 border-[#E2E5EC] p-3 text-[15px] font-semibold outline-none"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        {t("tDeadline")}
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="h-12 rounded-xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[15px] font-black">
        {t("tChecklist")}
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
        {t("tRequiresConsent")}
      </label>
      {consentLocked && (
        <p className="m-0 rounded-xl bg-[#FFF7DB] p-3 text-sm font-bold text-[#8A4B08]">
          {t("tConsentLocked")}
        </p>
      )}

      {error && (
        <p className="m-0 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || (mode === "create" && !canSubmit)}
        className="h-[52px] rounded-2xl bg-[#6D28D9] text-base font-black text-white shadow-[0_5px_0_#4C1D95] disabled:opacity-40"
      >
        {busy
          ? mode === "create"
            ? t("tSending")
            : t("tSaving")
          : mode === "create"
            ? kind === "subjek"
              ? t("tSendToSubjectClass")
              : t("tSendToClass")
            : t("tSaveChanges")}
      </button>
      {mode === "create" && !canSubmit && (
        <p className="m-0 text-sm font-bold text-[#B42318]">
          {t("tNoClassWarning")}
        </p>
      )}
    </form>
  );
}
