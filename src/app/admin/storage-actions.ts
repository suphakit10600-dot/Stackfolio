"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { isStorageImageUrl } from "@/lib/storage-paths";
import { deleteImages, isImageReferenced } from "@/services/storage";
import type { ActionResult } from "@/types";

/**
 * Deletes an image that was uploaded in the current editing session but never
 * saved. Images referenced by saved content are protected and left in place;
 * they are cleaned up when the owning project or profile is saved.
 */
export async function discardUploadedImageAction(
  url: string,
): Promise<ActionResult> {
  await requireAdmin();

  if (typeof url !== "string" || !isStorageImageUrl(url)) {
    return { ok: false, error: "Invalid image." };
  }

  return runAction(async () => {
    if (await isImageReferenced(url)) return;
    await deleteImages([url]);
  });
}
