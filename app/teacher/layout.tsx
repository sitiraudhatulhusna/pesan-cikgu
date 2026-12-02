import type { Metadata } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { Sidebar } from "./components/Sidebar";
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

export default function TeacherLayout({
  children,
}: LayoutProps<"/teacher">) {
  return (
    <div
      className={`${nunito.variable} ${baloo.variable} tp-scope flex min-h-screen flex-col lg:flex-row`}
    >
      <Sidebar />
      {children}
    </div>
  );
}
