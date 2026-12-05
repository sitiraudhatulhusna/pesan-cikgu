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

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/");

  if (profile.role !== role) redirect(portalPathFor(profile.role as PortalRole));

  return profile as PortalProfile;
}
