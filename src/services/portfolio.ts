import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { renderRichText } from "@/lib/content/rich-text";
import { createPublicClient } from "@/lib/supabase/public";
import type {
  Certification,
  Experience,
  Profile,
  ProjectSummary,
  PublicProject,
  SkillCategory,
  SkillGroup,
  Technology,
  Testimonial,
} from "@/types";
import {
  PROJECT_SELECT,
  PROJECT_SUMMARY_SELECT,
  toProfile,
  toProjectSummary,
  toProjectWithTechnologies,
  type ProjectRow,
  type ProjectSummaryRow,
} from "./mappers";

/**
 * Public read model. Every function runs as the `anon` role (cookie-free
 * client), so Row Level Security guarantees that drafts never leave the
 * database. Results are cached and invalidated by tag from admin actions.
 *
 * Records carry both English and Thai text; the page picks the language, so
 * one cache entry serves every locale.
 */

export async function getProfile(): Promise<Profile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.profile);

  const { data, error } = await createPublicClient()
    .from("profiles")
    .select("*")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to load profile: ${error.message}`);
  return data ? toProfile(data) : null;
}

export async function getTechnologies(): Promise<Technology[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.technologies);

  const { data, error } = await createPublicClient()
    .from("technologies")
    .select("*")
    .order("name", { ascending: true })
    .overrideTypes<Technology[], { merge: false }>();

  if (error) throw new Error(`Failed to load technologies: ${error.message}`);
  return data;
}

/** Technologies grouped by category, in category order. Empty groups are dropped. */
export async function getSkillGroups(): Promise<SkillGroup[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.technologies);

  const supabase = createPublicClient();
  const [categories, technologies] = await Promise.all([
    supabase
      .from("skill_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .overrideTypes<SkillCategory[], { merge: false }>(),
    supabase
      .from("technologies")
      .select("*")
      .order("name", { ascending: true })
      .overrideTypes<Technology[], { merge: false }>(),
  ]);

  if (categories.error) {
    throw new Error(`Failed to load skill categories: ${categories.error.message}`);
  }
  if (technologies.error) {
    throw new Error(`Failed to load technologies: ${technologies.error.message}`);
  }

  const groups: SkillGroup[] = categories.data.map((category) => ({
    category,
    technologies: technologies.data.filter((t) => t.category_id === category.id),
  }));

  const uncategorized = technologies.data.filter((t) => t.category_id === null);
  if (uncategorized.length > 0) {
    groups.push({ category: null, technologies: uncategorized });
  }

  return groups.filter((group) => group.technologies.length > 0);
}

/** Newest first; ongoing entries (no end year) come before finished ones. */
export async function getExperiences(): Promise<Experience[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.experience);

  const { data, error } = await createPublicClient()
    .from("experiences")
    .select("*")
    .overrideTypes<Experience[], { merge: false }>();

  if (error) throw new Error(`Failed to load experience: ${error.message}`);

  const sortKey = (e: Experience) => ({
    end: e.end_year ?? 9999,
    endMonth: e.end_year === null ? 13 : (e.end_month ?? 12),
    start: e.start_year,
    startMonth: e.start_month ?? 1,
  });

  return [...data].sort((a, b) => {
    const x = sortKey(a);
    const y = sortKey(b);
    return (
      y.end - x.end ||
      y.endMonth - x.endMonth ||
      y.start - x.start ||
      y.startMonth - x.startMonth
    );
  });
}

/** Newest first. */
export async function getCertifications(): Promise<Certification[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.credentials);

  const { data, error } = await createPublicClient()
    .from("certifications")
    .select("*")
    .order("issued_year", { ascending: false })
    .order("issued_month", { ascending: false, nullsFirst: false })
    .overrideTypes<Certification[], { merge: false }>();

  if (error) throw new Error(`Failed to load certifications: ${error.message}`);
  return data;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.credentials);

  const { data, error } = await createPublicClient()
    .from("testimonials")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .overrideTypes<Testimonial[], { merge: false }>();

  if (error) throw new Error(`Failed to load testimonials: ${error.message}`);
  return data;
}

export async function getPublishedProjects(): Promise<ProjectSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.projects, CACHE_TAGS.technologies);

  const { data, error } = await createPublicClient()
    .from("projects")
    .select(PROJECT_SUMMARY_SELECT)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false })
    .overrideTypes<ProjectSummaryRow[], { merge: false }>();

  if (error) throw new Error(`Failed to load projects: ${error.message}`);
  return data.map(toProjectSummary);
}

export async function getFeaturedProjects(limit = 3): Promise<ProjectSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.projects, CACHE_TAGS.technologies);

  const { data, error } = await createPublicClient()
    .from("projects")
    .select(PROJECT_SUMMARY_SELECT)
    .eq("status", "published")
    .eq("featured", true)
    .order("created_at", { ascending: false })
    .limit(limit)
    .overrideTypes<ProjectSummaryRow[], { merge: false }>();

  if (error) throw new Error(`Failed to load featured projects: ${error.message}`);
  return data.map(toProjectSummary);
}

export async function getPublishedProjectBySlug(
  slug: string,
): Promise<PublicProject | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.projects, CACHE_TAGS.technologies);

  const { data, error } = await createPublicClient()
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .limit(1)
    .overrideTypes<ProjectRow[], { merge: false }>();

  if (error) throw new Error(`Failed to load project: ${error.message}`);
  const row = data[0];
  if (!row) return null;

  const project = toProjectWithTechnologies(row);
  return {
    ...project,
    content_html: renderRichText(project.content),
    content_html_th: renderRichText(project.content_th),
  };
}

/** Slugs of published projects, used by static params and the sitemap. */
export async function getPublishedSlugs(): Promise<
  { slug: string; updated_at: string }[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.projects);

  const { data, error } = await createPublicClient()
    .from("projects")
    .select("slug, updated_at")
    .eq("status", "published")
    .overrideTypes<{ slug: string; updated_at: string }[], { merge: false }>();

  if (error) throw new Error(`Failed to load project slugs: ${error.message}`);
  return data;
}
