"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/**
 * Client heading for Pesanan Saya (page body is a server component):
 * translated title, subtitle and total count.
 */
export function PostsHeading({ total }: { total: number }) {
  const { t } = useLanguage();

  return (
    <>
      <div>
        <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
          {t("tMyPosts")}
        </h1>
        <p className="mt-1.5 max-w-xl text-[15px] font-bold text-[#5B6475]">
          {t("tMyPostsSub")}
        </p>
      </div>

      <p className="text-sm font-extrabold text-[#5B6475]">
        {t("tTotalPosts")} <span className="text-[#6D28D9]">{total}</span>
      </p>
    </>
  );
}
