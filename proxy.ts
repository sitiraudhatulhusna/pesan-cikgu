import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Session refresher (Next.js 16 proxy.ts, runs on the Node.js runtime).
 * Keeps the Supabase SSR session cookies fresh for Server Components:
 * without this, lib/supabase/server.ts cannot set cookies during render
 * and getUser() sees a stale token, making the portal gates redirect
 * logged-in users back to "/".
 * Based on the Supabase Next.js guide's updateSession middleware.
 */
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: do not run code between createServerClient and getUser().
  // Refreshes the session if the access token has expired.
  const { data: userData, error: userError } = await supabase.auth.getUser();
  console.log(
    `[AUTH-DEBUG][proxy] path=${request.nextUrl.pathname} user=${
      userData?.user ? `${userData.user.id} <${userData.user.email}>` : "null"
    }${userError ? ` error=${userError.message}` : ""}`,
  );

  // Route protection stays in the portal gates (requireRole/requireAdmin);
  // this only guarantees the cookies are valid wherever the request lands,
  // so the landing page stays public and no redirect fires while loading.

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match everything except static assets and image optimisation, so the
     * refresher runs on every page request (incl. /parent, /teacher, /admin).
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|ico)$).*)",
  ],
};
