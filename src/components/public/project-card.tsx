import { ArrowUpRight, Code, FileText, Images } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { GithubIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/get-dictionary";
import { localizeCategory, localizeProject } from "@/i18n/localize";
import { groupTechnologies } from "@/lib/tech-groups";
import { cn } from "@/lib/utils";
import type { ProjectStage, ProjectSummary, SkillCategory } from "@/types";

interface ProjectCardProps {
  project: ProjectSummary;
  /** Skill categories, used to group the project's technologies. */
  categories: SkillCategory[];
  locale: Locale;
  labels: Dictionary["project"];
  /** Wider side-by-side layout for the featured section on large screens. */
  featured?: boolean;
  priority?: boolean;
}

const STAGE_STYLES: Record<ProjectStage, string> = {
  planned: "border-primary/50 bg-background/80 text-primary",
  in_progress: "border-warning/60 bg-background/80 text-warning",
  completed: "border-success/60 bg-background/80 text-success",
};

/**
 * Project card: cover, development stage, title, summary, every technology,
 * and links, so a visitor sees the essentials before opening the project.
 */
export function ProjectCard({
  project,
  categories,
  locale,
  labels,
  featured,
  priority,
}: ProjectCardProps) {
  const { title, description } = localizeProject(project, locale);
  const detailHref = localePath(locale, `/projects/${project.slug}`);
  const showStage = project.stage !== "completed";
  // Without a thumbnail the first gallery image stands in as the cover.
  const cover = project.thumbnail_url ?? project.gallery[0] ?? null;
  const imageCount = new Set(
    [project.thumbnail_url, ...project.gallery].filter(Boolean),
  ).size;
  const techGroups = groupTechnologies(project.technologies, categories);

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 focus-within:border-primary/50 motion-safe:hover:-translate-y-1",
        featured && "lg:flex-row",
      )}
    >
      <div
        className={cn(
          "relative aspect-video w-full shrink-0 overflow-hidden bg-muted",
          featured && "lg:aspect-auto lg:min-h-64 lg:w-1/2",
        )}
      >
        {cover ? (
          <Image
            src={cover}
            alt={format(labels.thumbnailOf, { title })}
            fill
            priority={priority}
            sizes={
              featured
                ? "(min-width: 1024px) 28rem, 100vw"
                : "(min-width: 1280px) 24rem, (min-width: 640px) 50vw, 100vw"
            }
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 via-muted to-secondary/10"
            aria-hidden="true"
          >
            <Code className="size-10 text-muted-foreground/60" />
          </div>
        )}

        {imageCount > 1 ? (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur">
            <Images className="size-3.5" aria-hidden="true" />
            {format(labels.imagesCount, { count: imageCount })}
          </span>
        ) : null}

        {showStage ? (
          <Badge
            variant="outline"
            className={cn(
              "absolute right-3 top-3 rounded-full px-3 py-1 text-xs backdrop-blur",
              STAGE_STYLES[project.stage],
            )}
          >
            {labels.stage[project.stage]}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="text-lg font-semibold leading-snug">
            <Link
              href={detailHref}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </Link>
          </h3>
          {description ? (
            <p
              className={cn(
                "mt-2 text-sm text-muted-foreground",
                featured ? "line-clamp-4" : "line-clamp-3",
              )}
            >
              {description}
            </p>
          ) : null}
        </div>

        {techGroups.length > 0 ? (
          <dl className="space-y-2" aria-label={labels.techLabel}>
            {techGroups.map((group) => (
              <div
                key={group.category?.id ?? "other"}
                className="flex flex-wrap items-center gap-x-2 gap-y-1.5"
              >
                <dt className="min-w-[4.5rem] font-mono text-xs text-muted-foreground">
                  {group.category
                    ? localizeCategory(group.category, locale)
                    : labels.otherTech}
                </dt>
                <dd className="flex flex-wrap gap-1.5">
                  {group.technologies.map((tech) => (
                    <Badge
                      key={tech.id}
                      variant="outline"
                      className="rounded-full px-2.5 font-mono text-xs"
                    >
                      {tech.name}
                    </Badge>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/60 pt-4 text-sm">
          {project.github_url ? (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-foreground transition-colors hover:text-primary"
            >
              <GithubIcon className="size-4" />
              {labels.viewGithub}
            </a>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 text-muted-foreground/50"
              title={labels.noGithub}
            >
              <GithubIcon className="size-4" />
              {labels.viewGithub}
            </span>
          )}

          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 text-primary transition-colors hover:text-primary/80"
          >
            <FileText className="size-4" aria-hidden="true" />
            {labels.caseStudy}
          </Link>

          {project.demo_url ? (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              {labels.liveDemoLink}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
