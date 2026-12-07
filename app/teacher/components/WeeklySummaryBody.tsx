"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

/**
 * Client body of the weekly summary card: translated row labels.
 * Values are fetched server-side.
 */
export function WeeklySummaryBody({
  formsSigned,
  bagReady,
  remindersSent,
}: {
  formsSigned: string;
  bagReady: string;
  remindersSent: string;
}) {
  const { t } = useLanguage();

  const rows: Array<[string, string]> = [
    [t("tFormsSigned"), formsSigned],
    [t("tBagReady"), bagReady],
    [t("tRemindersSent"), remindersSent],
  ];

  return (
    <>
      {rows.map(([label, value]) => (
        <span
          key={label}
          className="flex items-center justify-between gap-3 text-sm font-extrabold"
        >
          <span className="text-[#5B6475]">{label}</span>
          <span className="text-right">{value}</span>
        </span>
      ))}
    </>
  );
}

/** "Minggu ini" / "This week" heading. */
export function WeeklyHeading() {
  const { t } = useLanguage();
  return <>{t("tWeek")}</>;
}
