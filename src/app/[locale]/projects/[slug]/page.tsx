import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GithubIcon } from "@/components/icons";
import { FadeIn } from "@/components/public/fade-in";
import { ImageGallery } from "@/components/public/image-gallery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { hasLocale, localePath, locales, type Locale } from "@/i18n/config";
import { format, getDictionary } from "@/i18n/get-dictionary";
import { localizeCategory, localizeProject, pick } from "@/i18n/localize";
import { groupTechnologies } from "@/lib/tech-groups";
import { OPEN_GRAPH_LOCALE, localizedAlternates } from "@/lib/seo";
import { TechIcon } from "@/lib/tech-icons";
import { cn, formatDate, stripHtml } from "@/lib/utils";
import {
  getPublishedProjectBySlug,
  getPublishedSlugs,
  getSkillGroups,
} from "@/services/portfolio";
import type { ProjectStage } from "@/types";

type Props = PageProps<"/[locale]/projects/[slug]">;

/**
 * Cache Components rejects an empty `generateStaticParams`. Real slugs only
 * contain a-z, 0-9 and hyphens, so this value can never match a project.
 */
const PLACEHOLDER_SLUG = "__placeholder__";

const STAGE_STYLES: Record<ProjectStage, string> = {
  planned: "border-primary/50 text-primary",
  in_progress: "border-warning/60 text-warning",
  completed: "border-success/60 text-success",
};

export async function generateStaticParams() {
  const slugs = await getPublishedSlugs();
  const list = slugs.length === 0 ? [{ slug: PLACEHOLDER_SLUG }] : slugs;
  return locales.flatMap((locale) => list.map(({ slug }) => ({ locale, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(locale) || slug === PLACEHOLDER_SLUG) return {};

  const dict = getDictionary(locale);
  const project = await getPublishedProjectBySlug(slug);
  if (!project) return { title: dict.project.notFoundTitle };

  const { title, description: summary } = localizeProject(project, locale);
  const html = pick(locale, project.content_html, project.content_html_th);
  const description = summary || stripHtml(html).slice(0, 160);
  const path = `/projects/${project.slug}`;
  const ogImage = project.thumbnail_url ?? project.gallery[0] ?? null;

  return {
    title,
    description,
    alternates: localizedAlternates(locale, path),
    openGraph: {
      type: "article",
      title,
      description,
      url: localePath(locale, path),
      locale: OPEN_GRAPH_LOCALE[locale],
      // Without a cover the generated card (./opengraph-image.tsx) is used.
      // The `images` key must be absent, not undefined, or it overrides that file.
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function ProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<ProjectSkeleton />}>
      <ProjectDetail params={params} />
    </Suspense>
  );
}

async function ProjectDetail({ params }: Pick<Props, "params">) {
  const { locale: rawLocale, slug } = await params;
  if (!hasLocale(rawLocale) || slug === PLACEHOLDER_SLUG) notFound();
  const locale: Locale = rawLocale;

  const dict = getDictionary(locale);
  const [project, skillGroups] = await Promise.all([
    getPublishedProjectBySlug(slug),
    getSkillGroups(),
  ]);
  if (!project) notFound();

  const categories = skillGroups.flatMap((group) =>
    group.category ? [group.category] : [],
  );
  const techGroups = groupTechnologies(project.technologies, categories);
  const { title, description } = localizeProject(project, locale);
  const contentHtml = pick(locale, project.content_html, project.content_html_th);
  const showStage = project.stage !== "completed";
  const cover = project.thumbnail_url ?? project.gallery[0] ?? null;

  return (
    <article className="container-page py-10 sm:py-16">
      <FadeIn>
        <Link
          href={localePath(locale, "/projects")}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {dict.project.back}
        </Link>

        <header className="mt-6 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-sm text-primary">
              {formatDate(project.created_at, locale === "th" ? "th-TH-u-ca-gregory" : "en-US")}
            </p>
            {showStage ? (
              <Badge
                variant="outline"
                className={cn("rounded-full px-3 py-0.5", STAGE_STYLES[project.stage])}
              >
                {dict.project.stage[project.stage]}
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-2 text-balance break-words text-3xl font-bold tracking-tight sm:text-5xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              {description}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            {project.demo_url ? (
              <Button asChild>
                <a href={project.demo_url} target="_blank" rel="noopener noreferrer">
                  {dict.project.liveDemo}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
            ) : null}
            {project.github_url ? (
              <Button asChild variant="outline">
                <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                  <GithubIcon className="size-4" />
                  {dict.project.githubRepo}
                </a>
              </Button>
            ) : null}
          </div>
        </header>
      </FadeIn>

      {cover ? (
        <FadeIn className="mt-8 sm:mt-10" delay={0.1}>
          <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-muted">
            <Image
              src={cover}
              alt={format(dict.project.coverOf, { title })}
              fill
              priority
              sizes="(min-width: 1152px) 72rem, 100vw"
              className="object-cover"
            />
          </div>
        </FadeIn>
      ) : null}

      {project.gallery.length > 0 ? (
        <section aria-labelledby="gallery-heading" className="mt-8 sm:mt-10">
          <h2 id="gallery-heading" className="mb-4 text-xl font-semibold">
            {dict.project.gallery}
          </h2>
          <ImageGallery images={project.gallery} title={title} labels={dict.project} />
        </section>
      ) : null}

      <div className="mt-10 grid gap-10 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12">
        <div className="min-w-0">
          {contentHtml ? (
            <div
              className="rich-content"
              // Sanitized with a tag/attribute allowlist in renderRichText().
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          ) : (
            <p className="text-muted-foreground">{dict.project.comingSoon}</p>
          )}
        </div>

        <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          {techGroups.length > 0 ? (
            <section aria-labelledby="tech-used-heading">
              <h2
                id="tech-used-heading"
                className="mb-3 font-mono text-sm text-primary"
              >
                {dict.project.techStack}
              </h2>
              <div className="space-y-4">
                {techGroups.map((group) => (
                  <div key={group.category?.id ?? "other"}>
                    <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                      {group.category
                        ? localizeCategory(group.category, locale)
                        : dict.project.otherTech}
                    </h3>
                    <ul className="flex flex-wrap gap-2">
                      {group.technologies.map((tech) => (
                        <li key={tech.id}>
                          <Badge variant="outline" className="gap-1.5 py-1 font-mono">
                            <TechIcon name={tech.icon} className="size-3.5 text-primary" />
                            {tech.name}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="links-heading">
            <h2
              id="links-heading"
              className="mb-3 font-mono text-sm text-primary"
            >
              {dict.project.links}
            </h2>
            <ul className="space-y-2 text-sm">
              {project.github_url ? (
                <li>
                  <a
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
                  >
                    <GithubIcon className="size-4" />
                    {dict.project.sourceCode}
                  </a>
                </li>
              ) : null}
              {project.demo_url ? (
                <li>
                  <a
                    href={project.demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
                  >
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    {dict.project.liveDemoLink}
                  </a>
                </li>
              ) : null}
              {!project.github_url && !project.demo_url ? (
                <li className="text-muted-foreground">{dict.project.noLinks}</li>
              ) : null}
            </ul>
          </section>
        </aside>
      </div>

    </article>
  );
}

function ProjectSkeleton() {
  return (
    <div className="container-page py-10 sm:py-16" aria-busy="true">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-6 h-12 w-3/4 max-w-xl" />
      <Skeleton className="mt-4 h-5 w-full max-w-2xl" />
      <Skeleton className="mt-10 aspect-video w-full" />
    </div>
  );
}
