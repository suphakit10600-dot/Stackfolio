import "server-only";
import { requireAdmin } from "@/lib/auth/dal";
import { sanitizeRichText } from "@/lib/content/rich-text";
import { createClient } from "@/lib/supabase/server";
import { emptyToNull } from "@/lib/validations/common";
import type { ProjectFormValues } from "@/lib/validations/project";
import type {
  DashboardStats,
  Project,
  ProjectStatus,
  ProjectSummary,
  ProjectWithTechnologies,
} from "@/types";
import { PG_UNIQUE_VIOLATION, ServiceError } from "../errors";
import { countUnreadMessages } from "./messages";
import {
  PROJECT_SELECT,
  PROJECT_SUMMARY_SELECT,
  toProjectSummary,
  toProjectWithTechnologies,
  type ProjectRow,
  type ProjectSummaryRow,
} from "../mappers";

/**
 * Admin-side project access. Every function re-checks the admin session and
 * runs with that user's JWT, so RLS is enforced by the database as well.
 */

export interface ProjectListFilters {
  q?: string;
  status?: "all" | ProjectStatus;
}

/** Escapes LIKE wildcards so user input is matched literally. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function toRow(values: ProjectFormValues) {
  return {
    title: values.title,
    title_th: values.title_th,
    slug: values.slug,
    description: values.description,
    description_th: values.description_th,
    content: sanitizeRichText(values.content),
    content_th: sanitizeRichText(values.content_th),
    thumbnail_url: emptyToNull(values.thumbnail_url),
    gallery: values.gallery,
    github_url: emptyToNull(values.github_url),
    demo_url: emptyToNull(values.demo_url),
    featured: values.featured,
    status: values.status,
    stage: values.stage,
  };
}

export async function listProjects(
  filters: ProjectListFilters = {},
): Promise<ProjectSummary[]> {
  await requireAdmin();
  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select(PROJECT_SUMMARY_SELECT)
    .order("updated_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.q) {
    query = query.ilike("title", `%${escapeLike(filters.q)}%`);
  }

  const { data, error } = await query.overrideTypes<ProjectSummaryRow[], {
    merge: false;
  }>();
  if (error) throw new Error(`Failed to load projects: ${error.message}`);

  return data.map(toProjectSummary);
}

export async function getProjectById(
  id: string,
): Promise<ProjectWithTechnologies | null> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("id", id)
    .limit(1)
    .overrideTypes<ProjectRow[], { merge: false }>();

  if (error) throw new Error(`Failed to load project: ${error.message}`);
  const row = data[0];
  return row ? toProjectWithTechnologies(row) : null;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await requireAdmin();
  const supabase = await createClient();

  const count = (status?: ProjectStatus) => {
    const query = supabase
      .from("projects")
      .select("id", { count: "exact", head: true });
    return status ? query.eq("status", status) : query;
  };

  const [total, published, draft, recent] = await Promise.all([
    count(),
    count("published"),
    count("draft"),
    supabase
      .from("projects")
      .select(PROJECT_SUMMARY_SELECT)
      .order("updated_at", { ascending: false })
      .limit(5)
      .overrideTypes<ProjectSummaryRow[], { merge: false }>(),
  ]);

  const failure = [total, published, draft, recent].find((r) => r.error);
  if (failure?.error) {
    throw new Error(`Failed to load dashboard: ${failure.error.message}`);
  }

  return {
    total: total.count ?? 0,
    published: published.count ?? 0,
    draft: draft.count ?? 0,
    unreadMessages: await countUnreadMessages(),
    recent: (recent.data ?? []).map(toProjectSummary),
  };
}

async function syncTechnologies(
  projectId: string,
  technologyIds: string[],
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_project_technologies", {
    p_project_id: projectId,
    p_technology_ids: technologyIds,
  });
  if (error) {
    throw new ServiceError("The project's technologies could not be saved.");
  }
}

export async function createProject(values: ProjectFormValues): Promise<Project> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .insert(toRow(values))
    .select("*")
    .single();

  if (error) {
    if (error.code === PG_UNIQUE_VIOLATION) {
      throw new ServiceError("This slug is already used by another project.", "slug");
    }
    throw new Error(`Failed to create project: ${error.message}`);
  }

  const project = data as Project;

  try {
    await syncTechnologies(project.id, values.technology_ids);
  } catch (err) {
    // Do not leave a half-created project behind.
    await supabase.from("projects").delete().eq("id", project.id);
    throw err;
  }

  return project;
}

export async function updateProject(
  id: string,
  values: ProjectFormValues,
): Promise<Project> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .update(toRow(values))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === PG_UNIQUE_VIOLATION) {
      throw new ServiceError("This slug is already used by another project.", "slug");
    }
    throw new Error(`Failed to update project: ${error.message}`);
  }
  if (!data) throw new ServiceError("Project not found.");

  await syncTechnologies(id, values.technology_ids);
  return data as Project;
}

export async function deleteProject(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("projects")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete project: ${error.message}`);
  if (!count) throw new ServiceError("Project not found.");
}

export async function setProjectStatus(
  id: string,
  status: ProjectStatus,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("projects")
    .update({ status }, { count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to update status: ${error.message}`);
  if (!count) throw new ServiceError("Project not found.");
}

export async function setProjectFeatured(
  id: string,
  featured: boolean,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("projects")
    .update({ featured }, { count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to update project: ${error.message}`);
  if (!count) throw new ServiceError("Project not found.");
}
