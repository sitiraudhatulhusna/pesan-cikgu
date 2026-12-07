"use client";

import { useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { useAuth, portalPath } from "@/services/AuthProvider";
import type { AuthMode } from "@/components/auth/AuthModal";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-xl text-white">
        💬
      </span>
      <span className="font-heading text-lg font-extrabold text-ink sm:text-xl">
        Pesan Cikgu
      </span>
    </span>
  );
}

export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, toggle } = useLang();
  return (
    <button
      onClick={toggle}
      aria-label="BM / EN"
      className={`rounded-pill border-2 px-4 py-2 text-sm font-extrabold ${
        dark ? "border-white/40 text-white" : "border-line text-ink"
      } hover:bg-white/10`}
    >
      {lang === "ms" ? "BM" : "EN"}
    </button>
  );
}

export function Header({
  onAuth,
}: {
  onAuth: (mode: AuthMode, role: null) => void;
}) {
  const { t } = useLang();
  const { session, ready } = useAuth();
  const [open, setOpen] = useState(false);

  const nav = [
    { href: "#ciri-ciri", label: t.navFeatures },
    { href: "#cara", label: t.navHow },
    { href: "#untuk-siapa", label: t.navWho },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line-soft bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" aria-label={t.appName}>
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="font-extrabold text-muted hover:text-ink"
            >
              {n.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <LangToggle />
          {ready && session ? (
            <Link
              href={portalPath(session.role)}
              className="btn-chunky rounded-pill bg-parent px-5 py-2.5 font-extrabold text-parent-text"
              style={{ boxShadow: "0 5px 0 #d9a21a" }}
            >
              {t.enterPortal}
            </Link>
          ) : ready ? (
            <>
              <button
                onClick={() => onAuth("login", null)}
                className="rounded-pill border-2 border-primary px-5 py-2.5 font-extrabold text-primary hover:bg-primary/5"
              >
                {t.login}
              </button>
              <button
                onClick={() => onAuth("signup", null)}
                className="btn-chunky rounded-pill bg-parent px-5 py-2.5 font-extrabold text-parent-text"
                style={{ boxShadow: "0 5px 0 #d9a21a" }}
              >
                {t.register}
              </button>
            </>
          ) : null}
        </div>
        {/* Mobile/tablet: compact Log masuk / Masuk portal next to the hamburger. */}
        <div className="flex items-center justify-end gap-2 md:hidden">
          {ready && session ? (
            <Link
              href={portalPath(session.role)}
              className="flex h-11 items-center justify-center rounded-[14px] border-2 border-[#E2E5EC] bg-white px-3.5 text-[15px] font-extrabold text-ink"
            >
              {t.enterPortal}
            </Link>
          ) : ready ? (
            <button
              onClick={() => onAuth("login", null)}
              className="flex h-11 items-center justify-center rounded-[14px] border-2 border-[#E2E5EC] bg-white px-3.5 text-[15px] font-extrabold text-ink"
            >
              {t.login}
            </button>
          ) : null}
          <button
            className="flex h-11 w-11 items-center justify-center rounded-input border-2 border-line text-xl"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>
      {open && (
        <div className="animate-pop-in grid gap-3 border-t border-line-soft px-4 py-4 md:hidden">
          {nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="font-extrabold text-muted"
            >
              {n.label}
            </a>
          ))}
          <div className="flex items-center gap-3 pt-2">
            <LangToggle />
            {ready && session ? (
              <Link
                href={portalPath(session.role)}
                className="flex-1 rounded-pill bg-parent px-5 py-2.5 text-center font-extrabold text-parent-text"
              >
                {t.enterPortal}
              </Link>
            ) : ready ? (
              <>
                <button
                  onClick={() => {
                    setOpen(false);
                    onAuth("login", null);
                  }}
                  className="flex-1 rounded-pill border-2 border-primary px-5 py-2.5 font-extrabold text-primary"
                >
                  {t.login}
                </button>
                <button
                  onClick={() => {
                    setOpen(false);
                    onAuth("signup", null);
                  }}
                  className="flex-1 rounded-pill bg-parent px-5 py-2.5 font-extrabold text-parent-text"
                >
                  {t.register}
                </button>
              </>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}

export function Hero({
  onAuth,
}: {
  onAuth: (mode: AuthMode, role: "parent" | "teacher") => void;
}) {
  const { t } = useLang();
  return (
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <div className="relative overflow-hidden rounded-big bg-primary px-6 py-12 text-white md:px-14 md:py-16">
        {/* decorative circles */}
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/10" />
        <div aria-hidden className="absolute right-1/3 top-10 h-16 w-16 rounded-full bg-pink/60" />

        <div className="relative grid items-center gap-10 md:grid-cols-2">
          <div className="animate-fade-up">
            <span className="inline-block rounded-pill bg-white/15 px-4 py-1.5 text-sm font-extrabold">
              {t.heroBadge}
            </span>
            <h1 className="mt-4 font-heading text-4xl leading-tight md:text-5xl">
              {t.heroTitle}
            </h1>
            <p className="mt-4 max-w-lg font-semibold text-white/85">
              {t.heroText}
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <button
                onClick={() => onAuth("signup", "parent")}
                className="btn-chunky rounded-pill bg-parent px-7 py-3.5 font-extrabold text-parent-text"
                style={{ boxShadow: "0 6px 0 #d9a21a" }}
              >
                {t.heroCtaParent}
              </button>
              <button
                onClick={() => onAuth("signup", "teacher")}
                className="btn-chunky rounded-pill bg-white px-7 py-3.5 font-extrabold text-ink"
                style={{ boxShadow: "0 6px 0 #d6dae3" }}
              >
                {t.heroCtaTeacher}
              </button>
            </div>
            <p className="mt-4 text-sm font-bold text-white/70">{t.heroNote}</p>
          </div>

          {/* phone mockup */}
          <div className="relative mx-auto w-full max-w-xs">
            <div className="animate-float-slow rounded-big border-8 border-[#12205c] bg-white p-4 text-ink shadow-2xl">
              <p className="font-heading text-lg font-extrabold">{t.heroGreeting}</p>
              <p className="text-sm font-semibold text-muted">{t.heroGreetingSub}</p>
              <div className="mt-3 rounded-card bg-parent-light p-4">
                <p className="font-extrabold text-parent-text">{t.heroChecklistTitle}</p>
                <ul className="mt-2 grid gap-1.5 text-sm font-bold text-parent-text">
                  <li>✅ {t.heroCheckItem1}</li>
                  <li>✅ {t.heroCheckItem2}</li>
                  <li>⬜ {t.heroCheckItem3}</li>
                </ul>
              </div>
              <div className="mt-3 grid gap-2">
                <div className="rounded-card border-2 border-line p-3">
                  <p className="text-sm font-extrabold">{t.heroCard1Title}</p>
                  <p className="text-xs font-bold text-red-500">{t.heroCard1Due}</p>
                </div>
                <div className="rounded-card border-2 border-line p-3">
                  <p className="text-sm font-extrabold">{t.heroCard2Title}</p>
                  <p className="text-xs font-bold text-muted">{t.heroCard2Due}</p>
                </div>
              </div>
            </div>
            <div className="animate-float-slower absolute -left-16 top-16 hidden rounded-card bg-white p-3 text-xs font-extrabold text-ink shadow-xl sm:block">
              🔔 {t.heroFloat1}
            </div>
            <div className="animate-float-slow absolute -right-10 bottom-10 hidden w-44 rounded-card bg-white p-3 text-xs font-extrabold text-ink shadow-xl sm:block">
              {t.heroFloat2}
              <div className="mt-2 h-2.5 w-full rounded-pill bg-soft">
                <div className="h-full w-[81%] rounded-pill bg-success" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Problems() {
  const { t } = useLang();
  const cards = [
    { n: "01", title: t.problem1Title, text: t.problem1Text, emoji: "📱" },
    { n: "02", title: t.problem2Title, text: t.problem2Text, emoji: "📄" },
    { n: "03", title: t.problem3Title, text: t.problem3Text, emoji: "😵‍💫" },
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-center font-heading text-3xl md:text-4xl">
        {t.problemsTitle}
      </h2>
      <p className="mt-2 text-center font-semibold text-muted">{t.problemsSub}</p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {cards.map((c, i) => (
          <div
            key={c.n}
            className="animate-fade-up rounded-card border-2 border-line bg-white p-7"
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <span className="font-heading text-3xl text-primary/30">{c.n}</span>
            <div className="mt-2 text-4xl">{c.emoji}</div>
            <h3 className="mt-3 text-xl">{c.title}</h3>
            <p className="mt-2 font-semibold text-muted">{c.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const FEATURE_ICONS = ["🗂️", "📅", "🗓️", "🔔", "👁️", "✍️", "🔍", "🎯"];

export function Features() {
  const { t } = useLang();
  const features = [
    { title: t.feature1Title, text: t.feature1Text },
    { title: t.feature2Title, text: t.feature2Text },
    { title: t.feature3Title, text: t.feature3Text },
    { title: t.feature4Title, text: t.feature4Text },
    { title: t.feature5Title, text: t.feature5Text },
    { title: t.feature6Title, text: t.feature6Text },
    { title: t.feature7Title, text: t.feature7Text },
    { title: t.feature8Title, text: t.feature8Text },
  ];
  return (
    <section id="ciri-ciri" className="scroll-mt-20 bg-soft py-16">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center font-heading text-3xl md:text-4xl">
          {t.featuresTitle}
        </h2>
        <p className="mt-2 text-center font-semibold text-muted">{t.featuresSub}</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="animate-fade-up rounded-card border-2 border-line-soft bg-white p-6"
              style={{ animationDelay: `${(i % 4) * 0.07}s` }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-2xl">
                {FEATURE_ICONS[i]}
              </div>
              <h3 className="mt-3 text-lg">{f.title}</h3>
              <p className="mt-1.5 text-sm font-semibold text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const { t } = useLang();
  const steps = [
    { title: t.howStep1, text: t.howStep1Text, role: t.roleTeacher },
    { title: t.howStep2, text: t.howStep2Text, role: t.roleParent },
    { title: t.howStep3, text: t.howStep3Text, role: t.roleParent },
    { title: t.howStep4, text: t.howStep4Text, role: t.roleTeacher },
  ];
  return (
    <section id="cara" className="scroll-mt-20 py-16">
      <div className="mx-auto max-w-6xl rounded-big bg-parent-light px-6 py-12 md:px-14">
        <h2 className="text-center font-heading text-3xl md:text-4xl">
          {t.howTitle}
        </h2>
        <p className="mt-2 text-center font-semibold text-muted">{t.howSub}</p>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="animate-fade-up relative" style={{ animationDelay: `${i * 0.08}s` }}>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-parent font-heading text-xl font-extrabold text-parent-text" style={{ boxShadow: "0 4px 0 #d9a21a" }}>
                {i + 1}
              </span>
              <span className="mt-3 inline-block rounded-pill bg-white px-3 py-1 text-xs font-extrabold text-muted">
                {s.role}
              </span>
              <h3 className="mt-2 text-lg">{s.title}</h3>
              <p className="mt-1 text-sm font-semibold text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function ForWho({
  onAuth,
}: {
  onAuth: (mode: AuthMode, role: "parent" | "teacher") => void;
}) {
  const { t } = useLang();
  const cards = [
    {
      color: "parent" as const,
      title: t.whoParentTitle,
      text: t.whoParentText,
      bullets: [t.whoParent1, t.whoParent2, t.whoParent3, t.whoParent4],
      role: "parent" as const,
    },
    {
      color: "teacher" as const,
      title: t.whoTeacherTitle,
      text: t.whoTeacherText,
      bullets: [t.whoTeacher1, t.whoTeacher2, t.whoTeacher3, t.whoTeacher4],
      role: "teacher" as const,
    },
    {
      color: "blue" as const,
      title: t.whoAdminTitle,
      text: t.whoAdminText,
      bullets: [t.whoAdmin1, t.whoAdmin2, t.whoAdmin3, t.whoAdmin4],
      role: null,
    },
  ];
  const palette = {
    parent: { bg: "bg-parent-light", heading: "text-parent-text", btn: "bg-parent text-parent-text", shadow: "0 6px 0 #d9a21a" },
    teacher: { bg: "bg-teacher-light", heading: "text-teacher-text", btn: "bg-teacher text-white", shadow: "0 6px 0 #4c1d95" },
    blue: { bg: "bg-primary/10", heading: "text-primary", btn: "bg-btn text-white", shadow: "0 6px 0 #1a47b0" },
  };
  return (
    <section id="untuk-siapa" className="scroll-mt-20 bg-soft py-16">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center font-heading text-3xl md:text-4xl">
          {t.whoTitle}
        </h2>
        <p className="mt-2 text-center font-semibold text-muted">{t.whoSub}</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {cards.map((c) => {
            const p = palette[c.color];
            return (
              <div key={c.title} className={`animate-fade-up flex flex-col rounded-card p-7 ${p.bg}`}>
                <h3 className={`text-2xl ${p.heading}`}>{c.title}</h3>
                <p className={`mt-1 font-bold ${p.heading} opacity-80`}>{c.text}</p>
                <ul className="mt-4 grid flex-1 gap-2 text-sm font-bold text-ink">
                  {c.bullets.map((b) => (
                    <li key={b} className="flex gap-2">
                      <span className="text-success">✓</span>
                      {b}
                    </li>
                  ))}
                </ul>
                {c.role ? (
                  <button
                    onClick={() => onAuth("login", c.role)}
                    className={`btn-chunky mt-6 rounded-pill px-6 py-3 font-extrabold ${p.btn}`}
                    style={{ boxShadow: p.shadow }}
                  >
                    {t.whoLogin}
                  </button>
                ) : (
                  <a
                    href="/admin"
                    className={`btn-chunky mt-6 rounded-pill px-6 py-3 text-center font-extrabold ${p.btn}`}
                    style={{ boxShadow: p.shadow }}
                  >
                    {t.whoLogin}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function CtaBand({
  onAuth,
}: {
  onAuth: (mode: AuthMode, role: "parent" | "teacher") => void;
}) {
  const { t } = useLang();
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="animate-fade-up rounded-big bg-pink px-6 py-14 text-center text-white">
        <h2 className="font-heading text-3xl md:text-4xl">{t.ctaTitle}</h2>
        <p className="mt-2 font-bold text-white/90">{t.ctaText}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => onAuth("signup", "parent")}
            className="btn-chunky rounded-pill bg-parent px-7 py-3.5 font-extrabold text-parent-text"
            style={{ boxShadow: "0 6px 0 #d9a21a" }}
          >
            {t.heroCtaParent}
          </button>
          <button
            onClick={() => onAuth("signup", "teacher")}
            className="btn-chunky rounded-pill bg-white px-7 py-3.5 font-extrabold text-ink"
            style={{ boxShadow: "0 6px 0 #d6dae3" }}
          >
            {t.heroCtaTeacher}
          </button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-t border-line-soft py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm font-bold text-muted md:flex-row">
        <span>{t.footerRights}</span>
      </div>
    </footer>
  );
}
