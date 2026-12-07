"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/**
 * Client body of the hero banner: translated line + stat labels.
 * Teacher data is fetched server-side and passed in.
 */
export function HeroBody({
  teacher,
  avgRead,
  postsLength,
  pendingParents,
}: {
  teacher: { className: string; school: string };
  avgRead: number;
  postsLength: number;
  pendingParents: number;
}) {
  const { t } = useLanguage();

  const heroLine =
    avgRead >= 80
      ? t("tHeroGreat").replace("{cls}", teacher.className)
      : t("tHeroRemind");

  return (
    <>
      <div className="relative max-w-[460px] flex-[1_1_320px]">
        <div className="text-sm font-black text-[#EDE4FF]">
          {t("tClassTeacherOf")} {teacher.className} · {teacher.school}
        </div>
        <h2 className="tp-heading mt-1 text-3xl font-extrabold leading-[1.08] md:text-4xl">
          {heroLine}
        </h2>
      </div>

      <div className="relative mr-0 flex flex-wrap gap-3 md:mr-20">
        <div className="min-w-30 rounded-[20px] bg-white/15 px-4.5 py-3.5">
          <div className="tp-heading text-3xl font-extrabold leading-none">
            {avgRead}%
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#EDE4FF]">
            {t("tAvgRead")}
          </div>
        </div>
        <div className="min-w-30 rounded-[20px] bg-white/15 px-4.5 py-3.5">
          <div className="tp-heading text-3xl font-extrabold leading-none">
            {postsLength}
          </div>
          <div className="mt-1 text-[13px] font-extrabold text-[#EDE4FF]">
            {t("tActivePosts")}
          </div>
        </div>
        <div className="min-w-30 rounded-[20px] bg-[#FFD43B] px-4.5 py-3.5 text-[#3B2A00]">
          <div className="tp-heading text-3xl font-extrabold leading-none">
            {pendingParents}
          </div>
          <div className="mt-1 text-[13px] font-extrabold">{t("tUnreadParents")}</div>
        </div>
      </div>
    </>
  );
}
