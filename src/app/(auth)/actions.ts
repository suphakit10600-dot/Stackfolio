"use server";

import { redirect } from "next/navigation";
import { safeAdminRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { toFieldErrors } from "@/lib/validations/common";
import type { ActionResult } from "@/types";

const GENERIC_LOGIN_ERROR = "Invalid email or password.";

/**
 * Signs the admin in. On success it redirects, so it only ever *returns* a
 * failure. The same message is used for unknown emails and wrong passwords
 * to avoid revealing which accounts exist.
 */
export async function signIn(
  input: LoginInput,
  next?: string,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  // Confirm the account really is the admin before keeping the session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return { ok: false, error: "This account does not have admin access." };
  }

  redirect(safeAdminRedirect(next));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
