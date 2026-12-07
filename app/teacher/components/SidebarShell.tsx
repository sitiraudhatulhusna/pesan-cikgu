"use client";

import Link from "next/link";
import { Icon } from "./Icon";
import { SidebarNav } from "./SidebarNav";
import { LanguageSwitcher } from "@/lib/i18n/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

/**
 * Client shell for the teacher sidebar: brand, BM/EN toggle (same component,
 * same storage as the parent portal), nav, class card, user name, logout.
 * Data-dependent async pieces are rendered by the server file inside Suspense.
 */
export function SidebarShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();

  return (
    <aside className="flex w-full flex-col gap-1.5 border-b-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-5 md:border-r-2 md:border-b-0 lg:w-[260px] lg:min-w-[220px] lg:max-w-[260px]">
      <Link
        href="/teacher"
        className="mb-4 flex items-center gap-2.5 px-2 text-[#1F2937] no-underline"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#6D28D9] text-white">
          <Icon name="logo" size={22} />
        </span>
        <span className="flex flex-col">
          <span className="tp-heading text-[21px] font-extrabold leading-tight">
            {t("tPesanCikgu")}
          </span>
          <span className="text-xs font-extrabold text-[#5B6475]">
            {t("tPortal")}
          </span>
        </span>
      </Link>

      {/* Same toggle, same place as the parent portal: under the logo, above the menu. */}
      <div className="flex justify-end px-2 py-2">
        <LanguageSwitcher />
      </div>

      <SidebarNav />

      {children}
    </aside>
  );
}

/** Translated class-card body — receives server-fetched teacher data. */
export function ClassCardBody({
  teacher,
}: {
  teacher: {
    className: string;
    totalStudents: number;
    registeredParents: number;
  };
}) {
  const { t } = useLanguage();

  return (
    <div className="mt-4 flex flex-col gap-1 rounded-[18px] bg-[#F1EBFF] p-3.5 lg:mx-2">
      <span className="text-xs font-black tracking-wide text-[#5B3A99]">
        {t("tClassCard")}
      </span>
      <span className="tp-heading text-2xl font-extrabold leading-tight text-[#3B1A78]">
        {teacher.className}
      </span>
      <span className="text-[13px] font-extrabold text-[#5B3A99]">
        {teacher.totalStudents} {t("tStudents")} · {teacher.registeredParents}{" "}
        {t("tRegisteredParents")}
      </span>
    </div>
  );
}

/** Translated user-name row. */
export function UserNameRow({
  teacher,
}: {
  teacher: { name: string; school: string };
}) {
  return (
    <span className="text-xs font-black text-[#5B6475]">
      {teacher.name} · {teacher.school}
    </span>
  );
}
