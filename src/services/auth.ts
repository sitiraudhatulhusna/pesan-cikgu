"use client";

import type { Session, SessionChild } from "./session";

/**
 * Supabase Auth (email OTP) wrapper.
 * The signup flow sends the chosen role (parent | teacher) as user metadata
 * so the `handle_new_user` trigger creates the matching profiles row.
 * Replaces the old localStorage mock entirely.
 */

export type { Role, Session, SessionChild } from "./session";

/** Sends a 6-digit login/signup code to the email (Supabase email OTP). */
export async function sendOtp(email: string): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

/**
 * Verifies the OTP code. On signup, role/name metadata is attached so the
 * DB trigger writes the profile row. Returns the Supabase session.
 */
export async function verifyOtp(
  email: string,
  code: string,
  meta?: { role: "parent" | "teacher"; full_name: string },
): Promise<boolean> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  // Signup metadata goes through updateUser after verification: verifyOtp's
  // options don't accept a data payload, so we patch the metadata right after.
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "email",
  });
  if (error) throw error;

  if (meta) {
    const { error: updateError } = await supabase.auth.updateUser({
      data: { role: meta.role, full_name: meta.full_name },
    });
    if (updateError) throw updateError;
  }
  return true;
}

/** Signs the user out (Supabase clears the session cookies). */
export async function signOut(): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  await supabase.auth.signOut();
}
