export type ProjectStatus = "draft" | "published";

/** How far along the project itself is (independent of publishing). */
export type ProjectStage = "planned" | "in_progress" | "completed";

export type ExperienceKind = "work" | "education" | "project" | "other";

export interface SkillCategory {
  id: string;
  name: string;
  name_th: string;
  sort_order: number;
  created_at: string;
}

export interface Technology {
  id: string;
  name: string;
  icon: string | null;
  category_id: string | null;
  created_at: string;
}

export interface TechnologyWithCount extends Technology {
  project_count: number;
  /** Projects using this technology (admin only). */
  projects: { id: string; title: string }[];
}

/** Technologies of one category. `category` is null for uncategorized ones. */
export interface SkillGroup {
  category: SkillCategory | null;
  technologies: Technology[];
}

export interface Project {
  id: string;
  title: string;
  title_th: string;
  slug: string;
  description: string;
  description_th: string;
  /** Sanitized HTML from the rich text editor. */
  content: string;
  content_th: string;
  thumbnail_url: string | null;
  gallery: string[];
  github_url: string | null;
  demo_url: string | null;
  status: ProjectStatus;
  stage: ProjectStage;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithTechnologies extends Project {
  technologies: Technology[];
}

/** Lightweight project used by cards and lists (no content or gallery). */
export type ProjectSummary = Omit<Project, "content" | "content_th"> & {
  technologies: Technology[];
};

/** A published project prepared for public rendering. */
export interface PublicProject extends ProjectWithTechnologies {
  /** Sanitized and syntax-highlighted HTML, ready to inject. */
  content_html: string;
  content_html_th: string;
}

export interface Experience {
  id: string;
  kind: ExperienceKind;
  role: string;
  role_th: string;
  organization: string;
  organization_th: string;
  description: string;
  description_th: string;
  start_year: number;
  start_month: number | null;
  /** null = still ongoing. */
  end_year: number | null;
  end_month: number | null;
  created_at: string;
  updated_at: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface Profile {
  id: string;
  full_name: string;
  full_name_th: string;
  job_title: string;
  job_title_th: string;
  role: "admin";
  bio: string;
  bio_th: string;
  avatar_url: string | null;
  email: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  resume_url: string | null;
  resume_url_th: string | null;
  social_links: SocialLink[];
  created_at: string;
  updated_at: string;
}

export interface Certification {
  id: string;
  name: string;
  name_th: string;
  issuer: string;
  issuer_th: string;
  issued_year: number;
  issued_month: number | null;
  credential_url: string | null;
  created_at: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  quote_th: string;
  author: string;
  author_th: string;
  role: string;
  role_th: string;
  sort_order: number;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  locale: "en" | "th";
  is_read: boolean;
  created_at: string;
}
export interface DashboardStats {
  total: number;
  published: number;
  draft: number;
  unreadMessages: number;
  recent: ProjectSummary[];
}

/** Uniform result of every Server Action. */
export type ActionResult<T = void> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
