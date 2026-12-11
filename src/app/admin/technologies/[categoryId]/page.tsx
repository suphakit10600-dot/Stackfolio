import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CategoryDetail } from "@/components/admin/technology-manager";
import { skillCategoryIdSchema } from "@/lib/validations/technology";
import {
  listSkillCategories,
  listTechnologies,
} from "@/services/admin/technologies";

export const metadata: Metadata = { title: "Skills" };
export const instant = false;

/** `other` is the bucket of skills that have no category. */
const UNCATEGORIZED_SEGMENT = "other";

export default async function AdminSkillCategoryPage(
  props: PageProps<"/admin/technologies/[categoryId]">,
) {
  const { categoryId } = await props.params;
  const isOther = categoryId === UNCATEGORIZED_SEGMENT;
  if (!isOther && !skillCategoryIdSchema.safeParse(categoryId).success) notFound();

  const [technologies, categories] = await Promise.all([
    listTechnologies(),
    listSkillCategories(),
  ]);

  if (isOther) {
    const knownIds = new Set(categories.map((category) => category.id));
    const uncategorized = technologies.filter(
      (tech) => !tech.category_id || !knownIds.has(tech.category_id),
    );
    // Nothing left in "Other" (e.g. the last skill was just moved): go back.
    if (uncategorized.length === 0) redirect("/admin/technologies");
    return (
      <CategoryDetail category={null} categories={categories} technologies={uncategorized} />
    );
  }

  const category = categories.find((item) => item.id === categoryId);
  // Deleted category: return to the overview instead of showing a 404.
  if (!category) redirect("/admin/technologies");

  return (
    <CategoryDetail
      category={category}
      categories={categories}
      technologies={technologies.filter((tech) => tech.category_id === category.id)}
    />
  );
}
