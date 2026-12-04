"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../../teacher/components/Icon";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { LanguageSwitcher } from "../../../lib/i18n/LanguageSwitcher";
import { LogoutButton } from "@/components/LogoutButton";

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

    return (
        <aside className="flex w-full flex-col gap-1.5 border-b-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-5 md:border-r-2 md:border-b-0 lg:w-[260px] lg:min-w-[220px] lg:max-w-[260px]">

            {/* Logo */}
            <Link
                href="/parent"
                className="mb-4 flex items-center gap-2.5 px-2 text-[#1F2937] no-underline"
            >
                <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#6D28D9] text-white">
                    <Icon name="logo" size={22} />
                </span>

                <span className="flex flex-col">
                    <span className="text-[21px] font-extrabold leading-tight">
                        Pesan Cikgu
                    </span>
                    <span className="text-xs font-extrabold text-[#5B6475]">
                        Portal ibu bapa
                    </span>
                </span>
            </Link>

            <div className="flex justify-end px-2 py-2">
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
                            className="flex h-12 shrink-0 items-center gap-3 rounded-2xl px-3.5 text-[15px] font-black whitespace-nowrap no-underline"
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

            {/* Child profile - temporary mock data */}
            <div className="mt-4 flex flex-col gap-1 rounded-[18px] bg-[#F1EBFF] p-3.5 lg:mx-2">
                <span className="text-xs font-black tracking-wide text-[#5B3A99]">
                    {t("childSection")}
                </span>

                <span className="text-2xl font-extrabold leading-tight text-[#3B1A78]">
                    Aisyah
                </span>

                <span className="text-[13px] font-extrabold text-[#5B3A99]">
                    {t("year")} 1 · {t("className")} 1 Arif
                </span>

                <span className="text-xs text-[#5B3A99]">
                    {t("sampleChildProfile")}
                </span>
            </div>

            {/* Parent information + logout */}
            <div className="mt-4 flex flex-col gap-2 px-2 lg:mt-auto">
                <span className="text-xs font-black text-[#5B6475]">
                    Portal Ibu Bapa · Pesan Cikgu
                </span>
                <LogoutButton
                    className="flex h-10 items-center justify-center rounded-xl bg-[#EAF2FF] px-3.5 text-sm font-extrabold text-[#1D4ED8]"
                    label={t("logout")}
                />
            </div>
        </aside>
    );
}