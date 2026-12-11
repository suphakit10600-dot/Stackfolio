import type { SkillCategory, Technology } from "@/types";

export interface TechGroup {
  category: SkillCategory | null;
  technologies: Technology[];
}

/**
 * Splits technologies by skill category, in category order. Technologies with
 * no (or an unknown) category go last. Empty groups are dropped.
 */
export function groupTechnologies(
  technologies: Technology[],
  categories: SkillCategory[],
): TechGroup[] {
  const ordered = [...categories].sort(
    (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name),
  );

  const groups: TechGroup[] = ordered.map((category) => ({
    category,
    technologies: technologies.filter((tech) => tech.category_id === category.id),
  }));

  const known = new Set(ordered.map((category) => category.id));
  const other = technologies.filter(
    (tech) => tech.category_id === null || !known.has(tech.category_id),
  );
  if (other.length > 0) groups.push({ category: null, technologies: other });

  return groups.filter((group) => group.technologies.length > 0);
}
