import type { Metadata } from "next";
import { CategoriesOverview } from "@/components/admin/technology-manager";
import {
  listSkillCategories,
  listTechnologies,
} from "@/services/admin/technologies";

export const metadata: Metadata = { title: "Skills" };
export const instant = false;

export default async function AdminTechnologiesPage() {
  const [technologies, categories] = await Promise.all([
    listTechnologies(),
    listSkillCategories(),
  ]);

  return <CategoriesOverview technologies={technologies} categories={categories} />;
}
