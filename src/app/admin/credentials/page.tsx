import type { Metadata } from "next";
import { CredentialsManager } from "@/components/admin/credentials-manager";
import { PageHeader } from "@/components/admin/page-header";
import {
  listCertifications,
  listTestimonials,
} from "@/services/admin/credentials";

export const metadata: Metadata = { title: "Certifications & testimonials" };
export const instant = false;

export default async function AdminCredentialsPage() {
  const [certifications, testimonials] = await Promise.all([
    listCertifications(),
    listTestimonials(),
  ]);

  return (
    <>
      <PageHeader
        title="Certifications & testimonials"
        description="Credentials and kind words from people you worked with."
      />
      <CredentialsManager
        certifications={certifications}
        testimonials={testimonials}
      />
    </>
  );
}
