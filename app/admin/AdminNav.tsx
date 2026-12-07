"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/admin", label: "Papan pemuka", dot: "bg-[#6D28D9]" },
  { href: "/admin/kelas", label: "Kelas & akaun", dot: "bg-[#8B5CF6]" },
  { href: "/admin/notis", label: "Notis sekolah", dot: "bg-[#F59E0B]" },
  { href: "/admin/cikgu", label: "Pengesahan cikgu", dot: "bg-[#10B981]" },
];

export function AdminNav({ layout }: { layout: "side" | "top" }) {
  const pathname = usePathname();

  return (
    <>
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        const base =
          layout === "side"
            ? "flex h-[46px] w-full items-center gap-2.5 rounded-[14px] px-3.5 text-left text-[15px] font-extrabold"
            : "flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-extrabold";
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`${base} ${
              active
                ? "bg-[#F1EBFF] text-[#6D28D9]"
                : "text-[#374151] hover:bg-[#F3F5F9]"
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-[4px] ${item.dot}`} />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
