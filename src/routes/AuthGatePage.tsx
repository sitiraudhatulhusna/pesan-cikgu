"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/i18n/LanguageProvider";
import { useAuth, portalPath } from "@/services/AuthProvider";
import { AuthModal } from "@/components/auth/AuthModal";
import { Logo } from "@/components/landing/sections";

/**
 * /login and /daftar render the landing backdrop with the auth modal open.
 * If the user is already logged in they are redirected to their portal.
 */
export function AuthGatePage({ mode }: { mode: "login" | "signup" }) {
  const { t } = useLang();
  const { session, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && session) router.replace(portalPath(session.role));
  }, [ready, session, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-soft">
      <Logo className="scale-125" />
      <p className="mt-4 font-bold text-muted">{t.loading}</p>
      <AuthModal
        mode={mode}
        role={null}
        onClose={() => router.push("/")}
        onSwitchMode={() => {}}
      />
    </div>
  );
}
