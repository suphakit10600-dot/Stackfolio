import { renderOgCard } from "@/lib/og";
import { siteConfig } from "@/lib/site";
import { getPublishedProjectBySlug } from "@/services/portfolio";

export const alt = "Project preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Share card for a project without a cover image (projects with a cover use it
 * directly, see generateMetadata). English text only: the built-in font has no
 * Thai glyphs.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);
  const host = new URL(siteConfig.url).host;

  if (!project) {
    return renderOgCard({
      label: "projects",
      title: siteConfig.name,
      subtitle: siteConfig.description,
      host,
      ...size,
    });
  }

  return renderOgCard({
    label: "projects",
    title: project.title,
    subtitle: project.description,
    tags: project.technologies.map((tech) => tech.name),
    host,
    ...size,
  });
}
