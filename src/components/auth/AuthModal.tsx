"use client";

import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { useAuth, portalPath } from "@/services/AuthProvider";
import {
  signUp,
  teacherSignUp,
  isTeacherEmailAllowed,
  resendSignupCode,
  signInWithPassword,
  requestPasswordReset,
  verifyOtp,
  updatePassword,
  authErrorMessage,
  ensureProfileName,
  type Role,
  type Session,
} from "@/services/auth";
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

/**
 * Login steps: role → login (email + password) → success.
 *   forgot sub-flow: forgot (email) → recovery OTP → new password → success.
 * Signup steps: role → details (name, email, passwords, class, consent) →
 *   signup OTP (email confirmation) → success.
 */
type Step =
  | "role"
  | "login"
  | "forgot"
  | "recoveryOtp"
  | "newPassword"
  | "details"
  | "signupOtp"
  | "pending"
  | "success";

export function AuthModal({ mode, role, onClose, onSwitchMode }: Props) {
  const { t, lang, setLang } = useLang();
  const { refresh } = useAuth();
  const [step, setStep] = useState<Step>(mode === "login" && role ? "login" : "role");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // details form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // otp
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(45);
  const [session, setSession] = useState<Session | null>(null);
  // Teacher account waiting for / refused admin approval.
  const [approvalState, setApprovalState] = useState<"menunggu" | "ditolak">("menunggu");

  const activeRole: Role = role ?? "parent";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  // resend countdown
  useEffect(() => {
    if ((step !== "signupOtp" && step !== "recoveryOtp") || resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [step, resendIn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset countdown when entering an OTP step
    if ((step === "signupOtp" || step === "recoveryOtp") && resendIn === 0) setResendIn(45);
  }, [step, resendIn]);

  /** Reads profiles.role after login/verification and routes by it. */
  const finishAuth = async (): Promise<"ok" | "not-admin" | "no-profile" | "pending"> => {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setOtpError(t.otpErrorWrong);
      return "no-profile";
    }
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, full_name, status")
      .eq("id", user.id)
      .single();

    const profileRole = (profile?.role as Role | undefined) ?? activeRole;

    // Teacher accounts must be approved by the school admin first:
    // sign out again and show the "in verification" notice.
    if (profileRole === "teacher" && profile?.status && profile.status !== "approved") {
      await supabase.auth.signOut();
      refresh();
      setApprovalState(profile.status === "rejected" ? "ditolak" : "menunggu");
      setStep("pending");
      return "pending";
    }

    // Admin login: only admins proceed to /admin. Anyone else stays signed
    // in on their own portal (no sign-out) — this is not the admin form.
    if (activeRole === "admin" && step !== "newPassword") {
      if (profileError || !profile) {
        setOtpError(t.loginAdminNotFound);
        return "no-profile";
      }
      if (profileRole !== "admin") {
        setSession({
          userId: user.id,
          email: user.email ?? email,
          name: profile.full_name ?? "",
          role: profileRole,
        });
        refresh();
        setOtpError(t.loginNotAdmin);
        return "not-admin";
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
    return "ok";
  };

  /** LOGIN: email + password → route by profiles.role. */
  const submitLogin = async () => {
    setBusy(true);
    setOtpError(null);
    try {
      await signInWithPassword(email, password);
      await finishAuth();
    } catch (err) {
      setOtpError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  /** FORGOT: send the recovery code. */
  const submitForgot = async () => {
    setBusy(true);
    setOtpError(null);
    try {
      await requestPasswordReset(email);
      setOtp("");
      setStep("recoveryOtp");
    } catch (err) {
      setOtpError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  /** FORGOT: verify the recovery code → new-password step. */
  const verifyRecovery = async (code: string) => {
    setOtpError(null);
    setBusy(true);
    try {
      await verifyOtp(email, code, "recovery");
      setStep("newPassword");
    } catch (err) {
      setOtp("");
      setOtpError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  /** FORGOT: set the new password → logged in → portal. */
  const submitNewPassword = async () => {
    const e: Record<string, string> = {};
    if (password.length < 8) e.password = t.errorPasswordLength;
    if (password !== confirmPassword) e.confirmPassword = t.errorPasswordMismatch;
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    try {
      await updatePassword(password);
      await finishAuth();
    } catch (err) {
      setOtpError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  /** SIGNUP: validate then create the account (Supabase emails the code). */
  const submitDetails = async () => {
    const e: Record<string, string> = {};
    if (name.trim().length <= 2) e.name = t.errorName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = t.errorEmail;
    if (password.length < 8) e.password = t.errorPasswordLength;
    if (password !== confirmPassword) e.confirmPassword = t.errorPasswordMismatch;
    if (activeRole === "teacher") {
      if (!consent) e.consent = t.errorConsent;
    }
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setBusy(true);
    try {
      // Teacher sign-ups: DB rule (MOE domain or allowlist) checked up front.
      if (activeRole === "teacher") {
        const allowed = await isTeacherEmailAllowed(email);
        if (!allowed) {
          setErrors({ email: t.errorTeacherEmail });
          setBusy(false);
          return;
        }
      }

      // Teachers: no email code — the admin approval is the check. The account
      // is created confirmed and 'pending'; finishAuth() shows the notice.
      if (activeRole === "teacher") {
        const result = await teacherSignUp(email, password, name.trim());
        if (result === "not_allowed") {
          setErrors({ email: t.errorTeacherEmail });
          return;
        }
        if (result === "created") {
          await signInWithPassword(email, password);
          await finishAuth();
          return;
        }
        // "fallback": server not set up for it — use the email-code flow.
      }

      const signedIn = await signUp(email, password, {
        role: activeRole === "teacher" ? "teacher" : "parent",
        full_name: name.trim(),
      });
      if (signedIn) {
        // No email code: parents go straight to their portal; teachers are
        // signed out again and shown "pending approval" by finishAuth().
        await ensureProfileName(name.trim());
        await finishAuth();
        return;
      }
      setOtp("");
      setStep("signupOtp");
    } catch (err) {
      setErrors({ email: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  /** SIGNUP: verify the email-confirmation code → logged in → portal. */
  const verifySignup = async (code: string) => {
    setOtpError(null);
    setBusy(true);
    try {
      await verifyOtp(email, code, "signup");
      // Backfill full_name for profiles created before metadata was sent.
      await ensureProfileName(name.trim());
      await finishAuth();
    } catch (err) {
      setOtp("");
      setOtpError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const headerCls = stepColors[activeRole];

  const roleHeader =
    step === "role"
      ? mode === "login"
        ? t.authLoginRoleTitle
        : t.authRoleTitle
      : step === "forgot"
        ? t.forgotTitle
        : step === "newPassword"
          ? t.setPasswordTitle
          : step === "login"
            ? t.authLoginTitle
            : activeRole === "parent"
              ? t.authSignupParentTitle
              : activeRole === "teacher"
                ? t.authSignupTeacherTitle
                : t.authLoginTitle;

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
          {step === "details" && mode === "signup" && activeRole !== "teacher" && (
            <p className="text-sm font-bold opacity-80">
              {t.authStepOf(1, 2)}
            </p>
          )}
          {step === "signupOtp" && (
            <p className="text-sm font-bold opacity-80">
              {t.authStepOf(2, 2)}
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
                setStep(mode === "login" ? "login" : "details");
              }}
            />
            <RoleCard
              title={t.teacher}
              text={t.authRoleTeacherText}
              color="teacher"
              onClick={() => {
                onSwitchMode(mode, "teacher");
                setStep(mode === "login" ? "login" : "details");
              }}
            />
            {mode === "login" && (
              <button
                type="button"
                className="mt-2 text-center text-sm font-extrabold text-primary underline"
                onClick={() => {
                  onSwitchMode("login", "admin");
                  setStep("login");
                  setEmail("");
                  setPassword("");
                }}
              >
                {t.authAdminLink}
              </button>
            )}
          </div>
        )}

        {/* STEP: login (email + password) */}
        {step === "login" && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin();
            }}
          >
            <Field label={t.email}>
              <input
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <span className="mt-1 block text-xs font-semibold text-muted">
                {t.emailHintPassword}
              </span>
            </Field>

            <Field label={t.password}>
              <div className="relative">
                <input
                  className={inputClass}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-muted underline"
                >
                  {showPassword ? t.hidePassword : t.showPassword}
                </button>
              </div>
            </Field>

            {otpError && (
              <p role="alert" className="text-sm font-bold text-red-500">
                {otpError}
              </p>
            )}

            <ChunkyButton
              type="submit"
              color={activeRole === "teacher" ? "purple" : "blue"}
              loading={busy}
              className="w-full"
            >
              {t.login}
            </ChunkyButton>

            <p className="text-center">
              <button
                type="button"
                className="text-sm font-extrabold text-primary underline"
                onClick={() => {
                  setOtpError(null);
                  setPassword("");
                  setStep("forgot");
                }}
              >
                {t.forgotPassword}
              </button>
            </p>

            <p className="text-center text-sm font-bold text-muted">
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
            </p>
          </form>
        )}

        {/* STEP: forgot password (email) */}
        {step === "forgot" && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitForgot();
            }}
          >
            <p className="text-center font-semibold text-muted">{t.forgotText}</p>
            <Field label={t.email}>
              <input
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </Field>

            {otpError && (
              <p role="alert" className="text-sm font-bold text-red-500">
                {otpError}
              </p>
            )}

            <ChunkyButton type="submit" color="blue" loading={busy} className="w-full">
              {t.sendResetCode}
            </ChunkyButton>

            <p className="text-center">
              <button
                type="button"
                className="text-sm font-extrabold text-muted underline"
                onClick={() => {
                  setOtpError(null);
                  setStep("login");
                }}
              >
                {t.backToLogin}
              </button>
            </p>
          </form>
        )}

        {/* STEP: recovery OTP */}
        {step === "recoveryOtp" && (
          <div className="grid gap-5">
            <h3 className="text-center text-lg font-extrabold">{t.otpTitle}</h3>
            <p className="text-center font-semibold text-muted">{t.otpRecoveryText}</p>
            <OtpInput
              value={otp}
              onChange={(v) => {
                setOtp(v);
                setOtpError(null);
              }}
              onComplete={verifyRecovery}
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
                onClick={() => {
                  setOtpError(null);
                  setStep("forgot");
                }}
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
                    try {
                      await requestPasswordReset(email);
                      setResendIn(45);
                      setOtp("");
                      showToast(t.otpResentToast);
                    } catch (err) {
                      showToast(authErrorMessage(err));
                    }
                  }}
                >
                  {t.otpResend}
                </button>
              )}
            </div>
            <ChunkyButton
              color="blue"
              className="w-full"
              disabled={otp.replace(/ /g, "").length !== 6}
              loading={busy}
              onClick={() => verifyRecovery(otp.replace(/ /g, ""))}
            >
              {t.otpVerifyLogin}
            </ChunkyButton>
          </div>
        )}

        {/* STEP: new password (after recovery) */}
        {step === "newPassword" && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitNewPassword();
            }}
          >
            <p className="text-center font-semibold text-muted">{t.setPasswordText}</p>
            <Field label={t.newPassword} error={errors.password}>
              <div className="relative">
                <input
                  className={inputClass}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-muted underline"
                >
                  {showPassword ? t.hidePassword : t.showPassword}
                </button>
              </div>
            </Field>
            <Field label={t.confirmNewPassword} error={errors.confirmPassword}>
              <div className="relative">
                <input
                  className={inputClass}
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-pressed={showConfirm}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-muted underline"
                >
                  {showConfirm ? t.hidePassword : t.showPassword}
                </button>
              </div>
            </Field>

            {otpError && (
              <p role="alert" className="text-sm font-bold text-red-500">
                {otpError}
              </p>
            )}

            <ChunkyButton type="submit" color="blue" loading={busy} className="w-full">
              {t.savePassword}
            </ChunkyButton>
          </form>
        )}

        {/* STEP: signup details (name, email, passwords, class, consent) */}
        {step === "details" && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitDetails();
            }}
          >
            <Field label={t.fullName} error={errors.name}>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </Field>

            <Field label={t.email} error={errors.email}>
              <input
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <span className="mt-1 block text-xs font-semibold text-muted">
                {activeRole === "teacher" ? t.emailHintSchool : t.emailHintPassword}
              </span>
            </Field>

            <Field label={t.password} error={errors.password}>
              <div className="relative">
                <input
                  className={inputClass}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-muted underline"
                >
                  {showPassword ? t.hidePassword : t.showPassword}
                </button>
              </div>
            </Field>

            <Field label={t.confirmPassword} error={errors.confirmPassword}>
              <div className="relative">
                <input
                  className={inputClass}
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-pressed={showConfirm}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-muted underline"
                >
                  {showConfirm ? t.hidePassword : t.showPassword}
                </button>
              </div>
            </Field>

            {activeRole === "teacher" && (
              <p className="rounded-[20px] bg-teacher-light p-4 text-xs font-semibold text-teacher-text/80">
                {t.classTeacherHelper}
              </p>
            )}

            <label className="flex items-start gap-3 text-sm font-semibold text-muted">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-5 w-5 accent-[#2f62ee]"
              />
              <span>{t.pdpaConsent}</span>
            </label>
            {errors.consent && (
              <span role="alert" className="text-sm font-bold text-red-500">
                {errors.consent}
              </span>
            )}

            <ChunkyButton
              type="submit"
              color={activeRole === "teacher" ? "purple" : "blue"}
              loading={busy}
              className="w-full"
            >
              {t.register}
            </ChunkyButton>

            <p className="text-center text-sm font-bold text-muted">
              {t.haveAccount}{" "}
              <button
                type="button"
                className="text-primary underline"
                onClick={() => {
                  onSwitchMode("login", role);
                  setStep("login");
                  setPassword("");
                }}
              >
                {t.login}
              </button>
            </p>
          </form>
        )}

        {/* STEP: signup OTP (email confirmation, once) */}
        {step === "signupOtp" && (
          <div className="grid gap-5">
            <h3 className="text-center text-lg font-extrabold">{t.otpTitle}</h3>
            <p className="text-center font-semibold text-muted">{t.otpConfirmEmailText}</p>
            <OtpInput
              value={otp}
              onChange={(v) => {
                setOtp(v);
                setOtpError(null);
              }}
              onComplete={verifySignup}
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
                    try {
                      await resendSignupCode(email);
                      setResendIn(45);
                      setOtp("");
                      showToast(t.otpResentToast);
                    } catch (err) {
                      showToast(authErrorMessage(err));
                    }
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
              onClick={() => verifySignup(otp.replace(/ /g, ""))}
            >
              {t.otpVerify}
            </ChunkyButton>
          </div>
        )}

        {/* STEP: success */}
        {/* STEP: teacher account waiting for admin approval */}
        {step === "pending" && (
          <div className="grid justify-items-center gap-4 py-4 text-center">
            <div
              className={`flex h-20 w-20 items-center justify-center rounded-full text-4xl ${
                approvalState === "ditolak" ? "bg-[#FFE4DE]" : "bg-[#FFF7DB]"
              }`}
              aria-hidden="true"
            >
              {approvalState === "ditolak" ? "✕" : "⏳"}
            </div>
            <h3 className="text-2xl font-extrabold">
              {approvalState === "ditolak"
                ? lang === "ms"
                  ? "Akaun tidak diluluskan"
                  : "Account not approved"
                : lang === "ms"
                  ? "Akaun dalam proses pengesahan"
                  : "Account pending verification"}
            </h3>
            <p
              role="alert"
              className={`rounded-[18px] p-4 text-sm font-bold ${
                approvalState === "ditolak"
                  ? "bg-[#FFF5F4] text-[#B42318]"
                  : "bg-[#FFF7DB] text-[#8A4B08]"
              }`}
            >
              {approvalState === "ditolak"
                ? lang === "ms"
                  ? "Admin sekolah tidak meluluskan akaun cikgu ini. Sila hubungi pentadbir sekolah anda."
                  : "The school admin did not approve this teacher account. Please contact your school administrator."
                : lang === "ms"
                  ? "Akaun cikgu anda masih dalam proses pengesahan oleh admin sekolah. Anda boleh log masuk selepas akaun diluluskan."
                  : "Your teacher account is still being verified by the school admin. You can log in once it is approved."}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-chunky mt-2 rounded-pill bg-teacher px-8 py-3 font-extrabold text-white"
              style={{ boxShadow: "0 6px 0 #4C1D95" }}
            >
              {lang === "ms" ? "Faham" : "OK"}
            </button>
          </div>
        )}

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
                {t.teacherChipPlain()}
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
