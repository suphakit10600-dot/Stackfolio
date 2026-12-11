import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { getAdminProfile } from "@/services/admin/profile";

export const metadata: Metadata = { title: "Settings" };
export const instant = false;

export default async function AdminSettingsPage() {
  const profile = await getAdminProfile();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your public profile (English and Thai), contact details and social links. Experience has its own page."
      />
      <SettingsForm profile={profile} />
    </>
  );
}
