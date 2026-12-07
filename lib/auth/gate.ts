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
    .select("id, full_name, role, status")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/");

  // Teacher accounts need admin approval before any portal opens.
  if (profile.role === "teacher" && profile.status !== "approved") {
    redirect(`/?pengesahan=${profile.status === "rejected" ? "ditolak" : "menunggu"}`);
  }

  if (profile.role !== role) redirect(portalPathFor(profile.role as PortalRole));

  return {
    id: profile.id,
    full_name: profile.full_name,
    role: profile.role as PortalRole,
  };
}
