"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { LATEST_NOTICES } from "@/lib/mock-admin";
import type { Message, NoticeKind, SchoolNotice } from "@/lib/types";

interface NoticesContextValue {
  // School-wide notices, newest first (max 4 are shown on the dashboard).
  notices: SchoolNotice[];
  addNotice: (n: Message) => void;
}

const NoticesContext = createContext<NoticesContextValue | null>(null);

export function NoticesProvider({ children }: { children: ReactNode }) {
  const [extra, setExtra] = useState<SchoolNotice[]>([]);

  const value = useMemo<NoticesContextValue>(
    () => ({
      notices: [...extra, ...LATEST_NOTICES].slice(0, 4),
      addNotice: (m) =>
        setExtra((prev) => [
          {
            id: m.id,
            kind: m.kind as NoticeKind,
            title: m.title,
            meta: "Baru sahaja · menghantar…",
          },
          ...prev,
        ]),
    }),
    [extra]
  );

  return <NoticesContext.Provider value={value}>{children}</NoticesContext.Provider>;
}

export function useNotices() {
  const ctx = useContext(NoticesContext);
  if (!ctx) throw new Error("useNotices must be used inside <NoticesProvider>");
  return ctx;
}
