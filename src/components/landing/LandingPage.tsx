"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Role } from "@/services/auth";
import { AuthModal, type AuthMode } from "@/components/auth/AuthModal";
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

export function LandingPage() {
  const modal = useAuthModalFromUrl();
  const onAuth = modal.setAuth;

  return (
    <>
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
