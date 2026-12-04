"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import type { Role, Session } from "./session";

interface AuthCtx {
  session: Session | null;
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
  const supabase = createClient();

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSession(null);
      setReady(true);
      return;
    }
    // Role comes from the profiles row (server-side source of truth).
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .single();

    setSession({
      userId: user.id,
      email: user.email ?? "",
      name: profile?.full_name ?? "",
      role: (profile?.role as Role | undefined) ?? "parent",
    });
    setReady(true);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async session load; setState happens in a promise callback
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      load();
    });
    return () => sub.subscription.unsubscribe();
  }, [load, supabase]);

  const refresh = useCallback(() => {
    load();
  }, [load]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
  }, [supabase]);

  return (
    <Ctx.Provider value={{ session, ready, refresh, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}

/** Route the session to its portal path. */
export function portalPath(role: Session["role"]): string {
  return role === "parent" ? "/parent" : role === "teacher" ? "/teacher" : "/admin";
}
