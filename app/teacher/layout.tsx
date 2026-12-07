import type { Metadata } from "next";
import { Suspense } from "react";
import { Baloo_2, Nunito } from "next/font/google";
import { Sidebar } from "./components/Sidebar";
import { requireRole } from "@/lib/auth/gate";
import "./teacher.css";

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
  title: "Pesan Cikgu – Portal Cikgu",
  description: "Portal cikgu Pesan Cikgu",
};

function Gate() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <p className="text-sm font-extrabold text-[#5B6475]">Sedang memuat… · Loading…</p>
    </div>
  );
}

async function TeacherGate({ children }: { children: React.ReactNode }) {
  await requireRole("teacher");
  return <>{children}</>;
}

export default function TeacherLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Gate />}>
      <div
        className={`${nunito.variable} ${baloo.variable} tp-scope flex min-h-screen flex-col lg:flex-row`}
      >
        <Sidebar />
        <TeacherGate>{children}</TeacherGate>
      </div>
    </Suspense>
  );
}
