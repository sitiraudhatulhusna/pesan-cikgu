"use client";

import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/i18n/LanguageProvider";
import { useAuth, portalPath } from "@/services/AuthProvider";
import { auth, type Role, type Session, type SessionChild } from "@/services/auth";
import {
  CHILD_LINK_CODES,
  DEMO_PARENT,
  DEMO_TEACHER,
  MOCK_SCHOOL,
  TEACHER_CLASSES,
  TEACHER_ROLES,
} from "@/mock/data";
import { ChunkyButton, Field, Spinner, inputClass } from "./ui";
import { Confetti, Modal, Toast } from "./Modal";
import { OtpInput } from "./OtpInput";

export type AuthMode = "login" | "signup";

interface Props {
  mode: AuthMode;
  /** preselected role; null shows the role picker */
  role: Role | null;
  onClose: () => void;
  onSwitchMode: (mode: AuthMode, role: Role | null) => void;
}

const stepColors: Record<Role, { header: string; chip: string }> = {
  parent: { header: "bg-parent text-parent-text", chip: "bg-parent-light text-parent-text" },
  teacher: { header: "bg-teacher text-white", chip: "bg-teacher-light text-teacher-text" },
  admin: { header: "bg-primary text-white", chip: "bg-primary/10 text-primary" },
};

type Step = "role" | "details" | "otp" | "success";

export function AuthModal({ mode, role, onClose, onSwitchMode }: Props) {
  const { t, lang, setLang } = useLang();
  const { refresh } = useAuth();
  const [step, setStep] = useState<Step>(mode === "login" && role ? "details" : "role");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // details form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [children, setChildren] = useState<SessionChild[]>([]);
  const [childCode, setChildCode] = useState("");
  const [childError, setChildError] = useState<string | null>(null);
  const [schoolCode, setSchoolCode] = useState("");
  const [teacherType, setTeacherType] = useState<"class" | "subject" | "cca">("class");
  const [classes, setClasses] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // otp
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(45);
  const [session, setSession] = useState<Session | null>(null);

  const activeRole: Role = role ?? "parent";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  // resend countdown
  useEffect(() => {
    if (step !== "otp" || resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [step, resendIn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset countdown when entering the OTP step
    if (step === "otp" && resendIn === 0) setResendIn(45);
  }, [step, resendIn]);

  const devToast = useCallback(
    (code: string) => {
      if (import.meta.env?.DEV) showToast(`DEV OTP: ${code}`);
    },
    [showToast],
  );

  const startOtp = async (purpose: "signup" | "login") => {
    setBusy(true);
    setOtp("");
    setOtpError(null);
    try {
      await auth.sendOtp(email, purpose, devToast);
      setStep("otp");
    } finally {
      setBusy(false);
    }
  };

  const validateDetails = (): boolean => {
    const e: Record<string, string> = {};
    if (name.trim().length <= 2) e.name = t.errorName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = t.errorEmail;
    if (mode === "signup" && activeRole === "parent") {
      if (phone.replace(/\D/g, "").length < 9) e.phone = t.errorPhone;
      if (children.length === 0) e.children = t.errorChild;
      if (!consent) e.consent = t.errorConsent;
    }
    if (mode === "signup" && activeRole === "teacher") {
      if (schoolCode !== MOCK_SCHOOL.code) e.schoolCode = t.errorSchoolCode;
      if (classes.length === 0) e.classes = t.errorChild;
      if (!consent) e.consent = t.errorConsent;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submitDetails = async () => {
    if (!validateDetails()) return;
    // duplicate check happens server-side in the real backend; here at OTP stage
    await startOtp(mode === "signup" ? "signup" : "login");
  };

  const finishSignup = async () => {
    setBusy(true);
    try {
      const s = await auth.register(
        activeRole === "parent"
          ? {
              role: "parent",
              name: name.trim(),
              email,
              phone,
              children,
            }
          : {
              role: "teacher",
              name: name.trim(),
              email,
              schoolCode,
              teacherType,
              classes,
            },
      );
      setSession(s);
      refresh();
      setStep("success");
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "duplicate-email") {
        setErrors({
          email:
            activeRole === "parent"
              ? t.errorDuplicate(email)
              : t.errorDuplicateTeacher(email),
        });
        setStep("details");
      }
    } finally {
      setBusy(false);
    }
  };

  const finishLogin = async () => {
    setBusy(true);
    try {
      const s = await auth.login(email, activeRole);
      setSession(s);
      refresh();
      setStep("success");
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "account-not-found") {
        setOtpError(
          `${t.loginNotFound}: ${t.loginNotFoundText(
            activeRole === "parent" ? t.parent.toLowerCase() : t.teacher.toLowerCase(),
          )}`,
        );
        setStep("details");
      }
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    setOtpError(null);
    setBusy(true);
    try {
      await auth.verifyOtp(email, code);
      if (mode === "signup") await finishSignup();
      else await finishLogin();
    } catch (err) {
      const e = err as { code?: string };
      setOtp(
        e.code === "wrong-code" ? "" : otp,
      );
      setOtpError(
        e.code === "expired-code"
          ? t.otpErrorExpired
          : e.code === "max-attempts"
            ? t.otpErrorMaxAttempts
            : t.otpErrorWrong,
      );
    } finally {
      setBusy(false);
    }
  };

  const addChildCode = () => {
    const code = childCode.trim().toUpperCase();
    const child = CHILD_LINK_CODES[code];
    if (!child) {
      setChildError(t.errorSchoolCode);
      return;
    }
    setChildError(null);
    if (!children.some((c) => c.id === child.id)) {
      setChildren((c) => [...c, child]);
    }
    setChildCode("");
  };

  const fillDemo = () => {
    if (activeRole === "parent") {
      setName(DEMO_PARENT.name);
      setPhone(DEMO_PARENT.phone);
      setEmail(mode === "login" ? DEMO_PARENT.email : email || "");
      setChildren(DEMO_PARENT.children);
    } else {
      setName(DEMO_TEACHER.name);
      setSchoolCode(MOCK_SCHOOL.code);
      setTeacherType("class");
      setClasses(DEMO_TEACHER.classes);
      setEmail(mode === "login" ? DEMO_TEACHER.email : email || "");
    }
    setConsent(true);
    setErrors({});
  };

  const headerCls = stepColors[activeRole];
  const stepNumber = step === "details" ? 1 : step === "otp" ? 2 : 3;
  const valid =
    name.trim().length > 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    (mode === "login" ||
      (activeRole === "parent"
        ? phone.replace(/\D/g, "").length >= 9 &&
          children.length > 0 &&
          consent
        : schoolCode === MOCK_SCHOOL.code &&
          classes.length > 0 &&
          consent));

  const roleHeader =
    step === "role"
      ? mode === "login"
        ? t.authLoginRoleTitle
        : t.authRoleTitle
      : mode === "login"
        ? t.authLoginTitle
        : activeRole === "parent"
          ? t.authSignupParentTitle
          : t.authSignupTeacherTitle;

  return (
    <Modal open onClose={onClose} labelledBy="auth-modal-title">
      <Toast message={toast} />
      {step === "success" && <Confetti />}

      {/* header */}
      <div className={`flex items-center justify-between rounded-t-big px-6 py-4 ${headerCls.header}`}>
        <div>
          <h2 id="auth-modal-title" className="text-xl font-extrabold">
            {roleHeader}
          </h2>
          {step !== "role" && step !== "success" && mode === "signup" && (
            <p className="text-sm font-bold opacity-80">
              {t.authStepOf(stepNumber, 3)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLang(lang === "bm" ? "en" : "bm")}
            className="rounded-pill border-2 border-current/30 px-3 py-1 text-sm font-extrabold"
            aria-label={t.language}
          >
            {lang === "bm" ? "BM / EN" : "EN / BM"}
          </button>
          <button
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-full text-xl font-extrabold hover:bg-black/10"
          >
            ×
          </button>
        </div>
      </div>

      <div className="px-6 py-6">
        {/* STEP: role selection */}
        {step === "role" && (
          <div className="grid gap-4">
            <RoleCard
              title={t.parent}
              text={t.authRoleParentText}
              color="parent"
              onClick={() => {
                onSwitchMode(mode, "parent");
                setStep("details");
              }}
            />
            <RoleCard
              title={t.teacher}
              text={t.authRoleTeacherText}
              color="teacher"
              onClick={() => {
                onSwitchMode(mode, "teacher");
                setStep("details");
              }}
            />
            {mode === "login" && (
              <a
                href="/admin"
                className="mt-2 text-center text-sm font-extrabold text-primary underline"
              >
                {t.authAdminLink}
              </a>
            )}
          </div>
        )}

        {/* STEP: details */}
        {step === "details" && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitDetails();
            }}
          >
            {mode === "signup" && (
              <button
                type="button"
                onClick={fillDemo}
                className="rounded-input border-2 border-dashed border-line px-4 py-2 text-sm font-extrabold text-muted hover:bg-soft"
              >
                ✨ {t.authDemoFill}
              </button>
            )}

            <Field label={t.fullName} error={errors.name}>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </Field>

            <Field
              label={t.email}
              error={
                errors.email ??
                (mode === "signup" && activeRole === "parent" ? undefined : undefined)
              }
            >
              <input
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <span className="mt-1 block text-xs font-semibold text-muted">
                {mode === "login"
                  ? t.emailHintOtp
                  : activeRole === "teacher"
                    ? t.emailHintSchool
                    : t.emailHintOtp}
              </span>
            </Field>

            {activeRole === "parent" && (
              <>
                <Field label={t.mobileNumber} error={errors.phone}>
                  <input
                    className={inputClass}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    placeholder="012-345 6789"
                    required
                  />
                </Field>

                <Field label={t.childLinkCode}>
                  <div className="flex gap-2">
                    <input
                      className={inputClass}
                      value={childCode}
                      onChange={(e) => setChildCode(e.target.value)}
                      placeholder="SKTC-1A-024"
                    />
                    <button
                      type="button"
                      onClick={addChildCode}
                      className="btn-chunky shrink-0 rounded-input bg-btn px-5 font-extrabold text-white"
                      style={{ boxShadow: "0 4px 0 #1a47b0" }}
                    >
                      {t.addChild}
                    </button>
                  </div>
                  {childError && (
                    <span role="alert" className="mt-1 block text-sm font-bold text-red-500">
                      {childError}
                    </span>
                  )}
                  <span className="mt-1 block text-xs font-semibold text-muted">
                    {t.childCodeHint}
                  </span>
                </Field>

                {children.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {children.map((c) => (
                      <span
                        key={c.id}
                        className="animate-pop-in flex items-center gap-2 rounded-pill bg-parent-light px-4 py-2 text-sm font-extrabold text-parent-text"
                      >
                        {t.childChip(c.name, c.className)}
                        <button
                          type="button"
                          aria-label={`${t.close} ${c.name}`}
                          onClick={() =>
                            setChildren((list) => list.filter((x) => x.id !== c.id))
                          }
                          className="font-extrabold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeRole === "teacher" && mode === "signup" && (
              <>
                <Field label={t.schoolCode} error={errors.schoolCode}>
                  <input
                    className={inputClass}
                    value={schoolCode}
                    onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                    placeholder={MOCK_SCHOOL.code}
                  />
                  {schoolCode === MOCK_SCHOOL.code && (
                    <span className="animate-pop-in mt-2 inline-block rounded-pill bg-success-light px-4 py-1.5 text-sm font-extrabold text-success">
                      {t.schoolVerified}
                    </span>
                  )}
                </Field>

                <Field label={t.teacherRoleLabel}>
                  <div className="flex flex-wrap gap-2">
                    {TEACHER_ROLES.map((r, i) => {
                      const val = (["class", "subject", "cca"] as const)[i];
                      const active = teacherType === val;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setTeacherType(val)}
                          aria-pressed={active}
                          className={`rounded-pill px-4 py-2 text-sm font-extrabold ${
                            active
                              ? "bg-teacher text-white"
                              : "bg-teacher-light text-teacher-text"
                          }`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <Field label={t.teacherClassLabel} error={errors.classes}>
                  <div className="flex flex-wrap gap-2">
                    {TEACHER_CLASSES.map((c) => {
                      const active = classes.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setClasses((list) =>
                              active ? list.filter((x) => x !== c) : [...list, c],
                            )
                          }
                          aria-pressed={active}
                          className={`rounded-pill px-4 py-2 text-sm font-extrabold ${
                            active
                              ? "bg-teacher text-white"
                              : "bg-teacher-light text-teacher-text"
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </>
            )}

            {mode === "signup" && (
              <label className="flex items-start gap-3 text-sm font-semibold text-muted">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 h-5 w-5 accent-[#2f62ee]"
                />
                <span>{t.pdpaConsent}</span>
              </label>
            )}
            {errors.consent && (
              <span role="alert" className="text-sm font-bold text-red-500">
                {errors.consent}
              </span>
            )}

            <ChunkyButton
              type="submit"
              color={activeRole === "teacher" ? "purple" : "blue"}
              disabled={!valid}
              loading={busy}
              className="w-full"
            >
              {t.sendOtp}
            </ChunkyButton>

            <p className="text-center text-sm font-bold text-muted">
              {mode === "signup" ? (
                <>
                  {t.haveAccount}{" "}
                  <button
                    type="button"
                    className="text-primary underline"
                    onClick={() => {
                      onSwitchMode("login", role);
                      setStep("details");
                    }}
                  >
                    {t.login}
                  </button>
                </>
              ) : (
                <>
                  {t.noAccount}{" "}
                  <button
                    type="button"
                    className="text-primary underline"
                    onClick={() => {
                      onSwitchMode("signup", role);
                      setStep("role");
                    }}
                  >
                    {t.register}
                  </button>
                </>
              )}
            </p>

            {mode === "login" && (
              <div className="grid gap-2 border-t-2 border-line-soft pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setName(DEMO_PARENT.name);
                    setEmail(DEMO_PARENT.email);
                    setPhone(DEMO_PARENT.phone);
                  }}
                  className="rounded-pill bg-parent-light px-4 py-2 text-sm font-extrabold text-parent-text hover:brightness-95"
                >
                  {t.loginDemo}: {t.parent} — Puan Aminah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setName(DEMO_TEACHER.name);
                    setEmail(DEMO_TEACHER.email);
                  }}
                  className="rounded-pill bg-teacher-light px-4 py-2 text-sm font-extrabold text-teacher-text hover:brightness-95"
                >
                  {t.loginDemo}: {t.teacher} — Cikgu Nurul
                </button>
              </div>
            )}
          </form>
        )}

        {/* STEP: OTP */}
        {step === "otp" && (
          <div className="grid gap-5">
            <h3 className="text-center text-lg font-extrabold">{t.otpTitle}</h3>
            <p className="text-center font-semibold text-muted">{t.otpText(email)}</p>
            <OtpInput
              value={otp}
              onChange={(v) => {
                setOtp(v);
                setOtpError(null);
              }}
              onComplete={verify}
              disabled={busy}
            />
            {otpError && (
              <p role="alert" className="text-center text-sm font-bold text-red-500">
                {otpError}
              </p>
            )}
            {busy && (
              <p className="flex items-center justify-center gap-2 text-sm font-bold text-muted">
                <Spinner /> {t.loading}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setOtp("482915");
                verify("482915");
              }}
              className="mx-auto rounded-input border-2 border-dashed border-line px-4 py-2 text-sm font-extrabold text-muted hover:bg-soft"
            >
              ✨ {t.otpDemoFill}
            </button>
            <div className="flex items-center justify-between gap-3">
              <ChunkyButton
                color="ghost"
                onClick={() => setStep("details")}
                disabled={busy}
              >
                {t.back}
              </ChunkyButton>
              {resendIn > 0 ? (
                <span className="text-sm font-bold text-muted">
                  {t.otpResendIn(resendIn)}
                </span>
              ) : (
                <button
                  type="button"
                  className="text-sm font-extrabold text-primary underline"
                  onClick={async () => {
                    await auth.sendOtp(email, mode === "signup" ? "signup" : "login", devToast);
                    setResendIn(45);
                    setOtp("");
                    showToast(t.otpResentToast);
                  }}
                >
                  {t.otpResend}
                </button>
              )}
            </div>
            <ChunkyButton
              color={activeRole === "teacher" ? "purple" : "blue"}
              className="w-full"
              disabled={otp.replace(/ /g, "").length !== 6}
              loading={busy}
              onClick={() => verify(otp.replace(/ /g, ""))}
            >
              {mode === "signup" ? t.otpVerify : t.otpVerifyLogin}
            </ChunkyButton>
          </div>
        )}

        {/* STEP: success */}
        {step === "success" && session && (
          <div className="grid justify-items-center gap-4 py-4 text-center">
            <div className="animate-pop-in flex h-24 w-24 items-center justify-center rounded-full bg-success text-5xl text-white">
              ✓
            </div>
            <h3 className="text-2xl font-extrabold">
              {t.successTitle(session.name.split(" ")[0])}
            </h3>
            <p className="font-semibold text-muted">{t.successText}</p>
            {session.children && (
              <div className="flex flex-wrap justify-center gap-2">
                {session.children.map((c) => (
                  <span
                    key={c.id}
                    className="animate-pop-in rounded-pill bg-parent-light px-4 py-2 text-sm font-extrabold text-parent-text"
                  >
                    {t.childChip(c.name, c.className)}
                  </span>
                ))}
              </div>
            )}
            {session.teacher && (
              <span className="animate-pop-in rounded-pill bg-teacher-light px-4 py-2 text-sm font-extrabold text-teacher-text">
                {t.teacherChip(session.teacher.classes[0])}
              </span>
            )}
            <a
              href={portalPath(session.role)}
              className="btn-chunky mt-2 inline-block rounded-pill bg-success px-8 py-3 font-extrabold text-white"
              style={{ boxShadow: "0 6px 0 #0b7a4e" }}
            >
              {session.role === "parent" ? t.successParentBtn : t.successTeacherBtn}
            </a>
          </div>
        )}
      </div>
    </Modal>
  );
}

function RoleCard({
  title,
  text,
  color,
  onClick,
}: {
  title: string;
  text: string;
  color: "parent" | "teacher";
  onClick: () => void;
}) {
  const cls =
    color === "parent"
      ? "bg-parent-light hover:brightness-95 text-parent-text"
      : "bg-teacher-light hover:brightness-95 text-teacher-text";
  return (
    <button
      onClick={onClick}
      className={`btn-chunky rounded-card p-6 text-left ${cls}`}
      style={{
        boxShadow:
          color === "parent" ? "0 6px 0 #d9a21a" : "0 6px 0 #4c1d95",
      }}
    >
      <span className="block text-xl font-extrabold">{title}</span>
      <span className="mt-1 block font-semibold opacity-80">{text}</span>
    </button>
  );
}
