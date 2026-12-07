import type { Metadata } from "next";
import { Suspense } from "react";
import { Nunito, Baloo_2 } from "next/font/google";
import { ParentSidebar } from "./components/ParentSidebar";
import { requireRole } from "@/lib/auth/gate";
import "./parent.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

const baloo = Baloo_2({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-baloo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pesan Cikgu – Portal Ibu Bapa",
  description: "Portal ibu bapa Pesan Cikgu",
};

function Gate() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <p className="text-sm font-extrabold text-[#5B6475]">Sedang memuat… · Loading…</p>
    </div>
  );
}

async function ParentGate({ children }: { children: React.ReactNode }) {
  await requireRole("parent");
  return <>{children}</>;
}

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<Gate />}>
      <div
        className={`${nunito.variable} ${baloo.variable} pp-scope flex min-h-screen flex-col lg:flex-row`}
      >
        <ParentSidebar />
        <ParentGate>{children}</ParentGate>
      </div>
    </Suspense>
  );
}
