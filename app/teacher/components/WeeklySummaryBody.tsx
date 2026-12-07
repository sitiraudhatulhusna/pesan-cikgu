"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useL } from "@/lib/i18n/useL";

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
  const L = useL();
  const [answered, forms] = formsSigned.split("|");
  const formsText =
    forms === undefined
      ? formsSigned
      : L(`${answered} jawapan · ${forms} borang`, `${answered} answers · ${forms} ${forms === "1" ? "form" : "forms"}`);

  const rows: Array<[string, string]> = [
    [t("tFormsSigned"), formsText],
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
