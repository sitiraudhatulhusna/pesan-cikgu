"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { friendlyError } from "@/lib/errors";

/**
 * Edit + Padam actions for a message the teacher sent (or admin owns).
 * Two icon buttons (≥44×44px touch targets); Padam opens a confirmation
 * modal that sits above everything, closes on Batal / Escape / overlay
 * click and returns focus to the trash button.
 * The list refreshes via router.refresh() after a successful delete.
 */

interface Props {
  messageId: string;
  /** Delete impact for the confirmation modal (reads, consent responses).
   *  Fetched lazily via message_delete_impact() when not provided. */
  impact?: { reads: number; form_responses: number } | null;
  className?: string;
}

export function MessageActions({ messageId, impact, className = "" }: Props) {
  const router = useRouter();
  const { t } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const trashRef = useRef<HTMLButtonElement>(null);
  const [impactState, setImpactState] = useState<Props["impact"]>(impact ?? null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  const openConfirm = useCallback(async () => {
    setConfirming(true);
    if (!impact) {
      const supabase = createClient();
      const { data } = await supabase.rpc("message_delete_impact", {
        p_message_id: messageId,
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setImpactState({
          reads: Number(row.reads ?? 0),
          form_responses: Number(row.form_responses ?? 0),
        });
      }
    }
  }, [impact, messageId]);

  // Modal behaviour: Escape closes; focus returns to the trash button.
  useEffect(() => {
    if (!confirming) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setConfirming(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [confirming, busy]);

  useEffect(() => {
    if (confirming) return;
    trashRef.current?.focus();
  }, [confirming]);

  const onDelete = async () => {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("delete_my_message", {
      p_message_id: messageId,
    });
    setBusy(false);
    if (rpcError) {
      setError(friendlyError(rpcError));
      return;
    }
    setConfirming(false);
    showToast(t("tDeletedToast"));
    router.refresh();
  };

  return (
    <>
      {/* One horizontal row with 8px gap. Visual size 36px (radius 10, thin
          grey border, 16px grey icon); the touch area is 44px via the outer
          hit target, which also satisfies the phone requirement. Trash
          turns red on hover. */}
      <div
        className={`flex flex-row items-center justify-end gap-2 ${className}`}
      >
        <a
          href={`/teacher/posts/${messageId}/edit`}
          aria-label={t("tEditAria")}
          title={t("tEditTooltip")}
          className="group flex h-11 w-11 items-center justify-center rounded-[10px]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E5EC] bg-white text-[#9CA3AF] transition group-hover:border-[#6D28D9] group-hover:text-[#6D28D9]">
            <Icon name="edit" size={16} />
          </span>
        </a>
        <button
          ref={trashRef}
          onClick={openConfirm}
          aria-label={t("tDeleteAria")}
          title={t("tDeleteTooltip")}
          className="group flex h-11 w-11 items-center justify-center rounded-[10px]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E5EC] bg-white text-[#9CA3AF] transition group-hover:border-[#B42318] group-hover:bg-[#FFF5F3] group-hover:text-[#B42318]">
            <Icon name="trash" size={16} />
          </span>
        </button>
      </div>

      {/* Confirmation modal — the only thing on top (z-[100], dark overlay). */}
      {confirming && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirming(false);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            className="animate-pop-in w-full max-w-md rounded-t-big bg-white p-6 sm:rounded-big"
          >
            <h3
              id="delete-confirm-title"
              className="font-heading text-xl font-black text-[#1F2937]"
            >
              {t("tDeleteTitle")}
            </h3>
            <p className="mt-2 text-[15px] font-semibold leading-[1.55] text-[#374151]">
              {t("tDeleteText")}
            </p>
            {impactState && (
              <p className="mt-3 rounded-2xl bg-[#F8F9FB] p-3 text-sm font-bold text-[#5B6475]">
                {t("tDeleteImpact").replace("{n}", String(impactState.reads))}
                {impactState.form_responses > 0
                  ? " · " + t("tDeleteForms").replace("{n}", String(impactState.form_responses))
                  : ""}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm font-bold text-[#B42318]">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <button
                onClick={() => setConfirming(false)}
                disabled={busy}
                className="h-[46px] rounded-2xl border-2 border-[#E2E5EC] bg-white px-[18px] text-[15px] font-black text-[#1F2937] disabled:opacity-50"
              >
                {t("tCancel")}
              </button>
              <button
                onClick={onDelete}
                disabled={busy}
                className="h-[46px] rounded-2xl bg-[#D92D20] px-[18px] text-[15px] font-black text-white shadow-[0_4px_0_#A11B12] active:scale-[0.98] disabled:opacity-50"
              >
                {busy ? t("tDeleting") : t("tYesDelete")}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="animate-pop-in fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-full bg-[#1F2937] px-6 py-3 font-bold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}
