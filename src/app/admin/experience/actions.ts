"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { refreshExperience } from "@/lib/revalidate";
import { toFieldErrors } from "@/lib/validations/common";
import {
  experienceFormSchema,
  experienceIdSchema,
} from "@/lib/validations/experience";
import {
  createExperience,
  deleteExperience,
  updateExperience,
} from "@/services/admin/experience";
import type { ActionResult } from "@/types";

/** Creates (id = null) or updates an experience entry. */
export async function saveExperienceAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = experienceFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }
  if (id !== null && !experienceIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid experience id." };
  }

  return runAction(
    async () => {
      if (id === null) await createExperience(parsed.data);
      else await updateExperience(id, parsed.data);
      refreshExperience();
    },
    id === null ? "Experience added." : "Experience updated.",
  );
}

export async function deleteExperienceAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!experienceIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid experience id." };
  }

  return runAction(async () => {
    await deleteExperience(id);
    refreshExperience();
  }, "Experience deleted.");
}
