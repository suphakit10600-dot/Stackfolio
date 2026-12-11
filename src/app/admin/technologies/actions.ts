"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { refreshTechnologies } from "@/lib/revalidate";
import { toFieldErrors } from "@/lib/validations/common";
import {
  skillCategoryFormSchema,
  skillCategoryIdSchema,
  technologyFormSchema,
  technologyIdSchema,
} from "@/lib/validations/technology";
import {
  createSkillCategory,
  createTechnology,
  deleteSkillCategory,
  deleteTechnology,
  moveSkillCategory,
  updateSkillCategory,
  updateTechnology,
} from "@/services/admin/technologies";
import type { ActionResult } from "@/types";

const INVALID_INPUT = "Please fix the highlighted fields.";

/** Creates (id = null) or updates a technology. */
export async function saveTechnologyAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();

  const parsed = technologyFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: INVALID_INPUT,
      fieldErrors: toFieldErrors(parsed.error),
    };
  }
  if (id !== null && !technologyIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid technology id." };
  }

  return runAction(
    async () => {
      const technology =
        id === null
          ? await createTechnology(parsed.data)
          : await updateTechnology(id, parsed.data);
      refreshTechnologies();
      return { id: technology.id };
    },
    id === null ? "Technology added." : "Technology updated.",
  );
}

export async function deleteTechnologyAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!technologyIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid technology id." };
  }

  return runAction(async () => {
    await deleteTechnology(id);
    refreshTechnologies();
  }, "Technology deleted.");
}

/** Creates (id = null) or updates a skill category. */
export async function saveSkillCategoryAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = skillCategoryFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: INVALID_INPUT,
      fieldErrors: toFieldErrors(parsed.error),
    };
  }
  if (id !== null && !skillCategoryIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid category id." };
  }

  return runAction(
    async () => {
      if (id === null) await createSkillCategory(parsed.data);
      else await updateSkillCategory(id, parsed.data);
      refreshTechnologies();
    },
    id === null ? "Category added." : "Category updated.",
  );
}

export async function moveSkillCategoryAction(
  id: string,
  direction: "earlier" | "later",
): Promise<ActionResult> {
  await requireAdmin();
  if (!skillCategoryIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid category id." };
  }
  if (direction !== "earlier" && direction !== "later") {
    return { ok: false, error: "Invalid direction." };
  }

  return runAction(async () => {
    await moveSkillCategory(id, direction);
    refreshTechnologies();
  });
}

export async function deleteSkillCategoryAction(
  id: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!skillCategoryIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid category id." };
  }

  return runAction(async () => {
    await deleteSkillCategory(id);
    refreshTechnologies();
  }, "Category deleted.");
}
