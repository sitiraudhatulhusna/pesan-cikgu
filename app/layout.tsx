import type { Metadata } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import "./globals.css";

import { LanguageProvider, LandingLanguageBridge } from "../lib/i18n/LanguageProvider";
import { AuthProvider } from "@/services/AuthProvider";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Pesan Cikgu — Semua pesanan cikgu, dalam satu tempat",
  description:
    "Kerja rumah, borang kebenaran, yuran dan aktiviti anak tersusun ikut tarikh akhir. Untuk sekolah rendah di Malaysia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (

   <html
  lang="ms"
  className={`${baloo.variable} ${nunito.variable} h-full antialiased`}
>
  <body className="min-h-full flex flex-col">
    <LanguageProvider>
      <LandingLanguageBridge>
      <AuthProvider>{children}</AuthProvider>
      </LandingLanguageBridge>
    </LanguageProvider>
  </body>
</html>
  );
}
