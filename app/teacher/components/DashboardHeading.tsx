"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/** Dashboard page heading: date line + "Papan pemuka" / "Dashboard". */
export function DashboardHeading() {
  const { t } = useLanguage();
  return (
    <div>
      <div className="text-sm font-extrabold text-[#5B6475]">
        {t("tDashboardDate")}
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
