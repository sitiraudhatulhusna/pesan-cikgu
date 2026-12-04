"use client";

import { useCallback, useRef, useState } from "react";
import type { NeedsActionItem } from "@/lib/teacher/types";

interface ReminderState {
  /** Post ids the teacher has already nudged this session. */
  sent: Set<string>;
  /** Current toast message, cleared after a short delay. */
  toast: string | null;
}

export function NeedsAction({ items }: { items: NeedsActionItem[] }) {
  const [state, setState] = useState<ReminderState>({
    sent: new Set(),
    toast: null,
  });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const remind = useCallback((item: NeedsActionItem) => {
    setState((prev) => {
      if (prev.sent.has(item.postId)) return prev;
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        setState((p) => ({ ...p, toast: null }));
      }, 2600);
      return {
        sent: new Set(prev.sent).add(item.postId),
        toast: `Peringatan dihantar kepada ${item.unreadCount} ibu bapa`,
      };
    });
  }, []);

  return (
    <div className="flex flex-col gap-3 rounded-[26px] bg-[#FFF7DB] p-4.5">
      <h3 className="tp-heading m-0 text-[21px] font-extrabold text-[#3B2A00]">
        Perlu tindakan
      </h3>

      {items.length === 0 && (
        <p className="m-0 text-sm font-bold text-[#8A4B08]">
          Tiada ibu bapa yang belum membaca pesanan. Syabas!
        </p>
      )}

      {items.map((item) => {
        const sent = state.sent.has(item.postId);
        return (
          <div
            key={item.postId}
            className="flex flex-col gap-2 rounded-2xl bg-white p-3"
          >
            <span className="text-sm font-black">{item.title}</span>
            <span className="text-[13px] font-extrabold text-[#8A4B08]">
              {item.unreadCount} ibu bapa belum baca
            </span>
            <button
              type="button"
              onClick={() => remind(item)}
              disabled={sent}
              aria-disabled={sent}
              className="h-9 self-start rounded-[10px] px-3.5 text-[13px] font-black"
              style={
                sent
                  ? {
                      background: "#E2F7EA",
                      color: "#047857",
                      border: "2px solid #A7E3C3",
                    }
                  : {
                      background: "#1F2937",
                      color: "#fff",
                      border: "2px solid #1F2937",
                    }
              }
            >
              {sent ? "Peringatan dihantar" : "Ingatkan sekarang"}
            </button>
          </div>
        );
      })}

      {state.toast && (
        <div
          role="status"
          className="tp-in rounded-2xl bg-[#1F2937] px-4 py-3 text-sm font-extrabold text-white"
        >
          {state.toast}
        </div>
      )}
    </div>
  );
}
