"use client";

import { useState } from "react";
import { signOut } from "@/services/auth";
import { useL } from "@/lib/i18n/useL";

/** Shared logout button: signs out via Supabase and returns to the landing page. */
export function LogoutButton({
  className,
  label,
}: {
  className?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const L = useL();

  return (
    <button
      onClick={async () => {
        setBusy(true);
        await signOut();
        window.location.href = "/";
      }}
      disabled={busy}
      className={className}
    >
      {busy ? "…" : (label ?? L("Log keluar ›", "Log out ›"))}
    </button>
  );
}
