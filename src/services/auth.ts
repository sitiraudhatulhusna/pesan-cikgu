"use client";

import type { Session } from "./session";

/**
 * Supabase Auth (email OTP) wrapper.
 * The signup flow sends the chosen role (parent | teacher) as user metadata
 * with signInWithOtp so the `handle_new_user` trigger creates the matching
 * profiles row with the right role and full_name.
 * Replaces the old localStorage mock entirely.
 */

export type { Role, Session } from "./session";

export interface SignupMeta {
  role: "parent" | "teacher";
  full_name: string;
}

/** Sends a 6-digit login/signup code to the email (Supabase email OTP). */
export async function sendOtp(
  email: string,
  meta?: SignupMeta,
): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // login never creates an account; signup carries the metadata the
      // handle_new_user trigger needs (role + full_name).
      shouldCreateUser: Boolean(meta),
      ...(meta ? { data: { role: meta.role, full_name: meta.full_name } } : {}),
    },
  });
  if (error) throw error;
}

/**
 * Verifies the OTP code (6 digits). Returns the Supabase session.
 * Any signup metadata was already sent with signInWithOtp — verifyOtp's
 * options don't accept a data payload.
 */
export async function verifyOtp(
  email: string,
  code: string,
): Promise<boolean> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "email",
  });
  if (error) throw error;
  return true;
}

/**
 * After verification: ensures the profiles row has the form's full_name
 * (backfills the empty name the trigger wrote when metadata was missing,
 * e.g. for users created before this fix).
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
