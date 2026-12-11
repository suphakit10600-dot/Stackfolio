"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { refreshProfile } from "@/lib/revalidate";
import { toFieldErrors } from "@/lib/validations/common";
import { profileFormSchema } from "@/lib/validations/profile";
import { updateAdminProfile } from "@/services/admin/profile";
import {
  deleteDocuments,
  deleteImages,
  isImageReferenced,
} from "@/services/storage";
import type { ActionResult } from "@/types";

export async function saveProfileAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();

  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  return runAction(async () => {
    const { previousAvatarUrl, previousResumeUrls } = await updateAdminProfile(
      parsed.data,
    );
    refreshProfile();

    // Delete uploaded CVs that were replaced or removed.
    const keptResumes = new Set([
      parsed.data.resume_url,
      parsed.data.resume_url_th,
    ]);
    await deleteDocuments(previousResumeUrls.filter((url) => !keptResumes.has(url)));

    const nextAvatar = parsed.data.avatar_url || null;
    if (
      previousAvatarUrl &&
      previousAvatarUrl !== nextAvatar &&
      !(await isImageReferenced(previousAvatarUrl))
    ) {
      await deleteImages([previousAvatarUrl]);
    }
  }, "Settings saved.");
}
