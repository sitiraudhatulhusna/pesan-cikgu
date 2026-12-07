"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { ParentPageShell } from "../components/ParentPageShell";
import { useL } from "@/lib/i18n/useL";

/**
 * Parent calendar: month grid (desktop) / agenda list (phones).
 * Data: class messages with a deadline for the children's classes,
 * school-wide notices (audience = 'sekolah') for every parent,
 * and consent forms (due date). RLS already limits class messages.
 */

interface CalChild {
  id: string;
  full_name: string;
  classId: string | null;
  className: string | null;
}

interface CalEvent {
  id: string;
  date: string; // yyyy-mm-dd
  endDate?: string | null; // multi-day notices
  source: string; // class name or "SEKOLAH"
  time: string; // deadline chip
  title: string;
  body: string;
  kind: "school" | "class" | "homework" | "event" | "payment" | "consent";
  sender: string;
  messageId: string;
  consentFormId?: string;
}

const KIND_STYLE: Record<
  CalEvent["kind"],
  { card: string; dot: string; legendKey: string }
> = {
  school: { card: "bg-[#E6EFFF] text-[#1D4ED8]", dot: "bg-[#1D4ED8]", legendKey: "calLegendSchool" },
  class: { card: "bg-[#EAF2FF] text-[#315D9B]", dot: "bg-[#315D9B]", legendKey: "calLegendClass" },
  homework: { card: "bg-[#FFF7DB] text-[#8A4B08]", dot: "bg-[#D9A21A]", legendKey: "calLegendHomework" },
  event: { card: "bg-[#E2F7EA] text-[#047857]", dot: "bg-[#10A36B]", legendKey: "calLegendEvent" },
  payment: { card: "bg-[#FFE6EE] text-[#7A0F38]", dot: "bg-[#FF8FAB]", legendKey: "calLegendPayment" },
  consent: { card: "bg-[#F1EBFF] text-[#6D28D9]", dot: "bg-[#6D28D9]", legendKey: "calLegendConsent" },
};

const DAY_KEYS = ["calDayMon", "calDayTue", "calDayWed", "calDayThu", "calDayFri", "calDaySat", "calDaySun"] as const;

const MONTH_KEYS = [
  "calMonthJan", "calMonthFeb", "calMonthMar", "calMonthApr",
  "calMonthMay", "calMonthJun", "calMonthJul", "calMonthAug",
  "calMonthSep", "calMonthOct", "calMonthNov", "calMonthDec",
] as const;

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Kind from category + audience (messages.category values used by the app). */
function kindOf(category: string | null, audience: string): CalEvent["kind"] {
  if (audience === "sekolah") return "school";
  switch (category) {
    case "Homework":
      return "homework";
    case "Event":
      return "event";
    case "Payment":
      return "payment";
    case "Consent":
      return "consent";
    default:
      return "class";
  }
}

export default function CalendarPage() {
  const { t } = useLanguage();
  const L = useL();
  // Source / sender are stored as BM tokens; shown in the selected language.
  const srcText = (s: string) =>
    s === "SEKOLAH" ? L("SEKOLAH", "SCHOOL") : s === "KELAS" ? L("KELAS", "CLASS") : s;
  const senderText = (s: string) => (s === "Cikgu" ? L("Cikgu", "Teacher") : s);
  const supabase = createClient();

  const [children, setChildren] = useState<CalChild[] | null>(null);
  const [selectedChild, setSelectedChild] = useState<string>("all");
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CalEvent | null>(null);

  const monthLabel = t(MONTH_KEYS[cursor.month]);
  const todayYmd = ymd(new Date());

  /** Month grid: leading blanks + days, weeks start on Monday. */
  const gridDays = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    // getDay(): 0 = Sunday → shift so Monday is the first column
    const lead = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const cells: { day: number; date: string; inMonth: boolean }[] = [];
    for (let i = 0; i < lead; i++) cells.push({ day: 0, date: "", inMonth: false });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, date: ymd(new Date(cursor.year, cursor.month, d)), inMonth: true });
    }
    return cells;
  }, [cursor]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setChildren([]);
        setEvents([]);
        setLoading(false);
        return;
      }

      // Children + their classes (RLS limits parent_children to own rows).
      const { data: links, error: linkError } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);

      if (linkError) throw linkError;
      const ids = (links ?? []).map((l) => l.child_id);

      let kids: CalChild[] = [];
      if (ids.length > 0) {
        const { data: kidRows, error: kidError } = await supabase
          .from("children")
          .select("id, full_name, class_id, classes(name)")
          .in("id", ids);
        if (kidError) throw kidError;
        kids = (kidRows ?? []).map((k) => {
          const cls = k.classes as unknown as { name?: string } | { name?: string }[] | null;
          const name = Array.isArray(cls) ? (cls[0]?.name ?? null) : (cls?.name ?? null);
          return {
            id: k.id,
            full_name: k.full_name,
            classId: k.class_id,
            className: name,
          };
        });
      }
      setChildren(kids);

      const classIds = Array.from(
        new Set(
          kids
            .filter((k) => selectedChild === "all" || k.id === selectedChild)
            .map((k) => k.classId)
            .filter((v): v is string => Boolean(v)),
        ),
      );

      // School-wide notices for everyone + class messages for the children's
      // classes (RLS is the second line of defence).
      const msgSelect =
        "id, category, priority, title, body, deadline, end_date, audience, created_at, sender_id, classes(name)";
      const { data: msgs, error: msgError } = await supabase
        .from("messages")
        .select(msgSelect)
        .is("deleted_at", null)
        .or(
          classIds.length > 0
            ? `audience.eq.sekolah,class_id.in.(${classIds.join(",")})`
            : "audience.eq.sekolah"
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (msgError) throw msgError;

      // Sender names (teacher or admin) for the detail panel.
      const senderIds = Array.from(
        new Set((msgs ?? []).map((m) => m.sender_id).filter(Boolean)),
      );
      const senderNames = new Map<string, string>();
      if (senderIds.length > 0) {
        const { data: senders } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", senderIds);
        for (const s of senders ?? []) senderNames.set(s.id, s.full_name);
      }

      // Consent forms (RLS: own children's classes or school-wide).
      const { data: forms, error: formError } = await supabase
        .from("consent_forms")
        .select("id, title, message_id, due_date, class_id, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (formError) throw formError;

      const formByMsg = new Map(
        (forms ?? []).map((f) => [f.message_id as string, f]),
      );

      const list: CalEvent[] = [];
      for (const m of msgs ?? []) {
        const cls = m.classes as unknown as { name?: string } | { name?: string }[] | null;
        const className = Array.isArray(cls) ? (cls[0]?.name ?? "") : (cls?.name ?? "");
        const kind = kindOf(m.category, m.audience);
        const sender = senderNames.get(m.sender_id) ?? "Cikgu";
        const start =
          (m.deadline as string | null) ?? (m.created_at as string).slice(0, 10);
        const time = m.deadline
          ? `${m.deadline.slice(8, 10)}/${m.deadline.slice(5, 7)} · ${t("calDueLabel")}`
          : "";
        list.push({
          id: `msg-${m.id}`,
          date: start,
          endDate: (m.end_date as string | null) ?? null,
          source: m.audience === "sekolah" ? "SEKOLAH" : className || "KELAS",
          time,
          title: m.title,
          body: m.body,
          kind,
          sender,
          messageId: m.id,
          consentFormId: formByMsg.get(m.id)?.id,
        });
      }

      // Consent forms not already shown via their message: place on due date.
      for (const f of forms ?? []) {
        // Forms tied to a message appear with that message; if the message
        // was deleted (not in msgs), its form is hidden too.
        if (f.message_id) continue;
        const date =
          (f.due_date as string | null) ?? (f.created_at as string).slice(0, 10);
        list.push({
          id: `form-${f.id}`,
          date,
          source: "SEKOLAH",
          time: f.due_date
            ? `${(f.due_date as string).slice(8, 10)}/${(f.due_date as string).slice(5, 7)} · ${t("calDueLabel")}`
            : "",
          title: f.title,
          body: "",
          kind: "consent",
          sender: "Cikgu",
          messageId: "",
          consentFormId: f.id,
        });
      }

      // Multi-day notices occupy every day in their range.
      const expanded: CalEvent[] = [];
      for (const ev of list) {
        expanded.push(ev);
        if (ev.endDate && ev.endDate > ev.date) {
          const cur = new Date(ev.date + "T00:00:00");
          const stop = new Date(ev.endDate + "T00:00:00");
          cur.setDate(cur.getDate() + 1);
          while (cur <= stop) {
            expanded.push({ ...ev, id: `${ev.id}@${ymd(cur)}`, date: ymd(cur) });
            cur.setDate(cur.getDate() + 1);
          }
        }
      }

      setEvents(expanded);
    } catch {
      setError(t("calErrorLoad"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, selectedChild]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader sets state in promise callbacks
    load();
  }, [load]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const ev of events) {
      const arr = map.get(ev.date) ?? [];
      arr.push(ev);
      map.set(ev.date, arr);
    }
    for (const arr of map.values()) arr.sort((a, b) => a.kind.localeCompare(b.kind));
    return map;
  }, [events]);

  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const agendaDays = useMemo(() => {
    return Array.from(eventsByDate.keys())
      .filter((d) => d.startsWith(monthPrefix))
      .sort()
      .map((d) => ({ date: d, events: eventsByDate.get(d) ?? [] }));
  }, [eventsByDate, monthPrefix]);

  const hasMonthEvents = events.some((e) => e.date.startsWith(monthPrefix));

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  return (
    <ParentPageShell title={t("calendar")} subtitle={t("calendarSubtitle")}>
      {/* Filters + month header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <select
          aria-label={L("Anak", "Child")}
          value={selectedChild}
          onChange={(e) => setSelectedChild(e.target.value)}
          className="h-[50px] rounded-2xl border-2 border-[#E2E5EC] bg-white px-3.5 text-[15px] font-bold text-[#1F2937] outline-none"
        >
          <option value="all">{t("calAllChildren")}</option>
          {(children ?? []).map((k) => (
            <option key={k.id} value={k.id}>
              {k.full_name}
              {k.className ? ` · ${k.className}` : ""}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <span className="min-w-[150px] text-center font-heading text-2xl font-black text-[#1F2937]">
            {monthLabel} {cursor.year}
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={() => shiftMonth(-1)}
              aria-label={L("Bulan sebelum", "Previous month")}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-2xl border-2 border-[#E2E5EC] bg-white text-lg font-black text-[#1F2937] active:scale-[0.98]"
            >
              ‹
            </button>
            <button
              onClick={() => shiftMonth(1)}
              aria-label={L("Bulan berikut", "Next month")}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-2xl border-2 border-[#E2E5EC] bg-white text-lg font-black text-[#1F2937] active:scale-[0.98]"
            >
              ›
            </button>
            <button
              onClick={() => {
                const now = new Date();
                setCursor({ year: now.getFullYear(), month: now.getMonth() });
              }}
              className="h-[44px] rounded-2xl bg-[#2563EB] px-4 text-[15px] font-black text-white shadow-[0_4px_0_#1A47B0] active:scale-[0.98]"
            >
              {t("calToday")}
            </button>
          </div>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-3 rounded-3xl border-2 border-[#ECEEF3] bg-white p-6 font-bold text-[#5B6475]">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-[3px] border-[#2563EB] border-t-transparent" />
          {t("calLoading")}
        </div>
      )}

      {error && !loading && (
        <div className="rounded-3xl border-2 border-[#FFE4DE] bg-[#FFF5F3] p-6 font-bold text-[#B42318]">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Desktop: month grid */}
          <div className="hidden md:block">
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_KEYS.map((k) => (
                <div key={k} className="pb-1 text-center text-[13px] font-black text-[#5B6475]">
                  {t(k)}
                </div>
              ))}
              {gridDays.map((cell, i) => {
                const dayEvents = cell.inMonth ? (eventsByDate.get(cell.date) ?? []) : [];
                const isToday = cell.date === todayYmd;
                return (
                  <div
                    key={i}
                    className={`min-h-[104px] rounded-2xl border-2 p-1.5 ${
                      cell.inMonth
                        ? "border-[#ECEEF3] bg-white"
                        : "border-[#F3F5F9] bg-[#FAFBFC]"
                    }`}
                  >
                    {cell.day > 0 && (
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-black ${
                          isToday
                            ? "bg-[#2563EB] text-white"
                            : cell.inMonth
                              ? "text-[#1F2937]"
                              : "text-[#B6BCC8]"
                        }`}
                      >
                        {cell.day}
                      </span>
                    )}
                    <div className="mt-1 flex flex-col gap-1">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          onClick={() => setSelected(ev)}
                          className={`w-full truncate rounded-lg px-1.5 py-1 text-left text-[11px] font-bold leading-tight active:scale-[0.98] ${KIND_STYLE[ev.kind].card}`}
                        >
                          {ev.title}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="px-1 text-[10px] font-black text-[#5B6475]">
                          +{dayEvents.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Phones: agenda list grouped by date */}
          <div className="flex flex-col gap-3 md:hidden">
            {agendaDays.length === 0 ? (
              <div className="rounded-3xl border-2 border-[#ECEEF3] bg-white p-6 text-center font-bold text-[#5B6475]">
                {t("calEmpty")}
              </div>
            ) : (
              agendaDays.map(({ date, events: evs }) => (
                <div key={date} className="rounded-3xl border-2 border-[#ECEEF3] bg-white p-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${
                        date === todayYmd ? "bg-[#2563EB] text-white" : "bg-[#F1F2F6] text-[#1F2937]"
                      }`}
                    >
                      {Number(date.slice(8, 10))}
                    </span>
                    <span className="text-[15px] font-black text-[#1F2937]">
                      {t(DAY_KEYS[(new Date(date + "T00:00:00").getDay() + 6) % 7])}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {evs.map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => setSelected(ev)}
                        className={`rounded-xl px-3 py-2 text-left active:scale-[0.98] ${KIND_STYLE[ev.kind].card}`}
                      >
                        <span className="block text-[10px] font-black uppercase tracking-wide opacity-70">
                          {srcText(ev.source)}
                          {ev.time ? ` · ${ev.time}` : ""}
                        </span>
                        <span className="block text-[14px] font-black">{ev.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Empty state (desktop) */}
          {!hasMonthEvents && (
            <div className="hidden rounded-3xl border-2 border-[#ECEEF3] bg-white p-6 text-center font-bold text-[#5B6475] md:block">
              {t("calEmpty")}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-3xl border-2 border-[#ECEEF3] bg-white p-4">
            {(
              ["school", "class", "homework", "event", "payment", "consent"] as CalEvent["kind"][]
            ).map((k) => (
              <span key={k} className="flex items-center gap-2 text-[13px] font-bold text-[#374151]">
                <span className={`h-3 w-3 rounded-full ${KIND_STYLE[k].dot}`} />
                {t(KIND_STYLE[k].legendKey as Parameters<typeof t>[0])}
              </span>
            ))}
          </div>
        </>
      )}

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
            className="animate-pop-in max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-big bg-white p-6 sm:rounded-big"
          >
            <div className="flex items-start justify-between gap-3">
              <span className={`rounded-xl px-3 py-1.5 text-[13px] font-black ${KIND_STYLE[selected.kind].card}`}>
                {srcText(selected.source)}
                {selected.time ? ` · ${selected.time}` : ""}
              </span>
              <button
                onClick={() => setSelected(null)}
                aria-label={L("Tutup", "Close")}
                className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-xl font-extrabold text-[#5B6475] hover:bg-[#F1F2F6]"
              >
                ×
              </button>
            </div>
            <h3 className="mt-3 font-heading text-2xl font-black text-[#1F2937]">
              {selected.title}
            </h3>
            {selected.body && (
              <p className="mt-2 whitespace-pre-wrap text-[15px] font-semibold leading-[1.55] text-[#374151]">
                {selected.body}
              </p>
            )}
            <dl className="mt-4 grid gap-1.5 rounded-2xl bg-[#F8F9FB] p-4 text-[14px] font-bold text-[#374151]">
              <div className="flex gap-2">
                <dt className="text-[#5B6475]">{t("calDetailClass")}:</dt>
                <dd>{selected.source === "SEKOLAH" ? t("calDetailSchool") : selected.source}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-[#5B6475]">{t("calDetailSender")}:</dt>
                <dd>{senderText(selected.sender)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-[#5B6475]">{t("calDetailDate")}:</dt>
                <dd>
                  {selected.date.slice(8, 10)}/{selected.date.slice(5, 7)}/
                  {selected.date.slice(0, 4)}
                  {selected.endDate && selected.endDate !== selected.date
                    ? ` ${t("calUntil")} ${selected.endDate.slice(8, 10)}/${selected.endDate.slice(5, 7)}`
                    : ""}
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              {selected.consentFormId && (
                <a
                  href="/parent/consent"
                  className="flex h-[46px] items-center rounded-2xl bg-[#6D28D9] px-[18px] text-[15px] font-black text-white"
                >
                  {t("calAnswerForm")}
                </a>
              )}
              {selected.messageId && (
                <a
                  href="/parent/messages"
                  className="flex h-[46px] items-center rounded-2xl bg-[#2563EB] px-[18px] text-[15px] font-black text-white"
                >
                  {t("calOpenMessages")}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </ParentPageShell>
  );
}
