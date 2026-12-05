import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export interface AdminProfile {
  id: string;
  full_name: string;
  role: string;
}

/**
 * Loads the signed-in user's profile and enforces the admin role.
 * Redirects unauthenticated users to the landing page (auth modal) and
 * non-admins to their own portal.
 */
export async function requireAdmin(): Promise<AdminProfile> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/");

  if (profile.role !== "admin") {
    if (profile.role === "teacher") redirect("/teacher");
    redirect("/parent"); // parents land on the parent portal
  }

  return profile;
}

/** Supabase types the FK embed as an array; unwrap to the single teacher. */
export function unwrapTeacher(t: unknown): { full_name: string } | null {
  if (Array.isArray(t)) return (t[0] as { full_name: string } | undefined) ?? null;
  return (t as { full_name: string } | null) ?? null;
}

/** Server-side stats for the dashboard. Returns nulls when tables are missing. */
export async function fetchAdminStats() {
  await connection();
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, level, teacher:profiles!classes_teacher_id_fkey(full_name)")
    .order("level")
    .order("name");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, role, class_id");

  const { count: messageCount } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .gte(
      "created_at",
      new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString()
    );

  const { count: formsCount } = await supabase
    .from("consent_forms")
    .select("*", { count: "exact", head: true });

  const { count: signaturesCount } = await supabase
    .from("consent_responses")
    .select("*", { count: "exact", head: true });

  const { data: reads } = await supabase
    .from("message_reads")
    .select("reader_id");

  return { classes, profiles, messageCount, formsCount, signaturesCount, reads };
}
