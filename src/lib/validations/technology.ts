import { z } from "zod";
import { isTechIconKey } from "@/lib/tech-icons";

export const technologyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(50, "Name must be 50 characters or fewer"),
  /** Icon registry key, or an empty string for the default icon. */
  icon: z
    .string()
    .refine((value): boolean => value === "" || isTechIconKey(value), {
      message: "Choose an icon from the list",
    }),
  /** Skill category id, or an empty string for "uncategorized". */
  category_id: z.union([z.literal(""), z.uuid("Invalid category")]),
});

export type TechnologyFormValues = z.infer<typeof technologyFormSchema>;

export const technologyIdSchema = z.uuid("Invalid technology id");

export const skillCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(50, "Name must be 50 characters or fewer"),
  name_th: z.string().trim().max(50, "Name must be 50 characters or fewer"),
  sort_order: z
    .string()
    .trim()
    .regex(/^-?\d{1,5}$/, "Enter a whole number"),
});

export type SkillCategoryFormValues = z.infer<typeof skillCategoryFormSchema>;

export const skillCategoryIdSchema = z.uuid("Invalid category id");
