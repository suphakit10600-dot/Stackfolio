import { renderOgCard } from "@/lib/og";
import { siteConfig } from "@/lib/site";
import { getProfile, getSkillGroups } from "@/services/portfolio";

export const alt = "Developer portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default share card for the home page, About and Projects (English text only). */
export default async function Image() {
  const [profile, groups] = await Promise.all([getProfile(), getSkillGroups()]);

  const tags = groups
    .flatMap((group) => group.technologies)
    .map((tech) => tech.name);

  return renderOgCard({
    label: "portfolio",
    title: profile?.full_name || siteConfig.name,
    subtitle: profile?.job_title || siteConfig.description,
    tags,
    host: new URL(siteConfig.url).host,
    ...size,
  });
}
