"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../../teacher/components/Icon";
import { BrandMark } from "@/components/BrandMark";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { LanguageSwitcher } from "../../../lib/i18n/LanguageSwitcher";
import { LogoutButton } from "@/components/LogoutButton";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import { childColor } from "@/lib/childColors";
import { useL } from "@/lib/i18n/useL";

interface SidebarChild {
  id: string;
  full_name: string;
  class_name: string | null;
}

const NAV = [
    { href: "/parent", label: "dashboard", icon: "dashboard" },
    { href: "/parent/children", label: "children", icon: "classroom" },
    { href: "/parent/bag", label: "schoolBag", icon: "bag" },
    { href: "/parent/messages", label: "messages", icon: "posts" },
    { href: "/parent/calendar", label: "calendar", icon: "evt" },
    { href: "/parent/consent", label: "consent", icon: "con" },
] as const;

export function ParentSidebar() {
    const pathname = usePathname();
    const { t } = useLanguage();
    const L = useL();
    const supabase = createClient();
    const [kids, setKids] = useState<SidebarChild[] | undefined>(undefined);
    const [parentName, setParentName] = useState<string | null>(null);

    useEffect(() => {
        async function loadKids() {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) {
                setKids([]);
                return;
            }
            // Parent display name from their profile row.
            const { data: profile } = await supabase
                .from("profiles")
                .select("full_name")
                .eq("id", user.id)
                .single();
            setParentName(profile?.full_name ?? null);
            // Child ids of this parent (RLS limits to own children anyway).
            const { data: links } = await supabase
                .from("parent_children")
                .select("child_id")
                .eq("parent_id", user.id);
            const ids = (links ?? []).map((l) => l.child_id);
            if (ids.length === 0) {
                setKids([]);
                return;
            }
            // full_name + class name via the classes FK.
            const { data: rows } = await supabase
                .from("children")
                .select("id, full_name, class_id, classes(name)")
                .in("id", ids)
                .order("full_name");
            setKids(
                (rows ?? []).map((r) => {
                    const cls = r.classes as unknown as { name?: string }[] | { name?: string } | null;
                    return {
                        id: r.id,
                        full_name: r.full_name,
                        class_name: (Array.isArray(cls) ? cls[0]?.name : cls?.name) ?? null,
                    };
                })
            );
        }
        loadKids();
    }, [supabase]);

    return (
        <aside className="flex w-full flex-col gap-1.5 border-b-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-3 lg:w-[260px] lg:min-w-[220px] lg:max-w-[260px] lg:border-r-2 lg:border-b-0 lg:py-5">

            {/* Logo — on phones BM/EN sits on the same row */}
            <div className="flex items-center justify-between gap-2 lg:mb-4 lg:block">
            <Link
                href="/parent"
                className="flex items-center gap-2.5 px-2 text-[#1F2937] no-underline"
            >
                <BrandMark size={40} />

                <span className="flex flex-col">
                    <span className="text-[21px] font-extrabold leading-tight">
                        Pesan Cikgu
                    </span>
                    <span className="text-xs font-extrabold text-[#5B6475]">
                        {L("Portal ibu bapa", "Parent portal")}
                    </span>
                </span>
            </Link>
            <div className="shrink-0 lg:hidden">
                <LanguageSwitcher />
            </div>
            </div>

            <div className="hidden justify-end px-2 py-2 lg:flex">
                <LanguageSwitcher />
            </div>

            {/* Navigation */}
            <nav className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
                {NAV.map((item) => {
                    const active = pathname === item.href;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className="flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-black whitespace-nowrap no-underline lg:h-12 lg:gap-3 lg:rounded-2xl lg:px-3.5 lg:text-[15px]"
                            style={
                                active
                                    ? { background: "#F1EBFF", color: "#6D28D9" }
                                    : { background: "transparent", color: "#374151" }
                            }
                        >
                            <Icon name={item.icon} />
                            {t(item.label)}
                        </Link>
                    );
                })}
            </nav>

            {/* Real children of this parent — desktop only; phones get the
                coloured child chips on each page instead. */}
            <div className="mt-4 hidden flex-col gap-2 rounded-[18px] bg-[#F1EBFF] p-3.5 lg:mx-2 lg:flex">
                <span className="text-xs font-black tracking-wide text-[#5B3A99]">
                    {t("childSection")}
                </span>
                {kids === undefined ? (
                    <span className="text-xs font-bold text-[#5B3A99]">{L("Sedang memuat…", "Loading…")}</span>
                ) : kids.length === 0 ? (
                    <span className="text-xs font-bold text-[#5B3A99]">
                        {L("Belum ada anak didaftarkan.", "No children registered yet.")}
                    </span>
                ) : (
                    kids.map((k, i) => (
                        <span key={k.id} className="flex items-start gap-2">
                            {/* Same colour as the child's chips on every page */}
                            <span
                                className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                                style={{ background: childColor(i).dot }}
                                aria-hidden="true"
                            />
                            <span className="flex flex-col">
                                <span className="text-base font-extrabold leading-tight text-[#3B1A78]">
                                    {k.full_name}
                                </span>
                                <span className="text-[13px] font-extrabold text-[#5B3A99]">
                                    {k.class_name ?? L("Tiada kelas", "No class")}
                                </span>
                            </span>
                        </span>
                    ))
                )}
            </div>

            {/* Parent information + logout */}
            <div className="mt-1 flex flex-row items-center justify-between gap-2 px-2 lg:mt-auto lg:flex-col lg:items-stretch">
                <span className="min-w-0 truncate text-xs font-black text-[#5B6475] lg:whitespace-normal">
                    {parentName
                        ? `${parentName} · ${L("Portal Ibu Bapa", "Parent Portal")}`
                        : L("Portal Ibu Bapa", "Parent Portal")}
                </span>
                <LogoutButton
                    className="flex h-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] px-3.5 text-sm font-extrabold text-[#1D4ED8] lg:h-10"
                    label={t("logout")}
                />
            </div>
        </aside>
    );
}