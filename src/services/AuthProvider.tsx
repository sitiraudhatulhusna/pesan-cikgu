"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import type { Role, Session } from "./session";

interface AuthCtx {
  /** Supabase session + profiles.role; null until loaded or signed out. */
  session: Session | null;
  /** true once the session AND profile have been resolved (no redirects before this). */
  ready: boolean;
  refresh: () => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>({
  session: null,
  ready: false,
  refresh: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const loadingRef = useRef(false);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);

  const load = useCallback(async () => {
    // Don't run concurrently with an in-flight load (onAuthStateChange fires
    // immediately after INITIAL_SESSION otherwise).
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const supabase =
        supabaseRef.current ?? (supabaseRef.current = createClient());
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setSession(null);
        setReady(true);
        return;
      }
      // Role comes from the profiles row (server-side source of truth).
      // No fallback default: while the profile is unknown we stay !ready
      // so client code doesn't redirect based on a guessed role.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, full_name")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        // Retry once — the handle_new_user trigger may still be committing.
        await new Promise((r) => setTimeout(r, 800));
        const retry = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", user.id)
          .single();
        if (retry.data) {
          setSession({
            userId: user.id,
            email: user.email ?? "",
            name: retry.data.full_name ?? "",
            role: retry.data.role as Role,
          });
        } else {
          setSession(null);
        }
        setReady(true);
        return;
      }

      setSession({
        userId: user.id,
        email: user.email ?? "",
        name: profile.full_name ?? "",
        role: profile.role as Role,
      });
      setReady(true);
    } finally {
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabaseRef.current = supabase;
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      load();
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = useCallback(() => {
    load();
  }, [load]);

  const logout = useCallback(async () => {
    const supabase =
      supabaseRef.current ?? (supabaseRef.current = createClient());
    await supabase.auth.signOut();
    setSession(null);
    setReady(true);
  }, []);

  return (
    <Ctx.Provider value={{ session, ready, refresh, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}

/** Route the session to its portal path. Single source of truth: profiles.role. */
export function portalPath(role: Session["role"]): string {
  return role === "parent" ? "/parent" : role === "teacher" ? "/teacher" : "/admin";
}
