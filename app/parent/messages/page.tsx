"use client";

import { useEffect, useState } from "react";
import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

interface ParentMessage {
  id: string;
  category: string;
  priority: string;
  title: string;
  body: string;
  deadline: string | null;
  audience: string;
  created_at: string;
  sender_id: string;
}

const CATEGORY_STYLES: Record<string, string> = {
  Announcement: "bg-[#E6EFFF] text-[#1D4ED8]",
  Homework: "bg-[#FFF7DB] text-[#8A4B08]",
  Event: "bg-[#E2F7EA] text-[#047857]",
  Payment: "bg-[#FFE6EE] text-[#7A0F38]",
  Consent: "bg-[#F1EBFF] text-[#6D28D9]",
};

export default function MessagesPage() {
  const { t } = useLanguage();
  const supabase = createClient();
  const [messages, setMessages] = useState<ParentMessage[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Sila log masuk.");
        setLoading(false);
        return;
      }

      // Classes of this parent's children (RLS also enforces this server-side).
      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);

      const childIds = (links ?? []).map((l) => l.child_id);

      let classIdList: string[] = [];
      if (childIds.length > 0) {
        const { data: classIds } = await supabase
          .from("children")
          .select("class_id")
          .in("id", childIds);
        classIdList = (classIds ?? [])
          .map((c) => c.class_id)
          .filter((id): id is string => id !== null);
      }

      // School-wide messages + messages for the children's classes.
      const { data: msgs, error: msgError } = await supabase
        .from("messages")
        .select(
          "id, category, priority, title, body, deadline, audience, created_at, sender_id"
        )
        .or(
          `audience.eq.sekolah${
            classIdList.length ? `,class_id.in.(${classIdList.join(",")})` : ""
          }`
        )
        .order("created_at", { ascending: false })
        .limit(50);

      if (msgError) {
        setError(msgError.message);
        setLoading(false);
        return;
      }

      setMessages((msgs as ParentMessage[]) ?? []);

      // Reads recorded by this parent.
      const { data: reads } = await supabase
        .from("message_reads")
        .select("message_id")
        .eq("reader_id", user.id);

      setReadIds(new Set((reads ?? []).map((r) => r.message_id)));
      setLoading(false);
    }

    load();
  }, [supabase]);

  async function markRead(messageId: string) {
    if (readIds.has(messageId)) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    // Optimistic update.
    setReadIds((prev) => new Set(prev).add(messageId));
    const { error } = await supabase.from("message_reads").upsert({
      message_id: messageId,
      reader_id: user.id,
    });
    if (error) {
      setReadIds((prev) => {
        const next = new Set(prev);
        next.delete(messageId);
        return next;
      });
      setError(error.message);
    }
  }

  const unread = messages.filter((m) => !readIds.has(m.id)).length;

  return (
    <ParentPageShell
      title={t("messages")}
      subtitle={t("messagesSubtitle")}
    >
      <div className="grid gap-5 md:grid-cols-3">
        <ParentCard title={t("allMessages")}>
          <p className="text-3xl font-extrabold text-[#6D28D9]">
            {messages.length}
          </p>
          <p className="text-sm text-[#64748B]">
            {t("messageCount")}
          </p>
        </ParentCard>

        <ParentCard title={t("unread")}>
          <p className="text-3xl font-extrabold text-[#315D9B]">
            {unread}
          </p>
          <p className="text-sm text-[#64748B]">
            {t("newMessages")}
          </p>
        </ParentCard>

        <ParentCard title={t("read")}>
          <p className="text-3xl font-extrabold text-[#278052]">
            {messages.length - unread}
          </p>
          <p className="text-sm text-[#64748B]">
            {t("messagesRead")}
          </p>
        </ParentCard>
      </div>

      <div className="mt-5">
        <ParentCard title={t("inbox")}>
          {loading ? (
            <p className="text-sm text-gray-500">Sedang memuatkan…</p>
          ) : error ? (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
          ) : messages.length === 0 ? (
            <EmptyState text={t("noSchoolMessages")} />
          ) : (
            <ul className="flex flex-col gap-3">
              {messages.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-col gap-2 rounded-xl border border-[#E9E5F2] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                        CATEGORY_STYLES[m.category] ?? "bg-[#F3F5F9] text-[#5B6475]"
                      }`}
                    >
                      {m.category}
                    </span>
                    {m.priority === "urgent" && (
                      <span className="rounded-full bg-[#FFE4DE] px-2 py-0.5 text-[11px] font-black text-[#B42318]">
                        SEGERA
                      </span>
                    )}
                    {m.deadline && (
                      <span className="text-xs font-bold text-[#64748B]">
                        Tarikh akhir: {m.deadline}
                      </span>
                    )}
                  </div>
                  <p className="m-0 text-sm font-extrabold text-[#1F2937]">{m.title}</p>
                  <p className="m-0 text-sm text-[#4B5563]">{m.body}</p>
                  <button
                    onClick={() => markRead(m.id)}
                    disabled={readIds.has(m.id)}
                    className={`self-start rounded-xl px-4 py-2 text-xs font-black transition ${
                      readIds.has(m.id)
                        ? "bg-[#E2F7EA] text-[#047857]"
                        : "bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
                    }`}
                  >
                    {readIds.has(m.id) ? "✓ Dah baca" : "Dah baca"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </ParentCard>
      </div>
    </ParentPageShell>
  );
}
