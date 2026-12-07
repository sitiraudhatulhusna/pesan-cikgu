"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * /join?code=XXXXXX — share entry point.
 * Opens the auth modal (landing) when logged out; after login the class
 * code is stored and pre-filled in the parent's join form (/parent/children).
 */
function JoinInner() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const [status, setStatus] = useState<"checking" | "guest" | "parent">("checking");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once on mount
    setCode(code);
    if (code) {
      // Persist for the join form on /parent/children to pick up.
      sessionStorage.setItem("pc-join-code", code);
    }
    async function check() {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setStatus("guest");
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      setStatus(profile?.role === "parent" ? "parent" : "guest");
    }
    check();
  }, [code]);

  useEffect(() => {
    if (status !== "parent") return;
    // Logged-in parent: go straight to the join form.
    router.replace(code ? `/parent/children?kod=${code}` : "/parent/children");
  }, [status, code, router]);

  if (status === "parent") {
    return <p className="p-6 text-sm font-bold text-[#5B6475]">Sedang membuka borang…</p>;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-heading m-0 text-3xl font-black">Sertai kelas</h1>
      {code ? (
        <p className="m-0 text-sm font-bold text-[#5B6475]">
          Kod kelas anda: <strong className="tracking-widest">{code}</strong>
        </p>
      ) : null}
      <p className="m-0 max-w-sm text-sm font-bold text-[#5B6475]">
        Log masuk atau daftar sebagai ibu bapa untuk sertai kelas dengan kod ini.
      </p>
      {status === "guest" && (
        <a
          href={code ? `/?mode=signup&role=parent&kod=${code}` : "/?mode=signup&role=parent"}
          className="flex h-12 items-center rounded-2xl bg-[#6D28D9] px-6 text-[15px] font-black text-white shadow-[0_5px_0_#4C1D95]"
        >
          Daftar / Log masuk
        </a>
      )}
      {status === "checking" && (
        <p className="text-sm font-bold text-[#5B6475]">Sedang memuat…</p>
      )}
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm font-bold text-[#5B6475]">Sedang memuat…</p>}>
      <JoinInner />
    </Suspense>
  );
}
