import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectForm } from "@/components/admin/project-form";
import { projectIdSchema } from "@/lib/validations/project";
import { getProjectById } from "@/services/admin/projects";
import {
  listSkillCategories,
  listTechnologies,
} from "@/services/admin/technologies";

export const metadata: Metadata = { title: "Edit project" };
export const instant = false;

export default async function EditProjectPage(
  props: PageProps<"/admin/projects/[id]/edit">,
) {
  const { id } = await props.params;
  if (!projectIdSchema.safeParse(id).success) notFound();

  const [project, technologies, categories] = await Promise.all([
    getProjectById(id),
    listTechnologies(),
    listSkillCategories(),
  ]);
  if (!project) notFound();

  return (
    <>
      <PageHeader title="Edit project" description={project.title} />
      <ProjectForm
        // Remount when the project changes so form state never leaks between projects.
        key={project.id}
        project={project}
        technologies={technologies}
        categories={categories}
      />
    </>
  );
}
