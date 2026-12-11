import { NextResponse, type NextRequest } from "next/server";
import {
  LOCALE_COOKIE,
  hasLocale,
  localePath,
  negotiateLocale,
} from "@/i18n/config";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Two jobs, each limited by `config.matcher`:
 *
 * 1. Public pages: a path without a language prefix (`/`, `/projects`) is
 *    redirected to `/en/...` or `/th/...`. Prefixed pages never reach this
 *    function, so they stay fully static and cacheable.
 * 2. Admin area, login and upload endpoint: refreshes the Supabase session
 *    cookie and performs an optimistic redirect. This is NOT the security
 *    boundary: layouts, Server Actions and Route Handlers call
 *    `requireAdmin()` themselves and the database enforces RLS.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  const isLogin = pathname === "/login";
  const isUploadApi = pathname.startsWith("/api/upload");

  if (!isAdminArea && !isLogin && !isUploadApi) {
    return redirectToLocale(request);
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const { response, isAuthenticated } = await updateSession(request);

  if (!isAuthenticated && isAdminArea) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    return redirectWithCookies(loginUrl, response());
  }

  if (!isAuthenticated && isUploadApi) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // /login is intentionally not redirected here. A token can look valid to
  // getClaims() while the account is gone or the session was revoked, and
  // bouncing /login -> /admin -> /login would loop. The login page performs the
  // authoritative check itself (see LoginContent).
  return response();
}

/** Sends `/foo` to `/en/foo` or `/th/foo` based on cookie, then Accept-Language. */
function redirectToLocale(request: NextRequest) {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = hasLocale(cookie)
    ? cookie
    : negotiateLocale(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = localePath(locale, request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

/** Redirects while keeping any refreshed session cookies. */
function redirectWithCookies(url: URL, source: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of source.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/login",
    "/api/upload/:path*",
    // Every other page that has no /en or /th prefix yet. Static files
    // (anything with a dot), Next.js internals and the API are skipped.
    "/((?!(?:en|th)(?:/|$)|admin|login|api/|_next/|.*\\..*).*)",
  ],
};
