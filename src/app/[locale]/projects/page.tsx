import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectsExplorer } from "@/components/public/projects-explorer";
import { SectionHeading } from "@/components/public/section-heading";
import { hasLocale, localePath } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { OPEN_GRAPH_LOCALE, localizedAlternates } from "@/lib/seo";
import { getPublishedProjects, getSkillGroups } from "@/services/portfolio";
import type { Technology } from "@/types";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/projects">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) return {};

  const dict = getDictionary(locale);
  return {
    title: dict.projects.title,
    description: dict.projects.metaDescription,
    alternates: localizedAlternates(locale, "/projects"),
    openGraph: {
      title: dict.projects.title,
      description: dict.projects.metaDescription,
      url: localePath(locale, "/projects"),
      locale: OPEN_GRAPH_LOCALE[locale],
    },
  };
}

export default async function ProjectsPage({
  params,
}: PageProps<"/[locale]/projects">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const [projects, groups] = await Promise.all([
    getPublishedProjects(),
    getSkillGroups(),
  ]);
  const categories = groups.flatMap((group) => (group.category ? [group.category] : []));

  // Offer only technologies that at least one published project uses.
  const usedTechnologies = new Map<string, Technology>();
  for (const project of projects) {
    for (const tech of project.technologies) {
      usedTechnologies.set(tech.id, tech);
    }
  }
  const technologies = [...usedTechnologies.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <div className="container-page py-14 sm:py-20">
      <SectionHeading
        as="h1"
        eyebrow={dict.projects.eyebrow}
        title={dict.projects.title}
        description={dict.projects.description}
      />
      <div className="mt-8 sm:mt-10">
        <ProjectsExplorer
          projects={projects}
          technologies={technologies}
          categories={categories}
          locale={locale}
          labels={dict.projects}
          cardLabels={dict.project}
        />
      </div>
    </div>
  );
}
