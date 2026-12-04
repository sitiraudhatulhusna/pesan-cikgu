"use client";

import { useLanguage } from "./LanguageProvider";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-white p-1">
      <button
        onClick={() => setLanguage("ms")}
        aria-pressed={language === "ms"}
        className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${
          language === "ms"
            ? "bg-[#6D28D9] text-white"
            : "text-gray-600 hover:bg-gray-100"
        }`}
      >
        BM
      </button>

      <button
        onClick={() => setLanguage("en")}
        aria-pressed={language === "en"}
        className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${
          language === "en"
            ? "bg-[#6D28D9] text-white"
            : "text-gray-600 hover:bg-gray-100"
        }`}
      >
        EN
      </button>
    </div>
  );
}