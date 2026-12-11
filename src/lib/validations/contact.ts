import { z } from "zod";

/**
 * Messages are error *codes* (not sentences) so the form can show them in the
 * visitor's language. See `dict.contact.form.errors`.
 */
export const contactFormSchema = z.object({
  name: z.string().trim().min(1, "required").max(100, "tooLong"),
  email: z.string().trim().min(1, "required").max(254, "tooLong").pipe(z.email("email")),
  message: z.string().trim().min(1, "required").max(4000, "tooLong"),
  /** Honeypot: hidden from people, filled in by naive bots. Must stay empty. */
  website: z.string().max(200).optional(),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;
