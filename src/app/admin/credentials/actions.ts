"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { refreshCredentials } from "@/lib/revalidate";
import { toFieldErrors } from "@/lib/validations/common";
import {
  certificationFormSchema,
  recordIdSchema,
  testimonialFormSchema,
} from "@/lib/validations/credentials";
import {
  createCertification,
  createTestimonial,
  deleteCertification,
  deleteTestimonial,
  updateCertification,
  updateTestimonial,
} from "@/services/admin/credentials";
import type { ActionResult } from "@/types";

const INVALID_INPUT = "Please fix the highlighted fields.";

/** Creates (id = null) or updates a certification. */
export async function saveCertificationAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = certificationFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: INVALID_INPUT, fieldErrors: toFieldErrors(parsed.error) };
  }
  if (id !== null && !recordIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid id." };
  }

  return runAction(
    async () => {
      if (id === null) await createCertification(parsed.data);
      else await updateCertification(id, parsed.data);
      refreshCredentials();
    },
    id === null ? "Certification added." : "Certification updated.",
  );
}

export async function deleteCertificationAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!recordIdSchema.safeParse(id).success) return { ok: false, error: "Invalid id." };

  return runAction(async () => {
    await deleteCertification(id);
    refreshCredentials();
  }, "Certification deleted.");
}

/** Creates (id = null) or updates a testimonial. */
export async function saveTestimonialAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = testimonialFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: INVALID_INPUT, fieldErrors: toFieldErrors(parsed.error) };
  }
  if (id !== null && !recordIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid id." };
  }

  return runAction(
    async () => {
      if (id === null) await createTestimonial(parsed.data);
      else await updateTestimonial(id, parsed.data);
      refreshCredentials();
    },
    id === null ? "Testimonial added." : "Testimonial updated.",
  );
}

export async function deleteTestimonialAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!recordIdSchema.safeParse(id).success) return { ok: false, error: "Invalid id." };

  return runAction(async () => {
    await deleteTestimonial(id);
    refreshCredentials();
  }, "Testimonial deleted.");
}
