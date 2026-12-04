"use client";

import { useEffect, useState } from "react";
import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

type Child = {
  id: string;
  full_name: string;
  class_id: string | null;
};

export default function ChildrenPage() {
  const supabase = createClient();
  const { language } = useLanguage();

  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isMalay = language === "ms";

  useEffect(() => {
    async function loadChildren() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError(
          isMalay
            ? "Sila log masuk untuk melihat maklumat anak."
            : "Please log in to view your children's information."
        );
        setLoading(false);
        return;
      }

      const { data: links, error: linkError } =
        await supabase
          .from("parent_children")
          .select("child_id")
          .eq("parent_id", user.id);

      if (linkError) {
        setError(linkError.message);
        setLoading(false);
        return;
      }

      const childIds = (links || []).map(
        (item) => item.child_id
      );

      if (childIds.length === 0) {
        setChildren([]);
        setLoading(false);
        return;
      }

      const { data, error: childError } = await supabase
        .from("children")
        .select("id, full_name, class_id")
        .in("id", childIds);

      if (childError) {
        setError(childError.message);
      } else {
        setChildren(data || []);
      }

      setLoading(false);
    }

    loadChildren();
  }, [isMalay]);

  return (
    <ParentPageShell
      title={isMalay ? "Anak Saya" : "My Children"}
      subtitle={
        isMalay
          ? "Lihat profil dan maklumat persekolahan anak anda."
          : "View your children's profiles and school information."
      }
    >
      {loading ? (
        <p className="p-5 text-sm text-gray-500">
          {isMalay ? "Sedang memuatkan..." : "Loading..."}
        </p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      ) : children.length === 0 ? (
        <ParentCard title={isMalay ? "Profil Anak" : "Child Profiles"}>
          <EmptyState
            text={
              isMalay
                ? "Tiada anak dihubungkan dengan akaun anda buat masa ini."
                : "No children are currently linked to your account."
            }
          />
        </ParentCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {children.map((child) => (
            <ParentCard
              key={child.id}
              title={isMalay ? "Profil Anak" : "Child Profile"}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F1EBFF] text-2xl font-black text-[#6D28D9]">
                  {child.full_name?.charAt(0) || "?"}
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-[#3B1A78]">
                    {child.full_name}
                  </h3>

                  <p className="text-sm text-gray-500">
                    {isMalay ? "ID Murid" : "Student ID"}:{" "}
                    {child.id.slice(0, 8)}
                  </p>
                </div>
              </div>
            </ParentCard>
          ))}
        </div>
      )}
    </ParentPageShell>
  );
}