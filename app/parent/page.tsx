"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { malaysiaDate } from "@/lib/date";
import { useLanguage } from "../../lib/i18n/LanguageProvider";

interface DashMessage {
  id: string;
  title: string;
  audience: string;
  class_id: string | null;
  deadline: string | null;
  created_at: string;
  category: string;
}

interface DashStats {
  children: number;
  unread: number;
  pendingForms: number;
  latest: DashMessage[];
  upcoming: DashMessage[];
  bagTotal: number;
  bagPacked: number;
}

/**
 * Parent dashboard with real figures: registered children, unread messages
 * (per child, same rule as /parent/messages), unanswered consent forms,
 * latest messages, upcoming deadlines and tomorrow's bag progress.
 */
export default function ParentDashboardPage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashStats | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);
      const childIds = (links ?? []).map((l) => l.child_id as string);

      let kids: { id: string; class_id: string | null }[] = [];
      if (childIds.length) {
        const { data } = await supabase
          .from("children")
          .select("id, class_id")
          .in("id", childIds);
        kids = (data ?? []) as { id: string; class_id: string | null }[];
      }
      const classIds = [
        ...new Set(kids.map((k) => k.class_id).filter((id): id is string => !!id)),
      ];

      const { data: msgs } = await supabase
        .from("messages")
        .select("id, title, audience, class_id, deadline, created_at, category")
        .is("deleted_at", null)
        .or(
          classIds.length
            ? `audience.eq.sekolah,class_id.in.(${classIds.join(",")})`
            : "audience.eq.sekolah",
        )
        .order("created_at", { ascending: false })
        .limit(50);
      const messages = (msgs ?? []) as DashMessage[];

      const { data: reads } = await supabase
        .from("message_reads")
        .select("message_id, child_id")
        .eq("reader_id", user.id);
      const readPairs = new Set((reads ?? []).map((r) => `${r.message_id}:${r.child_id}`));

      const kidsFor = (m: DashMessage) =>
        m.audience === "sekolah" ? kids : kids.filter((k) => k.class_id === m.class_id);
      const unread = messages.filter((m) => {
        const forKids = kidsFor(m);
        return forKids.length > 0 && forKids.some((k) => !readPairs.has(`${m.id}:${k.id}`));
      }).length;

      const { data: forms } = await supabase
        .from("consent_forms")
        .select("id, class_id, message_id");
      const liveMsgIds = new Set(messages.map((m) => m.id));
      const { data: responses } = await supabase
        .from("consent_responses")
        .select("form_id, child_id")
        .eq("parent_id", user.id);
      const answered = new Set((responses ?? []).map((r) => `${r.form_id}:${r.child_id}`));
      const pendingForms = (forms ?? []).filter((f) => {
        if (f.message_id && !liveMsgIds.has(f.message_id)) return false;
        const forKids = kids.filter((k) => !f.class_id || k.class_id === f.class_id);
        return forKids.some((k) => !answered.has(`${f.id}:${k.id}`));
      }).length;

      const today = malaysiaDate(0);
      const upcoming = messages
        .filter((m) => m.deadline && m.deadline >= today)
        .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))
        .slice(0, 3);

      let bag: { is_packed: boolean; source_message_id: string | null }[] = [];
      if (childIds.length) {
        const { data } = await supabase
          .from("bag_items")
          .select("is_packed, source_message_id")
          .in("child_id", childIds)
          .eq("for_date", malaysiaDate(1));
        bag = (data ?? []) as { is_packed: boolean; source_message_id: string | null }[];
      }
      const liveBag = bag.filter(
        (b) => !b.source_message_id || liveMsgIds.has(b.source_message_id),
      );

      if (cancelled) return;
      setStats({
        children: childIds.length,
        unread,
        pendingForms,
        latest: messages.slice(0, 3),
        upcoming,
        bagTotal: liveBag.length,
        bagPacked: liveBag.filter((b) => b.is_packed).length,
      });
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const num = (n: number | undefined) => (stats ? String(n ?? 0) : "…");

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

          <Link href="/parent/children" className="rounded-2xl border border-[#E9E5F2] bg-[#F8F5FF] p-5 transition hover:shadow-md">
            <p className="text-sm font-bold text-[#6D28D9]">
              {t("registeredChildren")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#3B1A78]">
              {num(stats?.children)}
            </h2>
            <p className="mt-2 text-xs text-[#6B6480]">
              {t("registeredChildrenDesc")}
            </p>
          </Link>

          <Link href="/parent/messages" className="rounded-2xl border border-[#E5EAF2] bg-[#F7FAFF] p-5 transition hover:shadow-md">
            <p className="text-sm font-bold text-[#315D9B]">
              {t("unreadMessages")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#244777]">
              {num(stats?.unread)}
            </h2>
            <p className="mt-2 text-xs text-[#64748B]">
              {t("unreadMessagesDesc")}
            </p>
          </Link>

          <Link href="/parent/consent" className="rounded-2xl border border-[#E5EEE9] bg-[#F5FBF7] p-5 transition hover:shadow-md">
            <p className="text-sm font-bold text-[#278052]">
              {t("consentForms")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#17613A]">
              {num(stats?.pendingForms)}
            </h2>
            <p className="mt-2 text-xs text-[#647B6C]">
              {t("consentStatus")}
            </p>
          </Link>

        </div>

        {/* Main Content */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* School Messages */}
          <section className="rounded-2xl border border-[#E9EAF0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1F2937]">
                {t("schoolMessages")}
              </h2>

              <Link href="/parent/messages" className="text-sm font-bold text-[#6D28D9]">
                {t("latest")} →
              </Link>
            </div>

            {stats && stats.latest.length > 0 ? (
              <ul className="mt-5 flex flex-col gap-2">
                {stats.latest.map((m) => (
                  <li key={m.id} className="rounded-xl bg-[#F8F7FB] px-4 py-3">
                    <p className="m-0 text-sm font-extrabold text-[#1F2937]">{m.title}</p>
                    <p className="m-0 mt-1 text-xs font-bold text-[#6B6480]">
                      {m.audience === "sekolah" ? "Sekolah" : "Kelas"} ·{" "}
                      {m.created_at.slice(0, 10)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5 rounded-xl bg-[#F8F7FB] px-4 py-8 text-center">
                <p className="font-bold text-[#5B6475]">
                  {stats ? t("noMessages") : "…"}
                </p>
                <p className="mt-2 text-sm text-[#9299A6]">
                  {t("schoolMessagesHint")}
                </p>
              </div>
            )}
          </section>

          {/* Upcoming Activities */}
          <section className="rounded-2xl border border-[#E9EAF0] bg-white p-5">
            <h2 className="text-lg font-extrabold text-[#1F2937]">
              {t("upcomingActivities")}
            </h2>

            {stats && stats.upcoming.length > 0 ? (
              <ul className="mt-5 flex flex-col gap-2">
                {stats.upcoming.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#F8F7FB] px-4 py-3">
                    <span className="text-sm font-extrabold text-[#1F2937]">{m.title}</span>
                    <span className="shrink-0 rounded-full bg-[#FFF7DB] px-2.5 py-1 text-xs font-black text-[#8A4B08]">
                      {m.deadline}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5 rounded-xl bg-[#F8F7FB] px-4 py-8 text-center">
                <p className="font-bold text-[#5B6475]">
                  {stats ? t("noActivities") : "…"}
                </p>
                <p className="mt-2 text-sm text-[#9299A6]">
                  {t("upcomingActivitiesHint")}
                </p>
              </div>
            )}
          </section>

        </div>

        {/* School Bag */}
        <section className="mt-6 rounded-2xl border border-[#E9E5F2] bg-[#FBF9FF] p-5">
          <h2 className="text-lg font-extrabold text-[#3B1A78]">
            🎒 {t("tomorrowBag")}
            {stats && stats.bagTotal > 0 && (
              <span className="ml-2 rounded-full bg-[#F1EBFF] px-2.5 py-1 text-sm font-black text-[#6D28D9]">
                {stats.bagPacked}/{stats.bagTotal}
              </span>
            )}
          </h2>

          <p className="mt-2 text-sm text-[#6B6480]">
            {t("bagDescription")}
          </p>

          <Link href="/parent/bag" className="mt-4 inline-block text-sm font-bold text-[#6D28D9]">
            {t("goToSchoolBag")} →
          </Link>
        </section>

      </div>
    </main>
  );
}
