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
  /** Teacher sign-up: "Saya guru kelas" toggle (parents omit it). */
  isClassTeacher?: boolean;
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

/** Maps raw Supabase auth errors to clear Bahasa Melayu messages. */
export function authErrorMessage(err: unknown): string {
  const msg =
    err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err);
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mel atau kata laluan salah.";
  if (m.includes("email not confirmed")) return "E-mel anda belum disahkan.";
  if (m.includes("over_request_rate_limit") || m.includes("too many requests"))
    return "Terlalu banyak percubaan. Cuba lagi selepas beberapa minit.";
  if (m.includes("user already registered") || m.includes("already been registered"))
    return "E-mel ini sudah didaftarkan. Sila log masuk.";
  if (m.includes("password should be at least") || m.includes("weak_password"))
    return "Kata laluan mesti sekurang-kurangnya 8 aksara.";
  if (m.includes("signup requires a valid password"))
    return "Kata laluan mesti sekurang-kurangnya 8 aksara.";
  if (m.includes("rate limit") || m.includes("email_rate_limit_exceeded"))
    return "Terlalu banyak kod dihantar. Cuba lagi selepas beberapa minit.";
  if (m.includes("invalid email")) return "E-mel tidak sah.";
  if (
    m.includes("teacher_email_not_allowed") ||
    m.includes("database error saving new user")
  )
    return "Hanya e-mel rasmi KPM (@moe-dl.edu.my) boleh didaftarkan sebagai cikgu.";
  return msg;
}

/**
 * Sign-up with password. Supabase then emails a 6-digit code (the
 * "Confirm signup" template's {{ .Token }}) to verify the email.
 */
export async function signUp(
  email: string,
  password: string,
  meta: SignupMeta,
): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // The handle_new_user trigger needs role + full_name to create
      // the profiles row with the right role. isClassTeacher rides along
      // as user metadata for teachers (class/subjects set later in the portal).
      data: {
        role: meta.role,
        full_name: meta.full_name,
        ...(meta.isClassTeacher !== undefined ? { isClassTeacher: meta.isClassTeacher } : {}),
      },
    },
  });
  if (error) throw error;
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
