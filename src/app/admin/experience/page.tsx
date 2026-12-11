import type { Metadata } from "next";
import { ExperienceManager } from "@/components/admin/experience-manager";
import { PageHeader } from "@/components/admin/page-header";
import { listExperiences } from "@/services/admin/experience";

export const metadata: Metadata = { title: "Experience" };
export const instant = false;

export default async function AdminExperiencePage() {
  const experiences = await listExperiences();

  return (
    <>
      <PageHeader
        title="Experience"
        description="Work, education and milestones shown as a timeline on your site. Add new entries any time."
      />
      <ExperienceManager experiences={experiences} />
    </>
  );
}
