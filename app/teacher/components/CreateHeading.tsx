"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/** Heading for the create page; client-rendered to follow the language. */
export function CreateHeading({ className }: { className: string | null }) {
  const { t } = useLanguage();
  return (
    <div>
      <div className="text-sm font-extrabold text-[#5B6475]">
        {className ? `${t("tClassLabel")} ${className}` : t("tNoClass")}
      </div>
      <h1 className="tp-heading m-0 text-3xl font-extrabold">{t("tCreate")}</h1>
    </div>
  );
}
