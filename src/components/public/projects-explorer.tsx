"use client";

import { Search, SearchX, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { ProjectCard } from "@/components/public/project-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";
import type { ProjectSummary, SkillCategory, Technology } from "@/types";

interface ProjectsExplorerProps {
  projects: ProjectSummary[];
  /** Only technologies used by at least one published project. */
  technologies: Technology[];
  categories: SkillCategory[];
  locale: Locale;
  labels: Dictionary["projects"];
  cardLabels: Dictionary["project"];
}

/**
 * Search and technology filter. The full published list is cached on the
 * server, so filtering happens in the browser without extra requests.
 */
export function ProjectsExplorer({
  projects,
  technologies,
  categories,
  locale,
  labels,
  cardLabels,
}: ProjectsExplorerProps) {
  const [query, setQuery] = useState("");
  const [activeTechId, setActiveTechId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || activeTechId !== null;

  const filtered = useMemo(
    () =>
      projects.filter((project) => {
        // Match either language so a Thai visitor can still search by the English name.
        const matchesName =
          normalizedQuery.length === 0 ||
          [project.title, project.title_th].some((text) =>
            text.toLowerCase().includes(normalizedQuery),
          );
        const matchesTech =
          activeTechId === null ||
          project.technologies.some((tech) => tech.id === activeTechId);
        return matchesName && matchesTech;
      }),
    [projects, normalizedQuery, activeTechId],
  );

  const featured = projects.filter((project) => project.featured);
  const rest = projects.filter((project) => !project.featured);

  function resetFilters() {
    setQuery("");
    setActiveTechId(null);
  }

  const grid = (items: ProjectSummary[]) => (
    <ProjectGrid
      projects={items}
      categories={categories}
      locale={locale}
      cardLabels={cardLabels}
    />
  );

  return (
    <div>
      <div className="space-y-4">
        <div className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor="project-search" className="sr-only">
            {labels.searchLabel}
          </label>
          <Input
            id="project-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.searchPlaceholder}
            className="pl-9"
            autoComplete="off"
          />
        </div>

        {technologies.length > 0 ? (
          <div
            role="group"
            aria-label={labels.filterLabel}
            className="flex flex-wrap gap-2"
          >
            <FilterChip
              pressed={activeTechId === null}
              onClick={() => setActiveTechId(null)}
            >
              {labels.all}
            </FilterChip>
            {technologies.map((tech) => (
              <FilterChip
                key={tech.id}
                pressed={activeTechId === tech.id}
                onClick={() =>
                  setActiveTechId((current) =>
                    current === tech.id ? null : tech.id,
                  )
                }
              >
                {tech.name}
              </FilterChip>
            ))}
          </div>
        ) : null}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {format(labels.resultsCount, { count: filtered.length })}
      </p>

      {projects.length === 0 ? (
        <EmptyState
          title={labels.emptyTitle}
          description={labels.emptyDescription}
        />
      ) : isFiltering ? (
        filtered.length === 0 ? (
          <EmptyState
            title={labels.noMatchTitle}
            description={labels.noMatchDescription}
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                <X aria-hidden="true" />
                {labels.clearFilters}
              </Button>
            }
          />
        ) : (
          <section aria-label={labels.searchResults} className="mt-8">
            {grid(filtered)}
          </section>
        )
      ) : (
        <>
          {featured.length > 0 ? (
            <section aria-labelledby="featured-projects-heading" className="mt-10">
              <h2
                id="featured-projects-heading"
                className="mb-4 font-mono text-sm text-primary"
              >
                {labels.featuredHeading}
              </h2>
              <ul className="grid gap-6 xl:grid-cols-2">
                {featured.map((project, index) => (
                  <li key={project.id}>
                    <ProjectCard
                      project={project}
                      categories={categories}
                      locale={locale}
                      labels={cardLabels}
                      featured
                      priority={index === 0}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {rest.length > 0 ? (
            <section aria-labelledby="all-projects-heading" className="mt-12">
              <h2
                id="all-projects-heading"
                className="mb-4 font-mono text-sm text-primary"
              >
                {featured.length > 0 ? labels.moreHeading : labels.allHeading}
              </h2>
              {grid(rest)}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function ProjectGrid({
  projects,
  categories,
  locale,
  cardLabels,
}: {
  projects: ProjectSummary[];
  categories: SkillCategory[];
  locale: Locale;
  cardLabels: Dictionary["project"];
}) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <li key={project.id}>
          <ProjectCard
            project={project}
            categories={categories}
            locale={locale}
            labels={cardLabels}
          />
        </li>
      ))}
    </ul>
  );
}

function FilterChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        pressed
          ? "border-primary bg-primary/15 text-primary"
          : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
      <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}
