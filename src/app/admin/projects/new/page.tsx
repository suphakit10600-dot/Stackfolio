import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectForm } from "@/components/admin/project-form";
import {
  listSkillCategories,
  listTechnologies,
} from "@/services/admin/technologies";

export const metadata: Metadata = { title: "New project" };
export const instant = false;

export default async function NewProjectPage() {
  const [technologies, categories] = await Promise.all([
    listTechnologies(),
    listSkillCategories(),
  ]);

  return (
    <>
      <PageHeader
        title="New project"
        description="Save it as a draft first, or publish it right away."
      />
      <ProjectForm technologies={technologies} categories={categories} />
    </>
  );
}
