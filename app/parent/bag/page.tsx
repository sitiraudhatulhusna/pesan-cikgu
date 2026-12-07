"use client";

import { useEffect, useMemo, useState } from "react";
import { ParentPageShell } from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { friendlyError } from "@/lib/errors";
import { malaysiaDate } from "@/lib/date";
import { childColor, shortName, type ChildColor } from "@/lib/childColors";

interface Kid {
  id: string;
  full_name: string;
  className: string;
  color: ChildColor;
}

interface BagItem {
  id: string;
  label: string;
  is_packed: boolean;
  child_id: string;
  source_message_id: string | null;
}

interface SourceMessage {
  id: string;
  title: string;
  body: string;
}

/**
 * Tomorrow's school bag, one card per child (own colour, name, class and
 * progress), so a parent with several children never mixes up whose item it
 * is. Items are grouped under the teacher message they came from, with the
 * teacher's note shown inline.
 */
export default function BagPage() {
  const { t, language } = useLanguage();
  const isMalay = language === "ms";
  const supabase = createClient();
  const [kids, setKids] = useState<Kid[]>([]);
  const [items, setItems] = useState<BagItem[]>([]);
  const [sources, setSources] = useState<Map<string, SourceMessage>>(new Map());
  const [selected, setSelected] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const forDate = malaysiaDate(1);
  const dateLabel = new Intl.DateTimeFormat(isMalay ? "ms-MY" : "en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${forDate}T00:00:00+08:00`));

  useEffect(() => {
    async function loadBag() {
      setLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError(isMalay ? "Sila log masuk." : "Please log in.");
        setLoading(false);
        return;
      }

      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);
      const childIds = (links ?? []).map((l) => l.child_id as string);
      if (childIds.length === 0) {
        setKids([]);
        setItems([]);
        setLoading(false);
        return;
      }

      const { data: kidRows } = await supabase
        .from("children")
        .select("id, full_name, classes(name)")
        .in("id", childIds)
        .order("full_name");
      setKids(
        ((kidRows ?? []) as unknown as {
          id: string;
          full_name: string;
          classes: { name: string } | { name: string }[] | null;
        }[]).map((k, i) => ({
          id: k.id,
          full_name: k.full_name,
          className:
            (Array.isArray(k.classes) ? k.classes[0]?.name : k.classes?.name) ?? "—",
          color: childColor(i),
        })),
      );

      // Tomorrow in Malaysia time (toISOString() is UTC and gave TODAY's
      // date between midnight and 8 am).
      const { data, error } = await supabase
        .from("bag_items")
        .select("id, label, is_packed, child_id, source_message_id")
        .in("child_id", childIds)
        .eq("for_date", forDate)
        .order("label");

      if (error) {
        setError(friendlyError(error));
        setLoading(false);
        return;
      }

      // Teacher messages behind the items (also hides items whose message
      // was deleted — soft delete keeps the bag rows in the database).
      const rows = (data ?? []) as BagItem[];
      const sourceIds = [
        ...new Set(rows.map((r) => r.source_message_id).filter((id): id is string => !!id)),
      ];
      const live = new Map<string, SourceMessage>();
      if (sourceIds.length > 0) {
        const { data: msgs } = await supabase
          .from("messages")
          .select("id, title, body")
          .in("id", sourceIds)
          .is("deleted_at", null);
        for (const m of msgs ?? []) live.set(m.id as string, m as SourceMessage);
      }
      setSources(live);
      setItems(rows.filter((r) => !r.source_message_id || live.has(r.source_message_id)));
      setLoading(false);
    }

    loadBag();
  }, [supabase, forDate]);

  async function togglePacked(item: BagItem) {
    const next = !item.is_packed;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_packed: next } : i))
    );
    const { error } = await supabase
      .from("bag_items")
      .update({ is_packed: next })
      .eq("id", item.id);
    if (error) {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, is_packed: !next } : i))
      );
      setError(friendlyError(error));
    }
  }

  const byChild = useMemo(() => {
    const map = new Map<string, BagItem[]>();
    for (const item of items) {
      const list = map.get(item.child_id) ?? [];
      list.push(item);
      map.set(item.child_id, list);
    }
    return map;
  }, [items]);

  const visibleKids = selected === "all" ? kids : kids.filter((k) => k.id === selected);

  return (
    <ParentPageShell title={t("schoolBag")} subtitle={t("bagSubtitle")}>
      <p className="-mt-4 mb-5 inline-flex rounded-full bg-[#F1EBFF] px-3.5 py-1.5 text-sm font-black text-[#5B21B6]">
        🎒 {isMalay ? "Untuk" : "For"} {dateLabel}
      </p>

      {loading ? (
        <p className="p-5 text-sm text-gray-500">{isMalay ? "Sedang memuatkan…" : "Loading…"}</p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
      ) : kids.length === 0 ? (
        <p className="rounded-2xl bg-[#F8F7FB] p-6 text-center font-bold text-[#5B6475]">
          {isMalay
            ? "Belum ada anak didaftarkan. Tambah anak di halaman Anak Saya."
            : "No children registered yet. Add a child under My Children."}
        </p>
      ) : (
        <>
          {/* Child chips with per-child progress */}
          {kids.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={selected === "all"}
                onClick={() => setSelected("all")}
                className={`h-10 rounded-full border-2 px-4 text-sm font-black ${
                  selected === "all"
                    ? "border-[#1F2937] bg-[#1F2937] text-white"
                    : "border-[#ECEEF3] bg-white text-[#1F2937]"
                }`}
              >
                {isMalay ? "Semua anak" : "All children"}
              </button>
              {kids.map((k) => {
                const list = byChild.get(k.id) ?? [];
                const packed = list.filter((i) => i.is_packed).length;
                const active = selected === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelected(k.id)}
                    className="flex h-10 items-center gap-2 rounded-full border-2 px-4 text-sm font-black"
                    style={{
                      background: active ? k.color.dot : k.color.bg,
                      borderColor: active ? k.color.dot : k.color.border,
                      color: active ? "#fff" : k.color.fg,
                    }}
                  >
                    {shortName(k.full_name)}
                    <span className="rounded-full bg-white/80 px-2 text-xs" style={{ color: k.color.fg }}>
                      {list.length ? `${packed}/${list.length}` : "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {visibleKids.map((k) => {
              const list = byChild.get(k.id) ?? [];
              const packed = list.filter((i) => i.is_packed).length;
              const pct = list.length ? Math.round((packed / list.length) * 100) : 0;

              // Group this child's items by the teacher message they came from.
              const groups = new Map<string, BagItem[]>();
              for (const item of list) {
                const key = item.source_message_id ?? "own";
                const g = groups.get(key) ?? [];
                g.push(item);
                groups.set(key, g);
              }

              return (
                <section
                  key={k.id}
                  className="overflow-hidden rounded-2xl border-2 bg-white"
                  style={{ borderColor: k.color.border }}
                >
                  <header
                    className="flex items-center gap-3 px-4 py-3.5"
                    style={{ background: k.color.bg }}
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-black text-white"
                      style={{ background: k.color.dot }}
                      aria-hidden="true"
                    >
                      {k.full_name.charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-black" style={{ color: k.color.fg }}>
                        {k.full_name}
                      </span>
                      <span className="block text-xs font-bold text-[#5B6475]">
                        {isMalay ? "Kelas" : "Class"} {k.className}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-sm font-black" style={{ color: k.color.fg }}>
                      {list.length
                        ? `${packed}/${list.length} ${isMalay ? "siap" : "packed"}`
                        : ""}
                    </span>
                  </header>

                  {list.length > 0 && (
                    <div className="h-1.5 w-full bg-[#F3F5F9]">
                      <div
                        className="h-full transition-all"
                        style={{ width: `${pct}%`, background: k.color.dot }}
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-4 p-4">
                    {list.length === 0 ? (
                      <p className="m-0 rounded-xl bg-[#F8F7FB] p-4 text-center text-sm font-bold text-[#5B6475]">
                        {isMalay
                          ? `Tiada barang perlu dibawa ${shortName(k.full_name)} esok.`
                          : `Nothing extra for ${shortName(k.full_name)} tomorrow.`}
                      </p>
                    ) : (
                      [...groups.entries()].map(([key, groupItems]) => {
                        const src = key === "own" ? null : sources.get(key);
                        return (
                          <div key={key} className="flex flex-col gap-2">
                            <div>
                              <p className="m-0 text-xs font-black tracking-wide text-[#5B6475]">
                                {src
                                  ? `${isMalay ? "DARIPADA CIKGU" : "FROM TEACHER"} · ${src.title}`
                                  : isMalay
                                    ? "TAMBAHAN SAYA"
                                    : "MY OWN ITEMS"}
                              </p>
                              {src?.body && (
                                <p className="m-0 mt-1 rounded-lg bg-[#FBFCFE] px-3 py-2 text-xs font-semibold text-[#4B5563]">
                                  {src.body}
                                </p>
                              )}
                            </div>
                            <ul className="m-0 flex list-none flex-col gap-2 p-0">
                              {groupItems.map((item) => (
                                <li key={item.id}>
                                  <label
                                    className="flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-white p-3"
                                    style={{
                                      borderColor: item.is_packed ? k.color.dot : "#ECEEF3",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={item.is_packed}
                                      onChange={() => togglePacked(item)}
                                      className="h-5 w-5"
                                      style={{ accentColor: k.color.dot }}
                                    />
                                    <span
                                      className={`text-sm font-extrabold ${
                                        item.is_packed ? "text-[#9299A6] line-through" : "text-[#1F2937]"
                                      }`}
                                    >
                                      {item.label}
                                    </span>
                                  </label>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </ParentPageShell>
  );
}
