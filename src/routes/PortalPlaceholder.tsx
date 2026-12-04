"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { useAuth, portalPath } from "@/services/AuthProvider";
import type { Role } from "@/services/auth";

/**
 * Placeholder portal page. Guards: unauthenticated → /login,
 * wrong role → the user's own portal. Teammates will replace this.
 */
export function PortalPlaceholder({ role }: { role: Role }) {
  const { t } = useLang();
  const { session, ready, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login");
    else if (session.role !== role)
      router.replace(portalPath(session.role));
  }, [ready, session, role, router]);

  if (!ready || !session || session.role !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft font-bold text-muted">
        {t.loading}
      </div>
    );
  }

  const title =
    role === "parent"
      ? t.portalParent
      : role === "teacher"
        ? t.portalTeacher
        : t.portalAdmin;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-soft px-4 text-center">
      <div className="animate-pop-in rounded-big bg-white p-12 shadow-sm">
        <h1 className="font-heading text-3xl">{title}</h1>
        <p className="mt-3 font-semibold text-muted">
          {t.portalLoggedIn}: <strong>{session.name}</strong> ({session.email})
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            href="/"
            className="rounded-pill border-2 border-line px-6 py-3 font-extrabold text-ink hover:bg-soft"
          >
            {t.backHome}
          </Link>
          <button
            onClick={() => {
              logout();
              router.replace("/");
            }}
            className="btn-chunky rounded-pill bg-btn px-6 py-3 font-extrabold text-white"
            style={{ boxShadow: "0 5px 0 #1a47b0" }}
          >
            {t.logout}
          </button>
        </div>
      </div>
    </div>
  );
}
