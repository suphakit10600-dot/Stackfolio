import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(254),
  password: z
    .string()
    .min(1, "Password is required")
    // bcrypt, used by Supabase Auth, ignores bytes beyond 72.
    .max(72, "Password is too long"),
});

export type LoginInput = z.infer<typeof loginSchema>;
