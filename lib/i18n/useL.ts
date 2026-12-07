"use client";

import { useLanguage } from "./LanguageProvider";

/**
 * Inline bilingual text for short UI strings: `const L = useL(); L("Simpan", "Save")`.
 * Follows the BM / EN switch like t().
 */
export function useL() {
  const { language } = useLanguage();
  return (ms: string, en: string) => (language === "en" ? en : ms);
}
