import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createPublicClient } from "@/lib/supabase/public";
import type { ContactFormValues } from "@/lib/validations/contact";
import type { Locale } from "@/i18n/config";

export type ContactFailure = "rate_limited" | "invalid" | "failed";

/**
 * One-way hash of the sender's IP, used by the database to rate limit. The raw
 * address is never stored. When no proxy header is present the hash is the
 * same for everyone, so the global cap in the database still applies.
 */
async function senderFingerprint(): Promise<string> {
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";
  return createHash("sha256").update(`devfolio-contact:${ip}`).digest("hex");
}

/** Stores a message through the rate-limited database function. */
export async function submitContactMessage(
  values: Pick<ContactFormValues, "name" | "email" | "message">,
  locale: Locale,
): Promise<{ ok: true } | { ok: false; reason: ContactFailure }> {
  const { error } = await createPublicClient().rpc("submit_contact_message", {
    p_name: values.name,
    p_email: values.email,
    p_message: values.message,
    p_locale: locale,
    p_fingerprint: await senderFingerprint(),
  });

  if (!error) return { ok: true };

  if (error.message.includes("rate_limited")) {
    return { ok: false, reason: "rate_limited" };
  }
  if (error.message.includes("invalid_input")) {
    return { ok: false, reason: "invalid" };
  }

  console.error("Contact message failed:", error.message);
  return { ok: false, reason: "failed" };
}
