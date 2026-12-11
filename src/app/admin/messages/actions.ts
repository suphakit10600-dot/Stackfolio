"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { runAction } from "@/lib/actions";
import { recordIdSchema } from "@/lib/validations/credentials";
import { deleteMessage, setMessageRead } from "@/services/admin/messages";
import type { ActionResult } from "@/types";

export async function setMessageReadAction(
  id: string,
  isRead: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!recordIdSchema.safeParse(id).success || typeof isRead !== "boolean") {
    return { ok: false, error: "Invalid request." };
  }
  return runAction(() => setMessageRead(id, isRead));
}

export async function deleteMessageAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!recordIdSchema.safeParse(id).success) return { ok: false, error: "Invalid id." };
  return runAction(() => deleteMessage(id), "Message deleted.");
}
