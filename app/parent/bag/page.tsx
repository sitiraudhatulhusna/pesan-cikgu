"use client";

import { useEffect, useState } from "react";
import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

interface BagItem {
  id: string;
  label: string;
  for_date: string;
  is_packed: boolean;
  child_id: string;
  children: { full_name: string } | null;
}

export default function BagPage() {
  const { t } = useLanguage();
  const supabase = createClient();
  const [items, setItems] = useState<BagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadBag() {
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

      // Tomorrow's date (local, yyyy-mm-dd).
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const forDate = tomorrow.toISOString().slice(0, 10);

      // This parent's child ids, then their bag items for tomorrow.
      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);

      const childIds = (links ?? []).map((l) => l.child_id);
      if (childIds.length === 0) {
        setItems([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("bag_items")
        .select("id, label, for_date, is_packed, child_id, children(full_name)")
        .in("child_id", childIds)
        .eq("for_date", forDate)
        .order("label");

      if (error) {
        setError(error.message);
      } else {
        setItems((data as unknown as BagItem[]) ?? []);
      }
      setLoading(false);
    }

    loadBag();
  }, [supabase]);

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
      setError(error.message);
    }
  }

  return (
    <ParentPageShell
      title={t("schoolBag")}
      subtitle={t("bagSubtitle")}
    >
      {loading ? (
        <p className="p-5 text-sm text-gray-500">Sedang memuatkan…</p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
      ) : items.length === 0 ? (
        <ParentCard title={t("requirementsList")}>
          <EmptyState text={t("noItemsFromTeacher")} />
        </ParentCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <ParentCard title={t("requirementsList")}>
            <ul className="flex flex-col gap-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E9E5F2] bg-white p-3"
                >
                  <span className="flex flex-col">
                    <span className="text-sm font-extrabold text-[#1F2937]">
                      {item.label}
                    </span>
                    <span className="text-xs text-[#6B6480]">
                      {item.children?.full_name ?? ""}
                    </span>
                  </span>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-[#6D28D9]">
                    <input
                      type="checkbox"
                      checked={item.is_packed}
                      onChange={() => togglePacked(item)}
                      className="h-5 w-5 accent-[#6D28D9]"
                    />
                    {item.is_packed ? "✓" : ""}
                  </label>
                </li>
              ))}
            </ul>
          </ParentCard>

          <ParentCard title={t("homework")}>
            <EmptyState text={t("noTasks")} />
          </ParentCard>
        </div>
      )}

      <div className="mt-5">
        <ParentCard title={t("teacherNotes")}>
          <EmptyState text={t("preparationNotes")} />
        </ParentCard>
      </div>
    </ParentPageShell>
  );
}
