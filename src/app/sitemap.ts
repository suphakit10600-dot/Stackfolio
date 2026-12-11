import type { MetadataRoute } from "next";
import { localePath, locales } from "@/i18n/config";
import { absoluteUrl } from "@/lib/site";
import { getPublishedSlugs } from "@/services/portfolio";

/** One entry per language, each pointing at its translations. */
function localizedEntries(
  path: string,
  options: Pick<MetadataRoute.Sitemap[number], "changeFrequency" | "priority" | "lastModified">,
): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    locales.map((locale) => [locale, absoluteUrl(localePath(locale, path))]),
  );

  return locales.map((locale) => ({
    url: absoluteUrl(localePath(locale, path)),
    alternates: { languages },
    ...options,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getPublishedSlugs();

  return [
    ...localizedEntries("/", { changeFrequency: "monthly", priority: 1 }),
    ...localizedEntries("/about", { changeFrequency: "monthly", priority: 0.7 }),
    ...localizedEntries("/projects", { changeFrequency: "weekly", priority: 0.9 }),
    ...projects.flatMap(({ slug, updated_at }) =>
      localizedEntries(`/projects/${slug}`, {
        lastModified: new Date(updated_at),
        changeFrequency: "monthly",
        priority: 0.8,
      }),
    ),
  ];
}
