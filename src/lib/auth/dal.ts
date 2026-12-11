import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface AdminUser {
  id: string;
  email: string | undefined;
}

/**
 * Returns the signed-in admin, or null.
 *
 * `auth.getUser()` asks the Supabase Auth server to validate the token, so a
 * revoked or forged session cookie is rejected. The profile lookup then
 * confirms the account holds the admin role. Memoized per request.
 */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  // Session validation reads the clock and calls the Auth server, so it must
  // only run for a real request, never while Next.js prerenders or prefetches.
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") return null;

  return { id: user.id, email: user.email };
});

/**
 * Guard for Server Components, layouts and Server Actions. Redirects to the
 * login page when there is no valid admin session. Call it as close to the
 * data access as possible: a layout check alone does not protect other
 * entry points such as Server Actions.
 */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdminUser();
  if (!admin) redirect("/login");
  return admin;
}
