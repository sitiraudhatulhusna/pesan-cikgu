"use client";

import { useState } from "react";
import { signOut } from "@/services/auth";

/** Shared logout button: signs out via Supabase and returns to the landing page. */
export function LogoutButton({
  className,
  label = "Log keluar ›",
}: {
  className?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);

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
      {busy ? "…" : label}
    </button>
  );
}
