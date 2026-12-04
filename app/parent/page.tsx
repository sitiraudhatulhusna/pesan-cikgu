"use client";

import { useLanguage } from "../../lib/i18n/LanguageProvider";

export default function ParentDashboardPage() {
  const { t } = useLanguage();

  return (
    <main className="min-w-0 flex-1 bg-[#FFFFFF] px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto w-full max-w-[1120px]">

        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-extrabold text-[#6D28D9]">
            {t("welcome")}
          </p>

          <h1 className="pp-heading mt-2 text-3xl font-extrabold">
            {t("parentDashboard")}
          </h1>

          <p className="mt-2 text-[#5B6475]">
            {t("dashboardDescription")}
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border border-[#E9E5F2] bg-[#F8F5FF] p-5">
            <p className="text-sm font-bold text-[#6D28D9]">
              {t("registeredChildren")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#3B1A78]">
              --
            </h2>
            <p className="mt-2 text-xs text-[#6B6480]">
              {t("registeredChildrenDesc")}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5EAF2] bg-[#F7FAFF] p-5">
            <p className="text-sm font-bold text-[#315D9B]">
              {t("unreadMessages")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#244777]">
              --
            </h2>
            <p className="mt-2 text-xs text-[#64748B]">
              {t("unreadMessagesDesc")}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5EEE9] bg-[#F5FBF7] p-5">
            <p className="text-sm font-bold text-[#278052]">
              {t("consentForms")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#17613A]">
              --
            </h2>
            <p className="mt-2 text-xs text-[#647B6C]">
              {t("consentStatus")}
            </p>
          </div>

        </div>

        {/* Main Content */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* School Messages */}
          <section className="rounded-2xl border border-[#E9EAF0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1F2937]">
                {t("schoolMessages")}
              </h2>

              <span className="text-sm font-bold text-[#6D28D9]">
                {t("latest")}
              </span>
            </div>

            <div className="mt-5 rounded-xl bg-[#F8F7FB] px-4 py-8 text-center">
              <p className="font-bold text-[#5B6475]">
                {t("noMessages")}
              </p>
              <p className="mt-2 text-sm text-[#9299A6]">
                {t("schoolMessagesHint")}
              </p>
            </div>
          </section>

          {/* Upcoming Activities */}
          <section className="rounded-2xl border border-[#E9EAF0] bg-white p-5">
            <h2 className="text-lg font-extrabold text-[#1F2937]">
              {t("upcomingActivities")}
            </h2>

            <div className="mt-5 rounded-xl bg-[#F8F7FB] px-4 py-8 text-center">
              <p className="font-bold text-[#5B6475]">
                {t("noActivities")}
              </p>
              <p className="mt-2 text-sm text-[#9299A6]">
                {t("upcomingActivitiesHint")}
              </p>
            </div>
          </section>

        </div>

        {/* School Bag */}
        <section className="mt-6 rounded-2xl border border-[#E9E5F2] bg-[#FBF9FF] p-5">
          <h2 className="text-lg font-extrabold text-[#3B1A78]">
            🎒 {t("tomorrowBag")}
          </h2>

          <p className="mt-2 text-sm text-[#6B6480]">
            {t("bagDescription")}
          </p>

          <p className="mt-4 text-sm font-bold text-[#6D28D9]">
            {t("goToSchoolBag")} →
          </p>
        </section>

      </div>
    </main>
  );
}
