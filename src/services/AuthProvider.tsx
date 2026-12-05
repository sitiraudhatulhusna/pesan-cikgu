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
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  // Serialized load queue. onAuthStateChange callbacks must not call auth
  // methods (getUser) synchronously — doing so deadlocks Supabase's storage
  // lock and the session cookie gets written truncated (access_token only,
  // no refresh_token/user). Queue events and load outside the callback.
  const pendingRef = useRef(0);
  const runningRef = useRef(false);

  const runLoad = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      // Drain all queued triggers with one load; new events re-queue.
      while (pendingRef.current > 0) {
        pendingRef.current = 0;
        const supabase =
          supabaseRef.current ?? (supabaseRef.current = createClient());
        const {
          data: { user },
        } = await supabase.auth.getUser();
        console.log(
          `[AUTH-DEBUG][AuthProvider] getUser → ${user ? `id=${user.id} email=${user.email}` : "null"}`,
        );
        if (!user) {
          setSession(null);
          setReady(true);
          console.log("[AUTH-DEBUG][AuthProvider] ready=true (no user)");
          continue;
        }
        // Role comes from the profiles row (server-side source of truth).
        // No fallback default: while the profile is unknown we stay !ready
        // so client code doesn't redirect based on a guessed role.
        let profile: { role: string; full_name: string } | null = null;
        // Up to 3 tries — the handle_new_user trigger may still be committing
        // right after sign-up.
        for (let attempt = 0; attempt < 3 && !profile; attempt++) {
          const { data } = await supabase
            .from("profiles")
            .select("role, full_name")
            .eq("id", user.id)
            .single();
          if (data) {
            profile = data;
          } else {
            await new Promise((r) => setTimeout(r, 800));
          }
        }

        if (profile) {
          setSession({
            userId: user.id,
            email: user.email ?? "",
            name: profile.full_name ?? "",
            role: profile.role as Role,
          });
          console.log(
            `[AUTH-DEBUG][AuthProvider] session set: role=${profile.role} full_name=${JSON.stringify(profile.full_name)}`,
          );
        } else {
          setSession(null);
          console.log(
            `[AUTH-DEBUG][AuthProvider] session NOT set: profiles row missing after 3 tries (id=${user.id})`,
          );
        }
        setReady(true);
        console.log("[AUTH-DEBUG][AuthProvider] ready=true (session resolved)");
      }
    } finally {
      runningRef.current = false;
    }
  }, []);

  const queueLoad = useCallback(() => {
    pendingRef.current += 1;
    void runLoad();
  }, [runLoad]);

  useEffect(() => {
    const supabase = createClient();
    supabaseRef.current = supabase;
    queueLoad();
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // Do NOT await/call auth methods here. Schedule the load.
      console.log(
        `[AUTH-DEBUG][AuthProvider] onAuthStateChange: ${event} session=${s ? `user=${s.user?.email}` : "null"}`,
      );
      setTimeout(queueLoad, 0);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = useCallback(() => {
    queueLoad();
  }, [queueLoad]);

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
