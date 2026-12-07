"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Message, SchoolNotice } from "@/lib/types";

interface NoticesContextValue {
  // School-wide notices sent this session, newest first.
  notices: SchoolNotice[];
  addNotice: (n: Message) => void;
}

const NoticesContext = createContext<NoticesContextValue | null>(null);

export function NoticesProvider({ children }: { children: ReactNode }) {
  const [extra, setExtra] = useState<SchoolNotice[]>([]);

  const value = useMemo<NoticesContextValue>(
    () => ({
      notices: extra,
      addNotice: (m) =>
        setExtra((prev) => [
          {
            id: m.id,
            category: m.category,
            title: m.title,
            meta: "Baru sahaja",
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
