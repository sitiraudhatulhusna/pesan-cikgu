"use client";

import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { SidebarNav } from "./SidebarNav";
import { LanguageSwitcher } from "@/lib/i18n/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useL } from "@/lib/i18n/useL";

/**
 * Client shell for the teacher sidebar: brand, BM/EN toggle (same component,
 * same storage as the parent portal), nav, class card, user name, logout.
 * Data-dependent async pieces are rendered by the server file inside Suspense.
 */
export function SidebarShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();

  return (
    <aside className="flex w-full flex-col gap-1.5 border-b-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-3 lg:w-[260px] lg:min-w-[220px] lg:max-w-[260px] lg:border-r-2 lg:border-b-0 lg:py-5">
      {/* Phones: brand + BM/EN on one row so the page content starts near the top. */}
      <div className="flex items-center justify-between gap-2 lg:mb-4 lg:block">
      <Link
        href="/teacher"
        className="flex items-center gap-2.5 px-2 text-[#1F2937] no-underline"
      >
        <BrandMark size={40} />
        <span className="flex flex-col">
          <span className="tp-heading text-[21px] font-extrabold leading-tight">
            {t("tPesanCikgu")}
          </span>
          <span className="text-xs font-extrabold text-[#5B6475]">
            {t("tPortal")}
          </span>
        </span>
      </Link>
      <div className="shrink-0 lg:hidden">
        <LanguageSwitcher />
      </div>
      </div>

      {/* Same toggle, same place as the parent portal: under the logo, above the menu. */}
      <div className="hidden justify-end px-2 py-2 lg:flex">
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
    subjectCount?: number;
  };
}) {
  const subjects = teacher.subjectCount ?? 0;
  const L = useL();
  const isHomeroom = teacher.className !== "—";
  const { t } = useLanguage();

  return (
    <div className="mt-4 flex flex-col gap-1 rounded-[18px] bg-[#F1EBFF] p-3.5 lg:mx-2">
      <span className="text-xs font-black tracking-wide text-[#5B3A99]">
        {isHomeroom ? t("tClassCard") : L("GURU SUBJEK", "SUBJECT TEACHER")}
      </span>
      <span className="tp-heading text-2xl font-extrabold leading-tight text-[#3B1A78]">
        {isHomeroom ? teacher.className : `${subjects} ${L("subjek", subjects === 1 ? "subject" : "subjects")}`}
      </span>
      {isHomeroom && (
        <span className="text-[13px] font-extrabold text-[#5B3A99]">
          {teacher.totalStudents} {t("tStudents")} · {teacher.registeredParents}{" "}
          {t("tRegisteredParents")}
        </span>
      )}
      {isHomeroom && subjects > 0 && (
        <span className="text-[13px] font-extrabold text-[#5B3A99]">
          + {subjects} {L("subjek diajar", subjects === 1 ? "subject taught" : "subjects taught")}
        </span>
      )}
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
    <span className="min-w-0 truncate text-xs font-black text-[#5B6475] lg:whitespace-normal">
      {teacher.name} · {teacher.school}
    </span>
  );
}
