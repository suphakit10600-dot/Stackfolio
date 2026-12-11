import { z } from "zod";

export const EXPERIENCE_KINDS = ["work", "education", "project", "other"] as const;

const year = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Enter a 4-digit year")
  .refine((value) => Number(value) >= 1970 && Number(value) <= 2100, {
    message: "Year must be between 1970 and 2100",
  });

const month = z
  .string()
  .refine((value) => value === "" || (Number(value) >= 1 && Number(value) <= 12), {
    message: "Invalid month",
  });

/**
 * Form values are strings so empty inputs are representable. The service
 * converts them to numbers / nulls before saving.
 */
export const experienceFormSchema = z
  .object({
    kind: z.enum(EXPERIENCE_KINDS),
    role: z.string().trim().min(1, "Role is required").max(120),
    role_th: z.string().trim().max(120),
    organization: z.string().trim().max(120),
    organization_th: z.string().trim().max(120),
    description: z.string().trim().max(2000, "At most 2000 characters"),
    description_th: z.string().trim().max(2000, "At most 2000 characters"),
    start_year: year,
    start_month: month,
    is_current: z.boolean(),
    end_year: z.string().trim(),
    end_month: month,
  })
  .superRefine((value, ctx) => {
    if (value.is_current) return;

    const parsed = year.safeParse(value.end_year);
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        path: ["end_year"],
        message: value.end_year === "" ? "End year is required" : parsed.error.issues[0].message,
      });
      return;
    }

    const start = Number(value.start_year) * 12 + Number(value.start_month || 1);
    const end = Number(value.end_year) * 12 + Number(value.end_month || 12);
    if (end < start) {
      ctx.addIssue({
        code: "custom",
        path: ["end_year"],
        message: "End must not be before the start",
      });
    }
  });

export type ExperienceFormValues = z.infer<typeof experienceFormSchema>;

export const experienceIdSchema = z.uuid("Invalid experience id");
