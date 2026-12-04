"use client";

import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

export default function CalendarPage() {
  const { t } = useLanguage();

  return (
    <ParentPageShell
      title={t("calendar")}
      subtitle={t("calendarSubtitle")}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <ParentCard title={t("activitySchedule")}>
          <EmptyState text={t("noScheduledActivities")} />
        </ParentCard>

        <ParentCard title={t("importantDates")}>
          <EmptyState text={t("importantDatesInfo")} />
        </ParentCard>

        <div className="md:col-span-2">
          <ParentCard title={t("calendarAnnouncements")}>
            <EmptyState text={t("scheduleAnnouncements")} />
          </ParentCard>
        </div>
      </div>
    </ParentPageShell>
  );
}