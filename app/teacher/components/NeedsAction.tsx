"use client";

import { useState } from "react";
import type { NeedsActionItem } from "@/lib/teacher/types";
import { RemindButton } from "./RemindButton";

export function NeedsAction({ items }: { items: NeedsActionItem[] }) {
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  function remind(item: NeedsActionItem) {
    setSent((prev) => new Set(prev).add(item.postId));
    setToast(`Peringatan dihantar kepada ${item.unreadCount} ibu bapa`);
    setTimeout(() => setToast(null), 2600);
  }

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

      {items.map((item) => (
        <div
          key={item.postId}
          className="flex flex-col gap-2 rounded-2xl bg-white p-3"
        >
          <span className="text-sm font-black">{item.title}</span>
          <span className="text-[13px] font-extrabold text-[#8A4B08]">
            {item.unreadCount} ibu bapa belum baca
          </span>
          {sent.has(item.postId) ? (
            <button
              type="button"
              disabled
              className="h-9 self-start rounded-[10px] px-3.5 text-[13px] font-black"
              style={{ background: "#E2F7EA", color: "#047857", border: "2px solid #A7E3C3" }}
            >
              Peringatan dihantar
            </button>
          ) : (
            <RemindButton
              messageId={item.postId}
              unreadCount={item.unreadCount}
              onDone={() => remind(item)}
            />
          )}
        </div>
      ))}

      {toast && (
        <div
          role="status"
          className="tp-in rounded-2xl bg-[#1F2937] px-4 py-3 text-sm font-extrabold text-white"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
