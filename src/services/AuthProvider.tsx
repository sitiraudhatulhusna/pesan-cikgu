"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { auth, type Session } from "./auth";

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

  useEffect(() => {
    const saved = auth.getSession();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    if (saved) setSession(saved);
    setReady(true);
  }, []);

  const refresh = useCallback(() => setSession(auth.getSession()), []);
  const logout = useCallback(() => {
    auth.logout();
    setSession(null);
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

/** Route the session to its portal path. */
export function portalPath(role: Session["role"]): string {
  return role === "parent" ? "/parent" : role === "teacher" ? "/teacher" : "/admin";
}
