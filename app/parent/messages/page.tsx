"use client";

import { useEffect, useState } from "react";
import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { friendlyError } from "@/lib/errors";
import { childColor, shortName } from "@/lib/childColors";

interface ParentMessage {
  id: string;
  category: string;
  priority: string;
  title: string;
  body: string;
  deadline: string | null;
  audience: string;
  class_id: string | null;
  created_at: string;
  sender_id: string;
  reminded_at: string | null;
  updated_at: string | null;
}

const CATEGORY_STYLES: Record<string, string> = {
  Announcement: "bg-[#E6EFFF] text-[#1D4ED8]",
  Homework: "bg-[#FFF7DB] text-[#8A4B08]",
  Event: "bg-[#E2F7EA] text-[#047857]",
  Payment: "bg-[#FFE6EE] text-[#7A0F38]",
  Consent: "bg-[#F1EBFF] text-[#6D28D9]",
};

/** Localized category label (BM by default, EN when selected). */
const CATEGORY_LABEL_KEYS: Record<string, string> = {
  Announcement: "catAnnouncement",
  Homework: "catHomework",
  Event: "catEvent",
  Payment: "catPayment",
  Consent: "catConsent",
};

export default function MessagesPage() {
  const { t, language } = useLanguage();
  const supabase = createClient();
  const [messages, setMessages] = useState<ParentMessage[]>([]);
  // Read receipts are per child: "messageId:childId".
  const [readPairs, setReadPairs] = useState<Set<string>>(new Set());
  const [selectedChild, setSelectedChild] = useState<string>("all");
  const [readAtMap, setReadAtMap] = useState<Map<string, string | null>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [children, setChildren] = useState<
    { id: string; full_name: string; class_id: string | null }[]
  >([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError(language === "ms" ? "Sila log masuk." : "Please log in.");
        setLoading(false);
        return;
      }

      // Classes of this parent's children (RLS also enforces this server-side).
      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);

      const childIds = (links ?? []).map((l) => l.child_id);

      // Real children (for per-child read receipts).
      if (childIds.length > 0) {
        const { data: kids } = await supabase
          .from("children")
          .select("id, full_name, class_id")
          .in("id", childIds)
          .order("full_name");
        setChildren(kids ?? []);
      } else {
        setChildren([]);
      }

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
          "id, category, priority, title, body, deadline, audience, class_id, created_at, sender_id, reminded_at, updated_at"
        )
        .is("deleted_at", null)
        .or(
          `audience.eq.sekolah${
            classIdList.length ? `,class_id.in.(${classIdList.join(",")})` : ""
          }`
        )
        .order("created_at", { ascending: false })
        .limit(50);

      if (msgError) {
        setError(friendlyError(msgError));
        setLoading(false);
        return;
      }

      setMessages((msgs as ParentMessage[]) ?? []);

      // Reads recorded by this parent (with timestamps, so edited messages
      // after a read can show the "DIKEMAS KINI" badge).
      const { data: reads } = await supabase
        .from("message_reads")
        .select("message_id, child_id, read_at")
        .eq("reader_id", user.id);

      setReadPairs(
        new Set((reads ?? []).map((r) => `${r.message_id}:${r.child_id}`)),
      );
      // Earliest read per message: an edit after it shows "DIKEMAS KINI".
      const firstRead = new Map<string, string | null>();
      for (const r of reads ?? []) {
        const prev = firstRead.get(r.message_id);
        if (!prev || (r.read_at && r.read_at < prev)) {
          firstRead.set(r.message_id, r.read_at as string | null);
        }
      }
      setReadAtMap(firstRead);
      setLoading(false);
    }

    load();
  }, [supabase]);

  async function markRead(messageId: string, childId: string) {
    const key = `${messageId}:${childId}`;
    if (readPairs.has(key)) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    // Optimistic update.
    setReadPairs((prev) => new Set(prev).add(key));
    const { error } = await supabase.from("message_reads").upsert({
      message_id: messageId,
      reader_id: user.id,
      child_id: childId,
    });
    if (error) {
      setReadPairs((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      setError(friendlyError(error));
    }
  }

  // Children a message is for: every child for school notices, otherwise
  // only the children in that class.
  const childrenFor = (m: ParentMessage) =>
    m.audience === "sekolah"
      ? children
      : children.filter((c) => c.class_id === m.class_id);

  // A message counts as read once it is read for every child it concerns.
  const readIds = new Set(
    messages
      .filter((m) => {
        const kids = childrenFor(m);
        return kids.length > 0 && kids.every((c) => readPairs.has(`${m.id}:${c.id}`));
      })
      .map((m) => m.id),
  );

  const unread = messages.filter((m) => !readIds.has(m.id)).length;

  // Urgent (kecemasan) pinned first, then reminded unread, then newest-first.
  // Same colour per child on every parent page (ordered by name).
  const colorOf = (childId: string) =>
    childColor(Math.max(0, children.findIndex((c) => c.id === childId)));

  const sortedMessages = [...messages]
    .filter(
      (m) => selectedChild === "all" || childrenFor(m).some((c) => c.id === selectedChild),
    )
    .sort((a, b) => {
    const aFlag = a.priority === "urgent"
      ? 2
      : a.reminded_at && !readIds.has(a.id)
        ? 1
        : 0;
    const bFlag = b.priority === "urgent"
      ? 2
      : b.reminded_at && !readIds.has(b.id)
        ? 1
        : 0;
    if (aFlag !== bFlag) return bFlag - aFlag;
    return b.created_at.localeCompare(a.created_at);
  });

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
        {children.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2" role="tablist">
            {[{ id: "all", full_name: language === "ms" ? "Semua anak" : "All children" }, ...children].map(
              (c) => {
                const active = selectedChild === c.id;
                const col = c.id === "all" ? null : colorOf(c.id);
                const unreadFor =
                  c.id === "all"
                    ? null
                    : messages.filter(
                        (m) =>
                          childrenFor(m).some((k) => k.id === c.id) &&
                          !readPairs.has(`${m.id}:${c.id}`),
                      ).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedChild(c.id)}
                    className="flex h-10 items-center gap-2 rounded-full border-2 px-4 text-sm font-black"
                    style={
                      col
                        ? {
                            background: active ? col.dot : col.bg,
                            borderColor: active ? col.dot : col.border,
                            color: active ? "#fff" : col.fg,
                          }
                        : {
                            background: active ? "#1F2937" : "#fff",
                            borderColor: active ? "#1F2937" : "#ECEEF3",
                            color: active ? "#fff" : "#1F2937",
                          }
                    }
                  >
                    {c.id === "all" ? c.full_name : shortName(c.full_name)}
                    {unreadFor ? (
                      <span className="rounded-full bg-[#B42318] px-1.5 text-[11px] text-white">
                        {unreadFor}
                      </span>
                    ) : null}
                  </button>
                );
              },
            )}
          </div>
        )}
        <ParentCard title={t("inbox")}>
          {loading ? (
            <p className="text-sm text-gray-500">{language === "ms" ? "Sedang memuatkan…" : "Loading…"}</p>
          ) : error ? (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
          ) : messages.length === 0 ? (
            <EmptyState text={t("noSchoolMessages")} />
          ) : (
            <ul className="flex flex-col gap-3">
              {sortedMessages.map((m) => {
                const isReminded = Boolean(m.reminded_at) && !readIds.has(m.id);
                const isEmergency = m.priority === "urgent";
                return (
                <li
                  key={m.id}
                  className={`flex flex-col gap-2 rounded-xl border p-4 ${
                    isEmergency
                      ? "border-[#B42318] bg-[#FFF5F4]"
                      : isReminded
                        ? "border-[#F59E0B] bg-[#FFF7DB]"
                        : "border-[#E9E5F2] bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {isEmergency && (
                      <span className="rounded-full bg-[#B42318] px-2 py-0.5 text-[11px] font-black text-white">
                        {language === "ms" ? "KECEMASAN" : "EMERGENCY"}
                      </span>
                    )}
                    {isReminded && (
                      <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[11px] font-black text-white">
                        {language === "ms" ? "PERINGATAN" : "REMINDER"}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                        CATEGORY_STYLES[m.category] ?? "bg-[#F3F5F9] text-[#5B6475]"
                      }`}
                    >
                      {t(
                        (CATEGORY_LABEL_KEYS[m.category] ?? "catAnnouncement") as Parameters<
                          typeof t
                        >[0]
                      )}
                    </span>
                    {m.priority === "urgent" && (
                      <span className="rounded-full bg-[#FFE4DE] px-2 py-0.5 text-[11px] font-black text-[#B42318]">
                        {language === "ms" ? "SEGERA" : "URGENT"}
                      </span>
                    )}
                    {m.deadline && (
                      <span className="text-xs font-bold text-[#64748B]">
                        {language === "ms" ? "Tarikh akhir" : "Due"}: {m.deadline}
                      </span>
                    )}
                  </div>
                  {/* Which child(ren) this message is for */}
                  {children.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-black text-[#6B6480]">
                        {language === "ms" ? "UNTUK:" : "FOR:"}
                      </span>
                      {m.audience === "sekolah" ? (
                        <span className="rounded-full bg-[#F3F5F9] px-2 py-0.5 text-[11px] font-black text-[#475066]">
                          {language === "ms" ? "Semua anak (notis sekolah)" : "All children (school notice)"}
                        </span>
                      ) : (
                        childrenFor(m).map((c) => {
                          const col = colorOf(c.id);
                          return (
                            <span
                              key={c.id}
                              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black"
                              style={{ background: col.bg, color: col.fg }}
                            >
                              <span className="h-2 w-2 rounded-full" style={{ background: col.dot }} />
                              {shortName(c.full_name)}
                            </span>
                          );
                        })
                      )}
                    </div>
                  )}
                  <p className="m-0 text-sm font-extrabold text-[#1F2937]">{m.title}</p>
                  <p className="m-0 text-sm text-[#4B5563]">{m.body}</p>
                  {readIds.has(m.id) ? (
                    <span className="flex flex-wrap items-center gap-2 self-start">
                      <span className="rounded-xl bg-[#E2F7EA] px-4 py-2 text-xs font-black text-[#047857]">
                        ✓ {language === "ms" ? "Dah baca" : "Read"}
                      </span>
                      {m.updated_at &&
                        m.updated_at > (readAtMap.get(m.id) ?? "") && (
                          <span className="rounded-xl bg-[#FFF7DB] px-3 py-2 text-xs font-black text-[#8A4B08]">
                            {language === "ms" ? "DIKEMAS KINI" : "UPDATED"}
                          </span>
                        )}
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {childrenFor(m).map((child) =>
                        readPairs.has(`${m.id}:${child.id}`) ? (
                          <span
                            key={child.id}
                            className="rounded-xl bg-[#E2F7EA] px-4 py-2 text-xs font-black text-[#047857]"
                          >
                            ✓ {shortName(child.full_name)}
                          </span>
                        ) : (
                          <button
                            key={child.id}
                            onClick={() => markRead(m.id, child.id)}
                            className="rounded-xl px-4 py-2 text-xs font-black text-white transition hover:opacity-90"
                            style={{ background: colorOf(child.id).dot }}
                          >
                            {language === "ms" ? "Dah baca" : "Mark read"} · {shortName(child.full_name)}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </li>
                );
              })}
            </ul>
          )}
        </ParentCard>
      </div>
    </ParentPageShell>
  );
}
