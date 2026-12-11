import "server-only";
import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { emptyToNull } from "@/lib/validations/common";
import type { ProfileFormValues } from "@/lib/validations/profile";
import type { Profile } from "@/types";
import { ServiceError } from "../errors";
import { toProfile } from "../mappers";

export async function getAdminProfile(): Promise<Profile> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", admin.id)
    .maybeSingle();

  if (error) throw new Error(`Failed to load profile: ${error.message}`);
  if (!data) throw new ServiceError("Profile not found.");
  return toProfile(data);
}

/** Returns the previous avatar URL so the caller can delete a replaced file. */
export async function updateAdminProfile(
  values: ProfileFormValues,
): Promise<{ previousAvatarUrl: string | null; previousResumeUrls: string[] }> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data: current, error: readError } = await supabase
    .from("profiles")
    .select("avatar_url, resume_url, resume_url_th")
    .eq("id", admin.id)
    .maybeSingle();
  if (readError) throw new Error(`Failed to load profile: ${readError.message}`);

  const { error, count } = await supabase
    .from("profiles")
    .update(
      {
        full_name: values.full_name,
        full_name_th: values.full_name_th,
        job_title: values.job_title,
        job_title_th: values.job_title_th,
        bio: values.bio,
        bio_th: values.bio_th,
        avatar_url: emptyToNull(values.avatar_url),
        email: emptyToNull(values.email),
        github_url: emptyToNull(values.github_url),
        linkedin_url: emptyToNull(values.linkedin_url),
        resume_url: emptyToNull(values.resume_url),
        resume_url_th: emptyToNull(values.resume_url_th),
        social_links: values.social_links,
      },
      { count: "exact" },
    )
    .eq("id", admin.id);

  if (error) throw new Error(`Failed to update profile: ${error.message}`);
  if (!count) throw new ServiceError("Profile not found.");

  return {
    previousAvatarUrl: current?.avatar_url ?? null,
    previousResumeUrls: [current?.resume_url, current?.resume_url_th].filter(
      (url): url is string => Boolean(url),
    ),
  };
}
