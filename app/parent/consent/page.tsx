"use client";

import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

export default function ConsentPage() {
  const { t } = useLanguage();

  return (
    <ParentPageShell
      title={t("consent")}
      subtitle={t("consentSubtitle")}
    >
      <div className="grid gap-5 md:grid-cols-3">
        <ParentCard title={t("pendingAction")}>
          <p className="text-3xl font-extrabold text-[#D97706]">
            --
          </p>
          <p className="text-sm text-[#64748B]">
            {t("formsNotAnswered")}
          </p>
        </ParentCard>

        <ParentCard title={t("approved")}>
          <p className="text-3xl font-extrabold text-[#278052]">
            --
          </p>
          <p className="text-sm text-[#64748B]">
            {t("formsAgreed")}
          </p>
        </ParentCard>

        <ParentCard title={t("notAgreed")}>
          <p className="text-3xl font-extrabold text-[#DC5555]">
            --
          </p>
          <p className="text-sm text-[#64748B]">
            {t("formsNotAgreed")}
          </p>
        </ParentCard>
      </div>

      <div className="mt-5">
        <ParentCard title={t("formsList")}>
          <EmptyState text={t("noConsentForms")} />
        </ParentCard>
      </div>
    </ParentPageShell>
  );
}