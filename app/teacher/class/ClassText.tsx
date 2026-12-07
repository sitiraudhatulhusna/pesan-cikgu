"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/** "Kelas saya: X" / "My class: X" heading (class name is data). */
export function MyClassHeading({ className }: { className: string }) {
  const { t } = useLanguage();
  return (
    <h1 className="tp-heading m-0 text-3xl font-extrabold leading-tight md:text-[32px]">
      {t("tMyClassIs").replace("{cls}", className)}
    </h1>
  );
}

/** The three stat cards under the class heading. */
export function ClassStatsBody({
  registeredParents,
  avgRead,
  unregistered,
}: {
  registeredParents: string;
  avgRead: number;
  unregistered: number;
}) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-wrap gap-3">
      <div className="min-w-[180px] flex-[1_1_180px] rounded-[22px] bg-[#E2F7EA] p-4">
        <div className="tp-heading text-3xl font-extrabold leading-none text-[#065F46]">
          {registeredParents}
        </div>
        <div className="mt-1 text-[13px] font-extrabold text-[#2F6B55]">
          {t("tRegisteredParentsStat")}
        </div>
      </div>
      <div className="min-w-[180px] flex-[1_1_180px] rounded-[22px] bg-[#E6EFFF] p-4">
        <div className="tp-heading text-3xl font-extrabold leading-none text-[#1E3A8A]">
          {avgRead}%
        </div>
        <div className="mt-1 text-[13px] font-extrabold text-[#1D4ED8]">
          {t("tAvgRead")}
        </div>
      </div>
      <div className="min-w-[180px] flex-[1_1_180px] rounded-[22px] bg-[#FFF2D1] p-4">
        <div className="tp-heading text-3xl font-extrabold leading-none text-[#5B3A00]">
          {unregistered}
        </div>
        <div className="mt-1 text-[13px] font-extrabold text-[#8A4B08]">
          {t("tUnregistered")}
        </div>
      </div>
    </div>
  );
}
