import "server-only";
import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { ContactMessage } from "@/types";
import { ServiceError } from "../errors";

/** Newest first. Capped so the inbox page stays fast. */
export async function listMessages(limit = 200): Promise<ContactMessage[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("contact_messages")
    .select("id, name, email, message, locale, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(limit)
    .overrideTypes<ContactMessage[], { merge: false }>();

  if (error) throw new Error(`Failed to load messages: ${error.message}`);
  return data;
}

export async function setMessageRead(id: string, isRead: boolean): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("contact_messages")
    .update({ is_read: isRead }, { count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to update message: ${error.message}`);
  if (!count) throw new ServiceError("Message not found.");
}

export async function deleteMessage(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("contact_messages")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete message: ${error.message}`);
  if (!count) throw new ServiceError("Message not found.");
}

export async function countUnreadMessages(): Promise<number> {
  await requireAdmin();
  const supabase = await createClient();

  const { count, error } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("is_read", false);

  if (error) throw new Error(`Failed to count messages: ${error.message}`);
  return count ?? 0;
}
