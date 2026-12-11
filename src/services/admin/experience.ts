import "server-only";
import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { ExperienceFormValues } from "@/lib/validations/experience";
import type { Experience } from "@/types";
import { ServiceError } from "../errors";

function toRow(values: ExperienceFormValues) {
  const optionalMonth = (value: string) => (value === "" ? null : Number(value));

  return {
    kind: values.kind,
    role: values.role,
    role_th: values.role_th,
    organization: values.organization,
    organization_th: values.organization_th,
    description: values.description,
    description_th: values.description_th,
    start_year: Number(values.start_year),
    start_month: optionalMonth(values.start_month),
    end_year: values.is_current ? null : Number(values.end_year),
    end_month: values.is_current ? null : optionalMonth(values.end_month),
  };
}

/** Newest first; ongoing entries lead. */
export async function listExperiences(): Promise<Experience[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .order("end_year", { ascending: false, nullsFirst: true })
    .order("start_year", { ascending: false })
    .order("start_month", { ascending: false, nullsFirst: false })
    .overrideTypes<Experience[], { merge: false }>();

  if (error) throw new Error(`Failed to load experience: ${error.message}`);
  return data;
}

export async function createExperience(
  values: ExperienceFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.from("experiences").insert(toRow(values));
  if (error) throw new Error(`Failed to create experience: ${error.message}`);
}

export async function updateExperience(
  id: string,
  values: ExperienceFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("experiences")
    .update(toRow(values), { count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to update experience: ${error.message}`);
  if (!count) throw new ServiceError("Experience not found.");
}

export async function deleteExperience(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { error, count } = await supabase
    .from("experiences")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete experience: ${error.message}`);
  if (!count) throw new ServiceError("Experience not found.");
}
