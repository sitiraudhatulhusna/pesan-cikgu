"use client";

import type { ReactNode } from "react";
import { useL } from "@/lib/i18n/useL";

export function ParentPageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="min-w-0 flex-1 bg-white px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto w-full max-w-[1120px]">
        <div className="mb-8">
          <p className="text-sm font-extrabold text-[#6D28D9]">
            <PortalLabel />
          </p>
          <h1 className="pp-heading mt-2 text-3xl font-extrabold">
            {title}
          </h1>
          <p className="mt-2 text-[#5B6475]">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}

export function ParentCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#E9E5F2] bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-extrabold text-[#3B1A78]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-[#F8F7FB] px-4 py-8 text-center">
      <p className="font-bold text-[#5B6475]">{text}</p>
    </div>
  );
}

/** "PESAN CIKGU · PORTAL IBU BAPA" / "PESAN CIKGU · PARENT PORTAL". */
function PortalLabel() {
  const L = useL();
  return <>PESAN CIKGU · {L("PORTAL IBU BAPA", "PARENT PORTAL")}</>;
}
