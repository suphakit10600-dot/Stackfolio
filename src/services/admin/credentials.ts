import "server-only";
import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { emptyToNull } from "@/lib/validations/common";
import type {
  CertificationFormValues,
  TestimonialFormValues,
} from "@/lib/validations/credentials";
import type { Certification, Testimonial } from "@/types";
import { ServiceError } from "../errors";

// ---------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------

function toCertificationRow(values: CertificationFormValues) {
  return {
    name: values.name,
    name_th: values.name_th,
    issuer: values.issuer,
    issuer_th: values.issuer_th,
    issued_year: Number(values.issued_year),
    issued_month: values.issued_month === "" ? null : Number(values.issued_month),
    credential_url: emptyToNull(values.credential_url),
  };
}

export async function listCertifications(): Promise<Certification[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("certifications")
    .select("*")
    .order("issued_year", { ascending: false })
    .order("issued_month", { ascending: false, nullsFirst: false })
    .overrideTypes<Certification[], { merge: false }>();

  if (error) throw new Error(`Failed to load certifications: ${error.message}`);
  return data;
}

export async function createCertification(
  values: CertificationFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("certifications")
    .insert(toCertificationRow(values));
  if (error) throw new Error(`Failed to create certification: ${error.message}`);
}

export async function updateCertification(
  id: string,
  values: CertificationFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("certifications")
    .update(toCertificationRow(values), { count: "exact" })
    .eq("id", id);
  if (error) throw new Error(`Failed to update certification: ${error.message}`);
  if (!count) throw new ServiceError("Certification not found.");
}

export async function deleteCertification(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("certifications")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw new Error(`Failed to delete certification: ${error.message}`);
  if (!count) throw new ServiceError("Certification not found.");
}

// ---------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------

function toTestimonialRow(values: TestimonialFormValues) {
  return {
    quote: values.quote,
    quote_th: values.quote_th,
    author: values.author,
    author_th: values.author_th,
    role: values.role,
    role_th: values.role_th,
    sort_order: Number(values.sort_order),
  };
}

export async function listTestimonials(): Promise<Testimonial[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .overrideTypes<Testimonial[], { merge: false }>();

  if (error) throw new Error(`Failed to load testimonials: ${error.message}`);
  return data;
}

export async function createTestimonial(
  values: TestimonialFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("testimonials")
    .insert(toTestimonialRow(values));
  if (error) throw new Error(`Failed to create testimonial: ${error.message}`);
}

export async function updateTestimonial(
  id: string,
  values: TestimonialFormValues,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("testimonials")
    .update(toTestimonialRow(values), { count: "exact" })
    .eq("id", id);
  if (error) throw new Error(`Failed to update testimonial: ${error.message}`);
  if (!count) throw new ServiceError("Testimonial not found.");
}

export async function deleteTestimonial(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("testimonials")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw new Error(`Failed to delete testimonial: ${error.message}`);
  if (!count) throw new ServiceError("Testimonial not found.");
}
