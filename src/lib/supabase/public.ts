import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

/**
 * Stateless, cookie-free Supabase client for public reads.
 *
 * It always acts as the `anon` role, so Row Level Security only exposes
 * published content. Because it never touches request data, it is safe to
 * call inside `'use cache'` functions.
 */
export function createPublicClient() {
  const { url, key } = getSupabaseConfig();

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
