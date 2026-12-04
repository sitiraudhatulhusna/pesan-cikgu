"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * "Ingatkan X ibu bapa" — stamps reminded_at on the message via Supabase.
 * Teachers may only update their own messages (RLS enforces it).
 */
export function RemindButton({
  messageId,
  unreadCount,
  onDone,
}: {
  messageId: string;
  unreadCount: number;
  /** Called after a successful save so the parent can update local UI. */
  onDone?: () => void;
}) {
  const supabase = createClient();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remind() {
    if (sent || busy) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase
      .from("messages")
      .update({ reminded_at: new Date().toISOString() })
      .eq("id", messageId);
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
    onDone?.();
  }

  if (error) {
    return <span className="text-xs font-black text-[#B42318]">{error}</span>;
  }

  return (
    <button
      type="button"
      onClick={remind}
      disabled={sent || busy}
      className="h-9 self-start rounded-[10px] px-3.5 text-[13px] font-black transition active:scale-[0.98]"
      style={
        sent
          ? { background: "#E2F7EA", color: "#047857", border: "2px solid #A7E3C3" }
          : { background: "#1F2937", color: "#fff", border: "2px solid #1F2937" }
      }
    >
      {sent
        ? "Peringatan dihantar"
        : busy
          ? "…"
          : `Ingatkan ${unreadCount} ibu bapa`}
    </button>
  );
}
