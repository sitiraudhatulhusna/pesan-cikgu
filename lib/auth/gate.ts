import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export type PortalRole = "parent" | "teacher" | "admin";

export interface PortalProfile {
  id: string;
  full_name: string;
  role: PortalRole;
}

export const portalPathFor = (role: PortalRole): string =>
  role === "parent" ? "/parent" : role === "teacher" ? "/teacher" : "/admin";

/**
 * Server-side role gate: unauthenticated → landing page ("/"),
 * wrong role → the user's own portal. Returns the profile on success.
 */
export async function requireRole(role: PortalRole): Promise<PortalProfile> {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  console.log(`[AUTH-DEBUG][requireRole] required=${role} user=${user ? `${user.id} <${user.email}>` : "null"}`);
  if (!user) {
    console.log(`[AUTH-DEBUG][requireRole] redirect "/" (no user)`);
    redirect("/");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  console.log(
    `[AUTH-DEBUG][requireRole] profile=${profile ? `role=${profile.role} full_name=${JSON.stringify(profile.full_name)}` : "null"}${profileError ? ` error=${profileError.message}` : ""}`,
  );
  if (!profile) {
    console.log(`[AUTH-DEBUG][requireRole] redirect "/" (no profile)`);
    redirect("/");
  }

  if (profile.role !== role) {
    const to = portalPathFor(profile.role as PortalRole);
    console.log(`[AUTH-DEBUG][requireRole] redirect "${to}" (role mismatch)`);
    redirect(to);
  }

  console.log(`[AUTH-DEBUG][requireRole] OK`);
  return profile as PortalProfile;
}
