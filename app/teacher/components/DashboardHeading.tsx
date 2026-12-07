"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/** Dashboard page heading: date line + "Papan pemuka" / "Dashboard". */
export function DashboardHeading() {
  const { t, language } = useLanguage();
  // Today's date in Malaysia time, in the selected language.
  const today = new Intl.DateTimeFormat(language === "en" ? "en-GB" : "ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  return (
    <div>
      <div className="text-sm font-extrabold text-[#5B6475]" suppressHydrationWarning>
        {today}
      </div>
      <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
        {t("tDashboard")}
      </h1>
    </div>
  );
}

/** "Pesanan saya" / "My messages" section heading. */
export function MyPostsHeading() {
  const { t } = useLanguage();
  return <>{t("tMyPosts")}</>;
}
