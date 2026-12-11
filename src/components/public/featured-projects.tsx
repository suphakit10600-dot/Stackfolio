import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { FadeIn } from "@/components/public/fade-in";
import { ProjectCard } from "@/components/public/project-card";
import { SectionHeading } from "@/components/public/section-heading";
import { Button } from "@/components/ui/button";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { ProjectSummary, SkillCategory } from "@/types";

interface FeaturedProjectsProps {
  projects: ProjectSummary[];
  categories: SkillCategory[];
  locale: Locale;
  dict: Dictionary;
}

export function FeaturedProjects({
  projects,
  categories,
  locale,
  dict,
}: FeaturedProjectsProps) {
  return (
    <section
      id="projects"
      aria-labelledby="featured-heading"
      className="container-page scroll-mt-20 py-16 sm:py-20"
    >
      <FadeIn className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          id="featured-heading"
          eyebrow={dict.featured.eyebrow}
          title={dict.featured.title}
          description={dict.featured.description}
        />
        <Button asChild variant="ghost">
          <Link href={localePath(locale, "/projects")}>
            {dict.featured.allProjects}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </FadeIn>

      {projects.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          {dict.featured.empty}
        </p>
      ) : (
        <ul className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project, index) => (
            <li key={project.id}>
              <FadeIn delay={index * 0.08} className="h-full">
                <ProjectCard
                  project={project}
                  categories={categories}
                  locale={locale}
                  labels={dict.project}
                  priority={index === 0}
                />
              </FadeIn>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
