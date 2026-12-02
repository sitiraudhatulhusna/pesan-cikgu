"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { bm, type Dict } from "./bm";
import { en } from "./en";

export type Lang = "bm" | "en";

const LANG_KEY = "pc-lang";

const dicts: Record<Lang, Dict> = { bm, en };

interface LangCtx {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  toggle: () => void;
}

const Ctx = createContext<LangCtx>({
  lang: "bm",
  t: bm,
  setLang: () => {},
  toggle: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bm");

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(LANG_KEY, l);
    document.documentElement.lang = l === "bm" ? "ms" : "en";
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(LANG_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    if (saved === "en" || saved === "bm") setLang(saved);
  }, [setLang]);

  const toggle = useCallback(
    () => setLang(lang === "bm" ? "en" : "bm"),
    [lang, setLang],
  );

  return (
    <Ctx.Provider value={{ lang, t: dicts[lang], setLang, toggle }}>
      {children}
    </Ctx.Provider>
  );
}

export function useLang() {
  return useContext(Ctx);
}
