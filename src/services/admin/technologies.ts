import "server-only";
import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { emptyToNull } from "@/lib/validations/common";
import type {
  SkillCategoryFormValues,
  TechnologyFormValues,
} from "@/lib/validations/technology";
import type { SkillCategory, Technology, TechnologyWithCount } from "@/types";
import { PG_UNIQUE_VIOLATION, ServiceError } from "../errors";

type TechnologyRow = Technology & {
  project_technologies:
    | { projects: { id: string; title: string } | null }[]
    | null;
};

export async function listTechnologies(): Promise<TechnologyWithCount[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("technologies")
    .select("*, project_technologies(projects(id, title))")
    .order("name", { ascending: true })
    .overrideTypes<TechnologyRow[], { merge: false }>();

  if (error) throw new Error(`Failed to load technologies: ${error.message}`);

  return data.map(({ project_technologies, ...tech }) => {
    const projects = (project_technologies ?? [])
      .map((link) => link.projects)
      .filter((project): project is { id: string; title: string } => project !== null)
      .sort((a, b) => a.title.localeCompare(b.title));
    return { ...tech, project_count: projects.length, projects };
  });
}

function toRow(values: TechnologyFormValues) {
  return {
    name: values.name,
    icon: emptyToNull(values.icon),
    category_id: emptyToNull(values.category_id),
  };
}

export async function createTechnology(
  values: TechnologyFormValues,
): Promise<Technology> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("technologies")
    .insert(toRow(values))
    .select("*")
    .single();

  if (error) {
    if (error.code === PG_UNIQUE_VIOLATION) {
      throw new ServiceError("A technology with this name already exists.", "name");
    }
    throw new Error(`Failed to create technology: ${error.message}`);
  }
  return data as Technology;
}

export async function updateTechnology(
  id: string,
  values: TechnologyFormValues,
): Promise<Technology> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("technologies")
    .update(toRow(values))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === PG_UNIQUE_VIOLATION) {
      throw new ServiceError("A technology with this name already exists.", "name");
    }
    throw new Error(`Failed to update technology: ${error.message}`);
  }
  if (!data) throw new ServiceError("Technology not found.");
  return data as Technology;
}

export async function deleteTechnology(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("technologies")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete technology: ${error.message}`);
  if (!count) throw new ServiceError("Technology not found.");
}

// ---------------------------------------------------------------------
// Skill categories
// ---------------------------------------------------------------------

export async function listSkillCategories(): Promise<SkillCategory[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("skill_categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .overrideTypes<SkillCategory[], { merge: false }>();

  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return data;
}

function toCategoryRow(values: SkillCategoryFormValues) {
  return {
    name: values.name,
    name_th: values.name_th,
    sort_order: Number(values.sort_order),
  };
}

export async function createSkillCategory(
  values: SkillCategoryFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("skill_categories")
    .insert(toCategoryRow(values));

  if (error) {
    if (error.code === PG_UNIQUE_VIOLATION) {
      throw new ServiceError("A category with this name already exists.", "name");
    }
    throw new Error(`Failed to create category: ${error.message}`);
  }
}

export async function updateSkillCategory(
  id: string,
  values: SkillCategoryFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("skill_categories")
    .update(toCategoryRow(values), { count: "exact" })
    .eq("id", id);

  if (error) {
    if (error.code === PG_UNIQUE_VIOLATION) {
      throw new ServiceError("A category with this name already exists.", "name");
    }
    throw new Error(`Failed to update category: ${error.message}`);
  }
  if (!count) throw new ServiceError("Category not found.");
}

/**
 * Swaps a category with its neighbour and renumbers every category as
 * 10, 20, 30... so equal or irregular numbers are cleaned up on the way.
 */
export async function moveSkillCategory(
  id: string,
  direction: "earlier" | "later",
): Promise<void> {
  const categories = await listSkillCategories();
  const index = categories.findIndex((category) => category.id === id);
  if (index === -1) throw new ServiceError("Category not found.");

  const target = direction === "earlier" ? index - 1 : index + 1;
  if (target < 0 || target >= categories.length) return;

  const reordered = [...categories];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  const supabase = await createClient();
  const changes = reordered
    .map((category, position) => ({ category, sortOrder: (position + 1) * 10 }))
    .filter(({ category, sortOrder }) => category.sort_order !== sortOrder);

  const results = await Promise.all(
    changes.map(({ category, sortOrder }) =>
      supabase
        .from("skill_categories")
        .update({ sort_order: sortOrder })
        .eq("id", category.id),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    throw new Error(`Failed to reorder categories: ${failed.error.message}`);
  }
}

/** Technologies in the deleted category become uncategorized (ON DELETE SET NULL). */
export async function deleteSkillCategory(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("skill_categories")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete category: ${error.message}`);
  if (!count) throw new ServiceError("Category not found.");
}
