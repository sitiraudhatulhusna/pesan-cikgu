"use client";

import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { useAuth, portalPath } from "@/services/AuthProvider";
import { sendOtp, verifyOtp, ensureProfileName, type Role, type Session } from "@/services/auth";
import {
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
  const [phone, setPhone] = useState(""); // eslint-disable-line @typescript-eslint/no-unused-vars -- kept for the parent form variant
  const [schoolCode, setSchoolCode] = useState(""); // eslint-disable-line @typescript-eslint/no-unused-vars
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

  const startOtp = async () => {
    setBusy(true);
    setOtp("");
    setOtpError(null);
    try {
      // Signup carries role + full_name so the handle_new_user trigger
      // creates the right profiles row; login must not create users.
      await sendOtp(
        email,
        mode === "signup"
          ? { role: activeRole === "teacher" ? "teacher" : "parent", full_name: name.trim() }
          : undefined,
      );
      setStep("otp");
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const validateDetails = (): boolean => {
    const e: Record<string, string> = {};
    if (mode === "signup" && name.trim().length <= 2) e.name = t.errorName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = t.errorEmail;
    if (mode === "signup" && activeRole === "teacher") {
      if (classes.length === 0) e.classes = t.errorChild;
      if (!consent) e.consent = t.errorConsent;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submitDetails = async () => {
    if (!validateDetails()) return;
    await startOtp();
  };

  // After OTP verification the Supabase session exists; read the profile
  // (the handle_new_user trigger created it on signup) and finish.
  const finishAuth = async () => {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setOtpError(t.otpErrorWrong);
      setBusy(false);
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .single();

    const profileRole = (profile?.role as Role | undefined) ?? activeRole;

    // Admin login: only admins proceed. Anyone else stays signed in on their
    // own portal (no sign-out) — tell them this is not the admin form.
    if (activeRole === "admin") {
      if (profileError || !profile) {
        setOtp("");
        setOtpError(t.loginAdminNotFound);
        setBusy(false);
        return;
      }
      if (profileRole !== "admin") {
        setSession({
          userId: user.id,
          email: user.email ?? email,
          name: profile.full_name ?? "",
          role: profileRole,
        });
        refresh();
        setOtp("");
        setOtpError(t.loginNotAdmin);
        setBusy(false);
        return;
      }
    }

    setSession({
      userId: user.id,
      email: user.email ?? email,
      name: profile?.full_name ?? name,
      role: profileRole,
    });
    refresh();
    setStep("success");
    setBusy(false);
  };

  const verify = async (code: string) => {
    setOtpError(null);
    setBusy(true);
    try {
      await verifyOtp(email, code);
      // Backfill full_name for profiles created before metadata was sent.
      if (mode === "signup") await ensureProfileName(name.trim());
      await finishAuth();
    } catch (err) {
      setOtp("");
      showToast((err as Error).message);
      setOtpError(t.otpErrorWrong);
    } finally {
      setBusy(false);
    }
  };

  const headerCls = stepColors[activeRole];
  const stepNumber = step === "details" ? 1 : step === "otp" ? 2 : 3;
  const valid =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    (mode === "login" ||
      (activeRole === "parent"
        ? true
        : classes.length > 0 && consent));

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
            onClick={() => setLang(lang === "ms" ? "en" : "ms")}
            className="rounded-pill border-2 border-current/30 px-3 py-1 text-sm font-extrabold"
            aria-label={t.language}
          >
            {lang === "ms" ? "BM / EN" : "EN / BM"}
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
              <button
                type="button"
                className="mt-2 text-center text-sm font-extrabold text-primary underline"
                onClick={() => {
                  onSwitchMode("login", "admin");
                  setStep("details");
                  setEmail("");
                }}
              >
                {t.authAdminLink}
              </button>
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
            {/* Admin login needs only the email — no name/consent fields. */}
            {activeRole !== "admin" && (
              <Field label={t.fullName} error={errors.name}>
                <input
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </Field>
            )}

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

            {activeRole === "teacher" && mode === "signup" && (
              <>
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
                    await sendOtp(
                      email,
                      mode === "signup"
                        ? { role: activeRole === "teacher" ? "teacher" : "parent", full_name: name.trim() }
                        : undefined,
                    );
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
              {t.successTitle(session.name.split(" ")[0] || "…")}
            </h3>
            <p className="font-semibold text-muted">{t.successText}</p>
            {session.role === "teacher" && (
              <span className="animate-pop-in rounded-pill bg-teacher-light px-4 py-2 text-sm font-extrabold text-teacher-text">
                {t.teacherChip(classes[0] ?? "")}
              </span>
            )}
            <a
              href={portalPath(session.role)}
              className="btn-chunky mt-2 inline-block rounded-pill bg-success px-8 py-3 font-extrabold text-white"
              style={{ boxShadow: "0 6px 0 #0b7a4e" }}
            >
              {session.role === "parent"
                ? t.successParentBtn
                : session.role === "teacher"
                  ? t.successTeacherBtn
                  : t.successAdminBtn}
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
