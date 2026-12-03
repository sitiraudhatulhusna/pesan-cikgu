"use client";

import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    window.location.href = "/admin";
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FBFCFE] p-6">
      <form
        onSubmit={submit}
        className="flex w-full max-w-[380px] flex-col gap-4 rounded-3xl border-2 border-[#ECEEF3] bg-white p-7"
      >
        <h1 className="m-0 font-heading text-2xl font-black">Log masuk</h1>
        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          E-mel
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[15px] font-black">
          Kata laluan
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] px-3.5 text-base font-bold outline-none"
          />
        </label>
        {error && <p className="m-0 text-sm font-bold text-[#B42318]">{error}</p>}
        <button
          disabled={busy}
          className="h-[50px] rounded-2xl bg-[#2563EB] text-[15px] font-black text-white shadow-[0_5px_0_#1A47B0] disabled:opacity-50"
        >
          {busy ? "…" : "Log masuk"}
        </button>
      </form>
    </div>
  );
}
