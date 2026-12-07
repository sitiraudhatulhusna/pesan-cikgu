"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const NAV: Array<{ href: string; labelKey: "tDashboard" | "tMyPosts" | "tCreate" | "tMyClass" | "tAssignments"; icon: IconName }> = [
  { href: "/teacher", labelKey: "tDashboard", icon: "dashboard" },
  { href: "/teacher/posts", labelKey: "tMyPosts", icon: "posts" },
  { href: "/teacher/create", labelKey: "tCreate", icon: "plus" },
  { href: "/teacher/class", labelKey: "tMyClass", icon: "classroom" },
  { href: "/teacher/assignments", labelKey: "tAssignments", icon: "assignments" },
];

// Exact-match active state so /teacher/posts doesn't also match /teacher.
function isActive(pathname: string, href: string) {
  return pathname === href;
}

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <nav className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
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
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
