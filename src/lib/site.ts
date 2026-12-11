const rawUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const siteConfig = {
  name: "Stackfolio",
  description:
    "Developer portfolio: projects, skills, and experience in full-stack web development.",
  /** Absolute site origin without a trailing slash. */
  url: rawUrl.replace(/\/+$/, ""),
} as const;

export function absoluteUrl(path = "/"): string {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
