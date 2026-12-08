import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Teacher sign-up without an email code.
 *
 * Parents keep the 6-digit email code (Supabase "Confirm email" stays on).
 * Teachers are created here with the email already confirmed, because the
 * school admin approves every teacher account anyway: handle_new_user()
 * still enforces the @moe-dl.edu.my / allowlist rule and sets the profile
 * to status = 'pending', so the account cannot use the teacher portal until
 * the admin approves it.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY (server only — never NEXT_PUBLIC_). When it
 * is missing the route answers 501 and the sign-up form falls back to the
 * normal email-code flow.
 */
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "not_configured" }, { status: 501 });
  }

  let body: { email?: unknown; password?: unknown; full_name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  if (password.length < 8 || password.length > 72) {
    return NextResponse.json({ error: "weak_password" }, { status: 400 });
  }
  if (fullName.length <= 2 || fullName.length > 120) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Same rule as the sign-up form and the handle_new_user trigger.
  const { data: allowed, error: ruleError } = await admin.rpc("is_teacher_email_allowed", {
    p_email: email,
  });
  if (ruleError) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
  if (!allowed) {
    return NextResponse.json({ error: "teacher_email_not_allowed" }, { status: 403 });
  }

  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "teacher", full_name: fullName },
  });

  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes("already") || error.status === 422) {
      return NextResponse.json({ error: "already_registered" }, { status: 409 });
    }
    if (m.includes("password")) {
      return NextResponse.json({ error: "weak_password" }, { status: 400 });
    }
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
