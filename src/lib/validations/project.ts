import { z } from "zod";
import {
  SLUG_PATTERN,
  optionalHttpUrl,
  optionalStorageImageUrl,
  storageImageUrl,
} from "./common";

export const MAX_GALLERY_IMAGES = 12;

export const PROJECT_STAGES = ["planned", "in_progress", "completed"] as const;

export const projectFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(120, "Title must be 120 characters or fewer"),
  title_th: z.string().trim().max(120, "Title must be 120 characters or fewer"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(80, "Slug must be 80 characters or fewer")
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer"),
  description_th: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer"),
  /** Editor HTML. Sanitized again on the server before it is stored. */
  content: z.string().max(200_000, "Content is too long"),
  content_th: z.string().max(200_000, "Content is too long"),
  thumbnail_url: optionalStorageImageUrl,
  gallery: z
    .array(storageImageUrl)
    .max(MAX_GALLERY_IMAGES, `At most ${MAX_GALLERY_IMAGES} gallery images`),
  github_url: optionalHttpUrl,
  demo_url: optionalHttpUrl,
  technology_ids: z.array(z.uuid()).max(40),
  featured: z.boolean(),
  status: z.enum(["draft", "published"]),
  stage: z.enum(PROJECT_STAGES),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

export const projectStatusSchema = z.enum(["draft", "published"]);

export const projectIdSchema = z.uuid("Invalid project id");

export const projectListFiltersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["all", "draft", "published"]).default("all"),
});
