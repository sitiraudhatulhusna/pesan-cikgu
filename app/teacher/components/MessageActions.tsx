"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * "⋯" menu on a teacher's own message card: Edit → /teacher/posts/[id]/edit,
 * Padam → confirmation modal → soft delete via delete_my_message().
 * Also used by the admin portal for school-wide notices.
 * The list refreshes via router.refresh() after a successful action.
 */

interface Props {
  messageId: string;
  /** Delete impact for the confirmation modal (reads, consent responses). */
  impact?: { reads: number; form_responses: number } | null;
  /** Admin variant posts to school-wide notices; label tweaks only. */
  className?: string;
}

export function MessageActions({ messageId, impact, className = "" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  // Close the menu on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Delete impact for the confirmation modal: use the prop when provided,
  // otherwise fetch it via the message_delete_impact() helper (admin path).
  const [impactState, setImpactState] = useState<Props["impact"]>(impact ?? null);

  const openConfirm = useCallback(async () => {
    setOpen(false);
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
    router.refresh();
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Tindakan pesanan"
        className="flex h-9 w-9 items-center justify-center rounded-full text-xl font-black text-[#5B6475] hover:bg-[#F1F2F6]"
      >
        ⋯
      </button>

      {open && (
        <div
          role="menu"
          className="animate-pop-in absolute right-0 top-10 z-30 w-40 rounded-2xl border-2 border-[#ECEEF3] bg-white py-1.5 shadow-lg"
        >
          <a
            role="menuitem"
            href={`/teacher/posts/${messageId}/edit`}
            className="block px-4 py-2 text-[14px] font-extrabold text-[#1F2937] hover:bg-[#F8F9FB]"
          >
            Edit
          </a>
          <button
            role="menuitem"
            onClick={openConfirm}
            className="block w-full px-4 py-2 text-left text-[14px] font-extrabold text-[#B42318] hover:bg-[#FFF5F3]"
          >
            Padam
          </button>
        </div>
      )}

      {/* Confirmation modal */}
      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirming(false);
          }}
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
          className="animate-pop-in fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#1F2937] px-6 py-3 font-bold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
