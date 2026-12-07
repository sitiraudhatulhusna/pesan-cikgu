"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";

/**
 * Edit + Padam actions for a message the teacher sent (or admin owns).
 * Two icon buttons (≥44×44px touch targets); Padam opens a confirmation
 * modal that sits above everything, closes on Batal / Escape / overlay
 * click and returns focus to the trash button.
 * The list refreshes via router.refresh() after a successful delete.
 */

interface Props {
  messageId: string;
  /** Where the edit pencil navigates. Defaults to the teacher edit page. */
  editHref?: string;
  /** Called after a successful soft delete (e.g. to update local list state). */
  onDeleted?: () => void;
  /** Delete impact for the confirmation modal (reads, consent responses).
   *  Fetched lazily via message_delete_impact() when not provided. */
  impact?: { reads: number; form_responses: number } | null;
  className?: string;
}

export function MessageActions({
  messageId,
  impact,
  className = "",
  editHref,
  onDeleted,
}: Props) {
  const router = useRouter();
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
      setError(rpcError.message);
      return;
    }
    setConfirming(false);
    showToast("Pesanan dipadam");
    onDeleted?.();
    router.refresh();
  };

  return (
    <>
      <div className={className}>
        {/* Desktop: stacked with the read progress; phones: row, right-aligned. */}
        <div className="flex flex-row justify-end gap-1.5 sm:flex-col sm:items-end">
          <a
            href={editHref ?? `/teacher/posts/${messageId}/edit`}
            aria-label="Edit pesanan"
            title="Edit"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-2xl border-2 border-[#ECEEF3] bg-white text-[#5B6475] hover:border-[#6D28D9] hover:bg-[#F1EBFF] hover:text-[#6D28D9]"
          >
            <Icon name="edit" size={20} />
          </a>
          <button
            ref={trashRef}
            onClick={openConfirm}
            aria-label="Padam pesanan"
            title="Padam"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-2xl border-2 border-[#ECEEF3] bg-white text-[#5B6475] hover:border-[#B42318] hover:bg-[#FFE4DE] hover:text-[#B42318]"
          >
            <Icon name="trash" size={20} />
          </button>
        </div>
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
              Padam pesanan ini?
            </h3>
            <p className="mt-2 text-[15px] font-semibold leading-[1.55] text-[#374151]">
              Ibu bapa tidak akan melihatnya lagi.
            </p>
            {impactState && (
              <p className="mt-3 rounded-2xl bg-[#F8F9FB] p-3 text-sm font-bold text-[#5B6475]">
                {impactState.reads} ibu bapa sudah membaca
                {impactState.form_responses > 0
                  ? ` · ${impactState.form_responses} borang telah dijawab`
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
                Batal
              </button>
              <button
                onClick={onDelete}
                disabled={busy}
                className="h-[46px] rounded-2xl bg-[#D92D20] px-[18px] text-[15px] font-black text-white shadow-[0_4px_0_#A11B12] active:scale-[0.98] disabled:opacity-50"
              >
                {busy ? "Memadam…" : "Ya, padam"}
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
