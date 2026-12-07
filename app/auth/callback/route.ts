import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Email OTP confirmation callback. Exchanges the code for a session,
 * reads the profile role, and routes the user to their portal.
 * Handles /cikgu (legacy) too since old emails may link there.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (next && next.startsWith("/")) return NextResponse.redirect(`${origin}${next}`);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      let role = "parent";
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, status")
          .eq("id", user.id)
          .single();
        if (profile?.role) role = profile.role;
        if (profile?.role === "teacher" && profile.status !== "approved") {
          const state = profile.status === "rejected" ? "ditolak" : "menunggu";
          return NextResponse.redirect(`${origin}/?pengesahan=${state}`);
        }
      }
      const portal =
        role === "teacher" ? "/teacher" : role === "admin" ? "/admin" : "/parent";
      return NextResponse.redirect(`${origin}${portal}`);
    }
  }

  // No/invalid code: back to the landing page (auth modal).
  return NextResponse.redirect(`${origin}/`);
}
