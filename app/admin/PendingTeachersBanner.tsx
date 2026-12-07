"use client";

import Link from "next/link";
import { useL } from "@/lib/i18n/useL";

/** Shown on every admin page while teacher sign-ups wait for approval. */
export function PendingTeachersBanner({ count }: { count: number }) {
  const L = useL();
  if (count <= 0) return null;
  return (
    <Link
      href="/admin/cikgu"
      className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm font-extrabold text-[#8A4B08]"
    >
      <span>
        ⏳{" "}
        {L(
          `${count} akaun cikgu menunggu pengesahan`,
          `${count} teacher ${count === 1 ? "account" : "accounts"} waiting for approval`,
        )}
      </span>
      <span className="underline">{L("Semak →", "Review →")}</span>
    </Link>
  );
}
