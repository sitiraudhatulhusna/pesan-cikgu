import type { Metadata } from "next";
import { Suspense } from "react";
import { Baloo_2, Nunito } from "next/font/google";
import { AdminNav } from "./AdminNav";
import { NoticesProvider } from "./NoticesContext";
import { LogoutButton } from "@/components/LogoutButton";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitcher } from "@/lib/i18n/LanguageSwitcher";
import { requireAdmin } from "./gate";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import "../globals.css";

const baloo = Baloo_2({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-baloo",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "Pesan Cikgu – Admin sekolah",
};

function Logo() {
  return <BrandMark size={40} />;
}

function Brand({ name }: { name?: string }) {
  return (
    <span className="flex flex-col">
      <span
        className="text-[21px] font-extrabold leading-[1.1]"
        style={{ fontFamily: "var(--font-baloo), var(--font-nunito), sans-serif" }}
      >
        Pesan Cikgu
      </span>
      <span className="text-xs font-bold text-[#5B6475]">Admin{name ? ` · ${name}` : ""}</span>
    </span>
  );
}

function PortalLinks({ className }: { className?: string }) {
  return (
    <>
      <LogoutButton
        className={`flex h-[42px] items-center rounded-xl px-3.5 text-sm font-extrabold no-underline bg-[#F1EBFF] text-[#6D28D9] ${className ?? ""}`}
      />
    </>
  );
}

function AdminSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-white md:flex-row">
      <aside className="hidden w-[248px] shrink-0 flex-col gap-3 border-r-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-6 md:flex">
        <div className="flex items-center gap-2.5 px-2 pb-4">
          <div className="h-10 w-10 animate-pulse rounded-[13px] bg-[#ECEEF3]" />
          <div className="flex flex-col gap-1.5">
            <div className="h-4 w-28 animate-pulse rounded bg-[#ECEEF3]" />
            <div className="h-3 w-36 animate-pulse rounded bg-[#ECEEF3]" />
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[46px] animate-pulse rounded-[14px] bg-[#ECEEF3]" />
        ))}
      </aside>
      <main className="min-w-0 flex-1 px-5 pb-10 pt-7 md:px-8">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-[22px]">
          <div className="h-9 w-72 animate-pulse rounded bg-[#ECEEF3]" />
          <div className="flex flex-wrap gap-3.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 min-w-[200px] flex-1 animate-pulse rounded-[22px] bg-[#ECEEF3]" />
            ))}
          </div>
          <div className="h-72 w-full animate-pulse rounded-3xl bg-[#ECEEF3]" />
        </div>
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  // Teacher sign-ups waiting for approval → banner on every admin page.
  const supabase = await createClient();
  const { count: pendingTeachers } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "teacher")
    .eq("status", "pending");

  return (
    <div
      className={`${nunito.variable} ${baloo.variable} flex min-h-screen flex-col bg-white text-[#1F2937] md:flex-row`}
      style={{ fontFamily: "var(--font-nunito), system-ui, sans-serif" }}
    >
      <NoticesProvider>
      {/* Top bar on phones/tablets: brand, tabs, log out stacked as rows */}
      <header className="flex flex-col gap-2 border-b-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <Logo />
          <Brand name={admin.full_name} />
        </div>
        <nav className="flex gap-1.5 overflow-x-auto">
          <AdminNav layout="top" />
        </nav>
        <div className="flex items-center justify-between gap-1.5">
          <LanguageSwitcher />
          <div className="flex gap-1.5">
            <PortalLinks />
          </div>
        </div>
      </header>

      {/* Side menu on desktop */}
      <aside className="hidden w-[248px] shrink-0 flex-col gap-1.5 border-r-2 border-[#F1F2F6] bg-[#FBFCFE] px-4 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-2 pb-4">
          <Logo />
          <Brand name={admin.full_name} />
        </div>
        <AdminNav layout="side" />
        <div className="flex justify-start px-2 pt-2">
          <LanguageSwitcher />
        </div>
        <div className="min-h-6 flex-1" />
        <div className="px-2 pb-1 text-xs font-black text-[#5B6475]">{admin.full_name}</div>
        <PortalLinks />
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-10 pt-6 md:px-7 md:pb-10">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
          {(pendingTeachers ?? 0) > 0 && (
            <Link
              href="/admin/cikgu"
              className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm font-extrabold text-[#8A4B08]"
            >
              <span>⏳ {pendingTeachers} akaun cikgu menunggu pengesahan</span>
              <span className="underline">Semak →</span>
            </Link>
          )}
          {children}
        </div>
      </main>
      </NoticesProvider>
    </div>
  );
}
