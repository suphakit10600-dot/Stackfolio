import { z } from "zod";
import { optionalHttpUrl } from "./common";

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

export const certificationFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  name_th: z.string().trim().max(160),
  issuer: z.string().trim().max(120),
  issuer_th: z.string().trim().max(120),
  issued_year: year,
  issued_month: month,
  credential_url: optionalHttpUrl,
});

export type CertificationFormValues = z.infer<typeof certificationFormSchema>;

export const testimonialFormSchema = z.object({
  quote: z.string().trim().min(1, "Quote is required").max(800, "At most 800 characters"),
  quote_th: z.string().trim().max(800, "At most 800 characters"),
  author: z.string().trim().min(1, "Author is required").max(100),
  author_th: z.string().trim().max(100),
  role: z.string().trim().max(120),
  role_th: z.string().trim().max(120),
  sort_order: z
    .string()
    .trim()
    .regex(/^-?\d{1,5}$/, "Enter a whole number"),
});

export type TestimonialFormValues = z.infer<typeof testimonialFormSchema>;

export const recordIdSchema = z.uuid("Invalid id");
