"use server";

import { hasLocale, type Locale } from "@/i18n/config";
import { contactFormSchema } from "@/lib/validations/contact";
import { submitContactMessage } from "@/services/contact";

export type ContactResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "rate_limited" | "failed" };

/**
 * Public Server Action: anyone can call it, so everything is validated here
 * and again by the database function that stores the message.
 */
export async function sendContactMessage(
  input: unknown,
  locale: string,
): Promise<ContactResult> {
  const safeLocale: Locale = hasLocale(locale) ? locale : "en";
  const parsed = contactFormSchema.safeParse(input);

  // Honeypot: real visitors never see this field. Pretend success to bots.
  if (
    typeof input === "object" &&
    input !== null &&
    "website" in input &&
    typeof input.website === "string" &&
    input.website.trim() !== ""
  ) {
    return { ok: true };
  }

  if (!parsed.success) return { ok: false, reason: "invalid" };

  const result = await submitContactMessage(parsed.data, safeLocale);
  return result.ok ? { ok: true } : { ok: false, reason: result.reason };
}
