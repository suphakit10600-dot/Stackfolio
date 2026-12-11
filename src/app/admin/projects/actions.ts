"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { collectProjectImageUrls } from "@/lib/content/images";
import { refreshProjects } from "@/lib/revalidate";
import { toFieldErrors } from "@/lib/validations/common";
import {
  projectFormSchema,
  projectIdSchema,
  projectStatusSchema,
} from "@/lib/validations/project";
import {
  createProject,
  deleteProject,
  getProjectById,
  setProjectFeatured,
  setProjectStatus,
  updateProject,
} from "@/services/admin/projects";
import { ServiceError } from "@/services/errors";
import { deleteImages, isImageReferenced } from "@/services/storage";
import type { ActionResult } from "@/types";

const INVALID_INPUT = "Please fix the highlighted fields.";

/** Deletes files that no saved project or profile references anymore. */
async function deleteUnreferencedImages(urls: string[]): Promise<void> {
  const unused: string[] = [];
  for (const url of urls) {
    if (!(await isImageReferenced(url))) unused.push(url);
  }
  await deleteImages(unused);
}

/** Creates (id = null) or updates a project. */
export async function saveProjectAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();

  const parsed = projectFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: INVALID_INPUT,
      fieldErrors: toFieldErrors(parsed.error),
    };
  }
  if (id !== null && !projectIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid project id." };
  }

  const message =
    parsed.data.status === "published" ? "Project published." : "Draft saved.";

  return runAction(async () => {
    if (id === null) {
      const project = await createProject(parsed.data);
      refreshProjects();
      return { id: project.id };
    }

    const before = await getProjectById(id);
    if (!before) throw new ServiceError("Project not found.");

    const project = await updateProject(id, parsed.data);
    refreshProjects();

    // Remove files the editor dropped (replaced thumbnail, removed gallery items).
    const stillUsed = new Set(collectProjectImageUrls(project));
    await deleteUnreferencedImages(
      collectProjectImageUrls(before).filter((url) => !stillUsed.has(url)),
    );

    return { id: project.id };
  }, message);
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!projectIdSchema.safeParse(id).success) {
    return { ok: false, error: "Invalid project id." };
  }

  return runAction(async () => {
    const project = await getProjectById(id);
    if (!project) throw new ServiceError("Project not found.");

    await deleteProject(id);
    refreshProjects();
    await deleteUnreferencedImages(collectProjectImageUrls(project));
  }, "Project deleted.");
}

export async function setProjectStatusAction(
  id: string,
  status: unknown,
): Promise<ActionResult> {
  await requireAdmin();

  const parsedStatus = projectStatusSchema.safeParse(status);
  if (!projectIdSchema.safeParse(id).success || !parsedStatus.success) {
    return { ok: false, error: "Invalid request." };
  }

  return runAction(
    async () => {
      await setProjectStatus(id, parsedStatus.data);
      refreshProjects();
    },
    parsedStatus.data === "published" ? "Project published." : "Project unpublished.",
  );
}

export async function setProjectFeaturedAction(
  id: string,
  featured: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!projectIdSchema.safeParse(id).success || typeof featured !== "boolean") {
    return { ok: false, error: "Invalid request." };
  }

  return runAction(
    async () => {
      await setProjectFeatured(id, featured);
      refreshProjects();
    },
    featured ? "Marked as featured." : "Removed from featured.",
  );
}
