import { z } from "zod";
import { isStorageImageUrl } from "@/lib/storage-paths";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/** Empty string or an http(s) URL. Empty is stored as NULL by the services. */
export const optionalHttpUrl = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .refine((value) => value === "" || isHttpUrl(value), {
    message: "Enter a valid http(s) URL",
  });

/** Empty string or an image that lives in this project's storage bucket. */
export const optionalStorageImageUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => value === "" || isStorageImageUrl(value), {
    message: "Image must be uploaded through the dashboard",
  });

export const storageImageUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(isStorageImageUrl, {
    message: "Image must be uploaded through the dashboard",
  });

/** Flattens a ZodError into `{ field: [messages] }` for form display. */
export function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

/** Empty string -> null, otherwise the trimmed value. */
export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}
