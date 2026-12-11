import { FolderOpen, Plus, Search, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectRowActions } from "@/components/admin/project-row-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { projectListFiltersSchema } from "@/lib/validations/project";
import { cn, formatDate } from "@/lib/utils";
import { listProjects } from "@/services/admin/projects";

export const metadata: Metadata = { title: "Projects" };
export const instant = false;

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
] as const;

export default async function AdminProjectsPage(
  props: PageProps<"/admin/projects">,
) {
  const raw = await props.searchParams;
  const filters = projectListFiltersSchema.catch({ status: "all" }).parse({
    q: typeof raw.q === "string" ? raw.q : undefined,
    status: typeof raw.status === "string" ? raw.status : undefined,
  });

  const projects = await listProjects(filters);
  const isFiltered = Boolean(filters.q) || filters.status !== "all";

  function tabHref(status: string) {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (status !== "all") params.set("status", status);
    const query = params.toString();
    return query ? `/admin/projects?${query}` : "/admin/projects";
  }

  return (
    <>
      <PageHeader
        title="Projects"
        description="Create, edit, publish and remove portfolio projects."
        actions={
          <Button asChild>
            <Link href="/admin/projects/new">
              <Plus aria-hidden="true" />
              New project
            </Link>
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filter by status" className="flex gap-1 rounded-lg bg-muted p-1">
          {STATUS_TABS.map((tab) => (
            <Link
              key={tab.value}
              href={tabHref(tab.value)}
              aria-current={filters.status === tab.value ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                filters.status === tab.value &&
                  "bg-background text-foreground shadow-sm",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <form action="/admin/projects" method="get" role="search" className="flex gap-2">
          {filters.status !== "all" ? (
            <input type="hidden" name="status" value={filters.status} />
          ) : null}
          <label htmlFor="q" className="sr-only">
            Search projects by name
          </label>
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={filters.q ?? ""}
            placeholder="Search by name…"
            maxLength={100}
            className="w-56"
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Search">
            <Search />
          </Button>
        </form>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <FolderOpen className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">
            {isFiltered ? "No projects match your filters" : "No projects yet"}
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {isFiltered
              ? "Try a different search or clear the filters."
              : "Create a project to showcase your work."}
          </p>
          {isFiltered ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/projects">Clear filters</Link>
            </Button>
          ) : (
            <Button asChild size="sm">
              <Link href="/admin/projects/new">
                <Plus aria-hidden="true" />
                New project
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Technologies</TableHead>
                <TableHead className="hidden sm:table-cell">Updated</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="max-w-xs">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/projects/${project.id}/edit`}
                        className="truncate font-medium hover:text-primary"
                      >
                        {project.title}
                      </Link>
                      {project.featured ? (
                        <Star
                          className="size-3.5 shrink-0 fill-warning text-warning"
                          aria-label="Featured"
                        />
                      ) : null}
                    </div>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      /{project.slug}
                    </p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={project.status} />
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex max-w-xs flex-wrap gap-1">
                      {project.technologies.slice(0, 3).map((tech) => (
                        <Badge
                          key={tech.id}
                          variant="outline"
                          className="font-mono text-xs"
                        >
                          {tech.name}
                        </Badge>
                      ))}
                      {project.technologies.length > 3 ? (
                        <Badge variant="outline" className="font-mono text-xs">
                          +{project.technologies.length - 3}
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {formatDate(project.updated_at)}
                  </TableCell>
                  <TableCell>
                    <ProjectRowActions project={project} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
