import { z } from "zod";
import { optionalHttpUrl, optionalStorageImageUrl } from "./common";

export const MAX_SOCIAL_LINKS = 10;

export const profileFormSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(120),
  full_name_th: z.string().trim().max(120),
  job_title: z.string().trim().max(120),
  job_title_th: z.string().trim().max(120),
  bio: z.string().trim().max(4000, "Biography must be 4000 characters or fewer"),
  bio_th: z
    .string()
    .trim()
    .max(4000, "Biography must be 4000 characters or fewer"),
  avatar_url: optionalStorageImageUrl,
  email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === "" || z.email().safeParse(value).success, {
      message: "Enter a valid email address",
    }),
  github_url: optionalHttpUrl,
  linkedin_url: optionalHttpUrl,
  resume_url: optionalHttpUrl,
  resume_url_th: optionalHttpUrl,
  social_links: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Label is required").max(30),
        url: z
          .string()
          .trim()
          .min(1, "URL is required")
          .pipe(optionalHttpUrl),
      }),
    )
    .max(MAX_SOCIAL_LINKS, `At most ${MAX_SOCIAL_LINKS} links`),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
