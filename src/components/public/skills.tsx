import { FadeIn } from "@/components/public/fade-in";
import { SectionHeading } from "@/components/public/section-heading";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { localizeCategory } from "@/i18n/localize";
import { TechIcon } from "@/lib/tech-icons";
import type { SkillGroup } from "@/types";

interface SkillGroupsListProps {
  groups: SkillGroup[];
  locale: Locale;
  labels: Dictionary["skills"];
}

/** Technologies grouped by category (Backend, Frontend, Database, ...). */
export function SkillGroupsList({ groups, locale, labels }: SkillGroupsListProps) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {groups.map((group) => {
        const heading = group.category
          ? localizeCategory(group.category, locale)
          : labels.uncategorized;

        return (
          <section
            key={group.category?.id ?? "uncategorized"}
            aria-label={heading}
            className="rounded-xl border border-border bg-card p-5"
          >
            <h3 className="mb-4 font-mono text-sm text-primary">{heading}</h3>
            <ul className="flex flex-wrap gap-2">
              {group.technologies.map((tech) => (
                <li
                  key={tech.id}
                  className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 transition-colors hover:border-primary/50"
                >
                  <TechIcon name={tech.icon} className="size-4 shrink-0 text-primary" />
                  <span className="font-mono text-sm">{tech.name}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function SkillsSection({ groups, locale, labels }: SkillGroupsListProps) {
  if (groups.length === 0) return null;

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="container-page scroll-mt-20 py-16 sm:py-20"
    >
      <FadeIn>
        <SectionHeading
          id="skills-heading"
          eyebrow={labels.eyebrow}
          title={labels.title}
          description={labels.description}
        />
      </FadeIn>
      <FadeIn className="mt-8" delay={0.1}>
        <SkillGroupsList groups={groups} locale={locale} labels={labels} />
      </FadeIn>
    </section>
  );
}
