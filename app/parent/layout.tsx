import type { Metadata } from "next";
import { Nunito, Baloo_2 } from "next/font/google";
import { ParentSidebar } from "./components/ParentSidebar";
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

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${nunito.variable} ${baloo.variable} pp-scope flex min-h-screen flex-col lg:flex-row`}
    >
      <ParentSidebar />
      {children}
    </div>
  );
}