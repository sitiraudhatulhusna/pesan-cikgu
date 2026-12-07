"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Role } from "@/services/auth";
import { AuthModal, type AuthMode } from "@/components/auth/AuthModal";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/lib/i18n/LanguageProvider";
import {
  CtaBand,
  Features,
  Footer,
  ForWho,
  Header,
  Hero,
  HowItWorks,
  Problems,
} from "@/components/landing/sections";

/** Parses ?mode=login|daftar&role=parent|teacher from the URL (for /login and /daftar). */
export function useAuthModalFromUrl(): {
  mode: AuthMode;
  role: Role | null;
  open: boolean;
  setAuth: (mode: AuthMode, role: Role | null) => void;
  close: () => void;
  switchMode: (mode: AuthMode, role: Role | null) => void;
} {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("signup");
  const [role, setRole] = useState<Role | null>(null);

  const setAuth = useCallback(
    (m: AuthMode, r: Role | null) => {
      setMode(m);
      setRole(r);
      setOpen(true);
    },
    [],
  );

  // auto-open when ?mode= is present (from /login or /daftar)
  const urlMode = searchParams?.get("mode");
  const urlRole = searchParams?.get("role");
  const autoOpened = useRef(false);
  useEffect(() => {
    if (!autoOpened.current && (urlMode === "login" || urlMode === "daftar")) {
      autoOpened.current = true;
      setAuth(urlMode === "login" ? "login" : "signup", (urlRole as Role) ?? null);
    }
  }, [urlMode, urlRole, setAuth]);

  return {
    mode,
    role,
    open,
    setAuth,
    close: () => setOpen(false),
    switchMode: (m, r) => {
      setMode(m);
      setRole(r);
    },
  };
}

/**
 * Banner shown when the portal gate sends an unapproved teacher back here
 * (/?pengesahan=menunggu|ditolak). Also signs that session out so the
 * header does not keep offering the portal.
 */
function ApprovalBanner() {
  const searchParams = useSearchParams();
  const { lang } = useLang();
  const state = searchParams?.get("pengesahan");
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (state !== "menunggu" && state !== "ditolak") return;
    void createClient().auth.signOut();
  }, [state]);

  if (hidden || (state !== "menunggu" && state !== "ditolak")) return null;
  const rejected = state === "ditolak";
  const text = rejected
    ? lang === "ms"
      ? "Akaun cikgu anda tidak diluluskan oleh admin sekolah. Sila hubungi pentadbir sekolah."
      : "Your teacher account was not approved by the school admin. Please contact your school."
    : lang === "ms"
      ? "Akaun cikgu anda masih dalam proses pengesahan oleh admin sekolah. Anda boleh log masuk selepas akaun diluluskan."
      : "Your teacher account is still being verified by the school admin. You can log in once it is approved.";

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 px-5 py-3 text-sm font-bold ${
        rejected ? "bg-[#FFF5F4] text-[#B42318]" : "bg-[#FFF7DB] text-[#8A4B08]"
      }`}
    >
      <span>
        {rejected ? "✕ " : "⏳ "}
        {text}
      </span>
      <button
        type="button"
        onClick={() => setHidden(true)}
        aria-label={lang === "ms" ? "Tutup" : "Close"}
        className="font-black"
      >
        ×
      </button>
    </div>
  );
}

export function LandingPage() {
  const modal = useAuthModalFromUrl();
  const onAuth = modal.setAuth;

  return (
    <>
      <ApprovalBanner />
      <Header onAuth={onAuth} />
      <main>
        <Hero onAuth={onAuth} />
        <Problems />
        <Features />
        <HowItWorks />
        <ForWho onAuth={onAuth} />
        <CtaBand onAuth={onAuth} />
      </main>
      <Footer />
      {modal.open && (
        <AuthModal
          mode={modal.mode}
          role={modal.role}
          onClose={modal.close}
          onSwitchMode={modal.switchMode}
        />
      )}
    </>
  );
}
