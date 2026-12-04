"use client";

import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

export default function MessagesPage() {
  const { t } = useLanguage();

  return (
    <ParentPageShell
      title={t("messages")}
      subtitle={t("messagesSubtitle")}
    >
      <div className="grid gap-5 md:grid-cols-3">
        <ParentCard title={t("allMessages")}>
          <p className="text-3xl font-extrabold text-[#6D28D9]">
            --
          </p>
          <p className="text-sm text-[#64748B]">
            {t("messageCount")}
          </p>
        </ParentCard>

        <ParentCard title={t("unread")}>
          <p className="text-3xl font-extrabold text-[#315D9B]">
            --
          </p>
          <p className="text-sm text-[#64748B]">
            {t("newMessages")}
          </p>
        </ParentCard>

        <ParentCard title={t("read")}>
          <p className="text-3xl font-extrabold text-[#278052]">
            --
          </p>
          <p className="text-sm text-[#64748B]">
            {t("messagesRead")}
          </p>
        </ParentCard>
      </div>

      <div className="mt-5">
        <ParentCard title={t("inbox")}>
          <EmptyState text={t("noSchoolMessages")} />
        </ParentCard>
      </div>
    </ParentPageShell>
  );
}