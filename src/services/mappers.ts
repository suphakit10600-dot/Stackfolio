import type {
  Profile,
  Project,
  ProjectSummary,
  ProjectWithTechnologies,
  SocialLink,
  Technology,
} from "@/types";

/** Row shape returned by `PROJECT_SELECT` / `PROJECT_SUMMARY_SELECT`. */
type JoinedTechnologies = {
  project_technologies: { technology: Technology | null }[] | null;
};

export type ProjectRow = Project & JoinedTechnologies;
export type ProjectSummaryRow = Omit<Project, "content" | "content_th"> &
  JoinedTechnologies;

const TECHNOLOGY_JOIN = "project_technologies(technology:technologies(*))";

export const PROJECT_SELECT = `*, ${TECHNOLOGY_JOIN}`;

export const PROJECT_SUMMARY_SELECT =
  "id, title, title_th, slug, description, description_th, thumbnail_url, gallery, github_url, demo_url, status, stage, featured, created_at, updated_at, " +
  TECHNOLOGY_JOIN;

function extractTechnologies(row: JoinedTechnologies): Technology[] {
  return (row.project_technologies ?? [])
    .map((link) => link.technology)
    .filter((tech): tech is Technology => tech !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function toProjectWithTechnologies(row: ProjectRow): ProjectWithTechnologies {
  const { project_technologies: _links, ...project } = row;
  void _links;
  return { ...project, technologies: extractTechnologies(row) };
}

export function toProjectSummary(row: ProjectSummaryRow): ProjectSummary {
  const { project_technologies: _links, ...project } = row;
  void _links;
  return { ...project, technologies: extractTechnologies(row) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The jsonb column is only constrained to be an array, so re-check shape here. */
export function parseSocialLinks(value: unknown): SocialLink[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): SocialLink[] => {
    if (!isRecord(item)) return [];
    const { label, url } = item;
    return typeof label === "string" && typeof url === "string"
      ? [{ label, url }]
      : [];
  });
}

export function toProfile(row: Record<string, unknown>): Profile {
  const { journey: _journey, ...rest } = row;
  void _journey;
  return {
    ...(rest as unknown as Profile),
    social_links: parseSocialLinks(row.social_links),
  };
}
