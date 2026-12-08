"use client";

export type { Session } from "./session";

/**
 * Supabase Auth wrapper — password sign-up + password login.
 * Sign-up sends the chosen role (parent | teacher) as user metadata so the
 * `handle_new_user` trigger creates the matching profiles row, then confirms
 * the email with a 6-digit code (type 'signup').
 * Login uses signInWithPassword; existing OTP-only accounts set their first
 * password through the recovery flow (resetPasswordForEmail + type 'recovery').
 */

export type { Role } from "./session";

export interface SignupMeta {
  role: "parent" | "teacher";
  full_name: string;
}

/**
 * DB-enforced teacher email rule: true when the email is @moe-dl.edu.my or
 * in the admin-managed allowlist (is_teacher_email_allowed RPC). Anon-safe —
 * the sign-up form checks before submitting.
 */
export async function isTeacherEmailAllowed(email: string): Promise<boolean> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { data, error } = await supabase.rpc("is_teacher_email_allowed", {
    p_email: email,
  });
  if (error) throw error;
  return Boolean(data);
}

/**
 * Maps raw Supabase auth errors to clear messages in the selected language
 * (BM default; EN when <html lang="en">, kept in sync by LanguageProvider).
 */
export function authErrorMessage(err: unknown): string {
  const en = typeof document !== "undefined" && document.documentElement.lang === "en";
  const L = (ms: string, english: string) => (en ? english : ms);
  const msg =
    err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err);
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials"))
    return L("E-mel atau kata laluan salah.", "Wrong email or password.");
  if (m.includes("email not confirmed"))
    return L("E-mel anda belum disahkan.", "Your email has not been verified yet.");
  if (m.includes("over_request_rate_limit") || m.includes("too many requests"))
    return L(
      "Terlalu banyak percubaan. Cuba lagi selepas beberapa minit.",
      "Too many attempts. Try again in a few minutes.",
    );
  if (m.includes("user already registered") || m.includes("already been registered"))
    return L("E-mel ini sudah didaftarkan. Sila log masuk.", "This email is already registered. Please log in.");
  if (
    m.includes("password should be at least") ||
    m.includes("weak_password") ||
    m.includes("signup requires a valid password")
  )
    return L("Kata laluan mesti sekurang-kurangnya 8 aksara.", "Password must be at least 8 characters.");
  if (m.includes("rate limit") || m.includes("email_rate_limit_exceeded"))
    return L(
      "Terlalu banyak kod dihantar. Cuba lagi selepas beberapa minit.",
      "Too many codes sent. Try again in a few minutes.",
    );
  if (m.includes("token has expired") || m.includes("otp_expired") || m.includes("invalid otp"))
    return L("Kod tidak sah atau sudah tamat tempoh.", "The code is invalid or has expired.");
  if (m.includes("invalid email")) return L("E-mel tidak sah.", "Invalid email.");
  if (
    m.includes("teacher_email_not_allowed") ||
    m.includes("database error saving new user")
  )
    return L(
      "Hanya e-mel rasmi KPM (@moe-dl.edu.my) boleh didaftarkan sebagai cikgu.",
      "Only official MOE emails (@moe-dl.edu.my) can register as a teacher.",
    );
  return msg;
}

/**
 * Sign-up with password. Returns true when Supabase signed the user in
 * straight away ("Confirm email" turned off in Supabase Auth — no OTP step).
 * Returns false when email confirmation is on: Supabase then emails a 6-digit
 * code (the "Confirm signup" template's {{ .Token }}) to verify the email.
 */
export async function signUp(
  email: string,
  password: string,
  meta: SignupMeta,
): Promise<boolean> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // The handle_new_user trigger needs role + full_name to create
      // the profiles row with the right role. Teaching assignments are
      // managed later in the portal (Tugasan Mengajar), not at signup.
      data: {
        role: meta.role,
        full_name: meta.full_name,
      },
    },
  });
  if (error) throw error;
  return Boolean(data.session);
}

/**
 * Teacher sign-up without an email code (see app/api/teacher-signup). The
 * account is created already confirmed but stays 'pending' until the school
 * admin approves it. Returns "fallback" when the server is not configured
 * for this, so the caller uses the normal email-code signUp() instead.
 */
export async function teacherSignUp(
  email: string,
  password: string,
  fullName: string,
): Promise<"created" | "fallback" | "not_allowed"> {
  let res: Response;
  try {
    res = await fetch("/api/teacher-signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
  } catch {
    return "fallback";
  }
  if (res.ok) return "created";
  if (res.status === 501 || res.status === 404) return "fallback";
  const code = ((await res.json().catch(() => ({}))) as { error?: string }).error;
  if (code === "teacher_email_not_allowed") return "not_allowed";
  if (code === "already_registered") throw new Error("User already registered");
  if (code === "weak_password") throw new Error("Password should be at least 8 characters");
  throw new Error(code ?? "server_error");
}

/** Re-sends the signup confirmation code. */
export async function resendSignupCode(email: string): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) throw error;
}

/** Login with email + password. */
export async function signInWithPassword(
  email: string,
  password: string,
): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Sends the 6-digit recovery code (password reset). */
export async function requestPasswordReset(email: string): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

/**
 * Verifies a 6-digit code. `type` is 'signup' (email confirmation on first
 * sign-up) or 'recovery' (forgot-password). On success the user is logged in.
 */
export async function verifyOtp(
  email: string,
  code: string,
  type: "signup" | "recovery" = "signup",
): Promise<boolean> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type,
  });
  if (error) throw error;
  return true;
}

/** Sets/updates the password of the currently logged-in user. */
export async function updatePassword(password: string): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

/**
 * After signup verification: ensures the profiles row has the form's
 * full_name (backfills the empty name the trigger wrote when metadata
 * was missing, e.g. for users created before metadata was sent).
 */
export async function ensureProfileName(fullName: string): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (profile && !profile.full_name && fullName) {
    await supabase.auth.updateUser({ data: { full_name: fullName } });
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", user.id);
    if (error) throw error;
  }
}

/** Signs the user out (Supabase clears the session cookies). */
export async function signOut(): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  await supabase.auth.signOut();
}
