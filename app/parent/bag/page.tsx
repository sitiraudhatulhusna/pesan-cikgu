"use client";

import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

export default function BagPage() {
  const { t } = useLanguage();

  return (
    <ParentPageShell
      title={t("schoolBag")}
      subtitle={t("bagSubtitle")}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <ParentCard title={t("requirementsList")}>
          <EmptyState text={t("noItemsFromTeacher")} />
        </ParentCard>

        <ParentCard title={t("homework")}>
          <EmptyState text={t("noTasks")} />
        </ParentCard>

        <div className="md:col-span-2">
          <ParentCard title={t("teacherNotes")}>
            <EmptyState text={t("preparationNotes")} />
          </ParentCard>
        </div>
      </div>
    </ParentPageShell>
  );
}