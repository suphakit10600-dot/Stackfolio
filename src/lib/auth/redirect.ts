const SAFE_ADMIN_PATH = /^\/admin(?:\/[\w\-./]*)?$/;

/**
 * Returns `next` only if it is an internal admin path. Anything else
 * (absolute URLs, protocol-relative URLs, other sections) falls back to the
 * dashboard, which prevents open redirects through the login form.
 */
export function safeAdminRedirect(next: string | null | undefined): string {
  if (next && SAFE_ADMIN_PATH.test(next) && !next.includes("..")) {
    return next;
  }
  return "/admin";
}
