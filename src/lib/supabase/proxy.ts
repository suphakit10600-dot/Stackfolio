import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

/**
 * Refreshes the Supabase session cookies for a request and reports whether the
 * visitor holds a valid session.
 *
 * This is only an optimistic check used for redirects. `getClaims()` verifies
 * the JWT signature but does not ask the Auth server whether the user still
 * exists, so real authorization happens in `requireAdmin()` and in RLS.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, key } = getSupabaseConfig();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  return { response: () => response, isAuthenticated: Boolean(data?.claims) };
}
