import type {
  Certification,
  Experience,
  Profile,
  Project,
  ProjectSummary,
  SkillCategory,
  Testimonial,
} from "@/types";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";

/** The Thai text when viewing in Thai and it is filled in, else the English. */
export function pick(locale: Locale, en: string, th: string): string {
  return locale === "th" && th.trim() ? th : en;
}

export function localizeProfile(profile: Profile | null, locale: Locale) {
  return {
    name: profile ? pick(locale, profile.full_name, profile.full_name_th) : "",
    jobTitle: profile
      ? pick(locale, profile.job_title, profile.job_title_th)
      : "",
    bio: profile ? pick(locale, profile.bio, profile.bio_th) : "",
  };
}

export function localizeProject(
  project: Pick<Project | ProjectSummary, "title" | "title_th" | "description" | "description_th">,
  locale: Locale,
) {
  return {
    title: pick(locale, project.title, project.title_th),
    description: pick(locale, project.description, project.description_th),
  };
}

export function localizeCategory(category: SkillCategory, locale: Locale) {
  return pick(locale, category.name, category.name_th);
}

export function localizeExperience(experience: Experience, locale: Locale) {
  return {
    role: pick(locale, experience.role, experience.role_th),
    organization: pick(locale, experience.organization, experience.organization_th),
    description: pick(locale, experience.description, experience.description_th),
  };
}

/** Resume link for the language, falling back to the other language's file. */
export function resumeUrl(profile: Profile | null, locale: Locale): string | null {
  if (!profile) return null;
  const preferred = locale === "th" ? profile.resume_url_th : profile.resume_url;
  const fallback = locale === "th" ? profile.resume_url : profile.resume_url_th;
  return preferred || fallback || null;
}

export function localizeCertification(item: Certification, locale: Locale) {
  return {
    name: pick(locale, item.name, item.name_th),
    issuer: pick(locale, item.issuer, item.issuer_th),
  };
}

export function localizeTestimonial(item: Testimonial, locale: Locale) {
  return {
    quote: pick(locale, item.quote, item.quote_th),
    author: pick(locale, item.author, item.author_th),
    role: pick(locale, item.role, item.role_th),
  };
}

function formatPoint(
  year: number,
  month: number | null,
  dict: Dictionary,
): string {
  return month ? `${dict.months[month - 1]} ${year}` : String(year);
}

/** "Jan 2022 – Present", "2019 – 2021" or just "2023". */
export function formatPeriod(experience: Experience, dict: Dictionary): string {
  const start = formatPoint(experience.start_year, experience.start_month, dict);

  if (experience.end_year === null) return `${start} – ${dict.experience.present}`;

  const end = formatPoint(experience.end_year, experience.end_month, dict);
  return end === start ? start : `${start} – ${end}`;
}
