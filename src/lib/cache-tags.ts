/** Cache tags for public data. Mutations invalidate them with `updateTag`. */
export const CACHE_TAGS = {
  projects: "projects",
  technologies: "technologies",
  profile: "profile",
  experience: "experience",
  /** Certifications and testimonials. */
  credentials: "credentials",
} as const;
