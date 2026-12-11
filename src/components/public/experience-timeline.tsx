import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  FolderGit2,
  GraduationCap,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { FadeIn } from "@/components/public/fade-in";
import { SectionHeading } from "@/components/public/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { formatPeriod, localizeExperience } from "@/i18n/localize";
import { cn } from "@/lib/utils";
import type { Experience, ExperienceKind } from "@/types";

const KIND_ICONS: Record<ExperienceKind, LucideIcon> = {
  work: Briefcase,
  education: GraduationCap,
  project: FolderGit2,
  other: Sparkles,
};

interface TimelineProps {
  experiences: Experience[];
  locale: Locale;
  dict: Dictionary;
}

/** Accent per kind: used for the timeline node and the kind badge. */
const KIND_STYLES: Record<ExperienceKind, string> = {
  work: "border-primary/50 bg-primary/10 text-primary",
  education: "border-secondary/50 bg-secondary/10 text-secondary",
  project: "border-success/50 bg-success/10 text-success",
  other: "border-warning/50 bg-warning/10 text-warning",
};

/** Vertical timeline: one card per entry, joined by a fading line. */
export function ExperienceTimeline({ experiences, locale, dict }: TimelineProps) {
  return (
    <ol className="relative space-y-6 before:absolute before:bottom-6 before:left-5 before:top-6 before:w-px before:-translate-x-1/2 before:bg-gradient-to-b before:from-primary/60 before:via-border before:to-transparent">
      {experiences.map((experience, index) => {
        const { role, organization, description } = localizeExperience(experience, locale);
        const Icon = KIND_ICONS[experience.kind];
        const isCurrent = experience.end_year === null;

        return (
          <li key={experience.id} className="relative pl-14 sm:pl-16">
            <span
              className={cn(
                "absolute left-0 top-4 z-10 flex size-10 items-center justify-center rounded-full border ring-4 ring-background",
                KIND_STYLES[experience.kind],
              )}
              aria-hidden="true"
            >
              <Icon className="size-4.5" />
              {isCurrent ? (
                <span className="absolute -right-0.5 -top-0.5 flex size-3">
                  <span className="absolute inline-flex size-full rounded-full bg-success/60 motion-safe:animate-ping" />
                  <span className="relative inline-flex size-3 rounded-full border-2 border-background bg-success" />
                </span>
              ) : null}
            </span>

            <FadeIn delay={Math.min(index, 4) * 0.06}>
              <article className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground sm:text-sm">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    {formatPeriod(experience, dict)}
                    {isCurrent ? (
                      <span className="sr-only"> ({dict.experience.present})</span>
                    ) : null}
                  </p>
                  <Badge
                    variant="outline"
                    className={cn("rounded-full px-2.5 text-xs", KIND_STYLES[experience.kind])}
                  >
                    {dict.experience.kinds[experience.kind]}
                  </Badge>
                </div>

                <h3 className="mt-3 text-lg font-semibold leading-snug sm:text-xl">
                  {role}
                </h3>
                {organization ? (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80">
                    <Building2
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {organization}
                  </p>
                ) : null}
                {description ? (
                  <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {description}
                  </p>
                ) : null}
              </article>
            </FadeIn>
          </li>
        );
      })}
    </ol>
  );
}

interface ExperienceSectionProps extends TimelineProps {
  /** Show only the latest entries and link to the full list on the About page. */
  limit?: number;
}

export function ExperienceSection({
  experiences,
  locale,
  dict,
  limit,
}: ExperienceSectionProps) {
  const visible = limit ? experiences.slice(0, limit) : experiences;

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="container-page scroll-mt-20 py-16 sm:py-20"
    >
      <FadeIn className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          id="experience-heading"
          eyebrow={dict.experience.eyebrow}
          title={dict.experience.title}
          description={dict.experience.description}
        />
        {limit && experiences.length > limit ? (
          <Button asChild variant="ghost">
            <Link href={`${localePath(locale, "/about")}#experience`}>
              {dict.experience.viewAll}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </FadeIn>

      {visible.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          {dict.experience.empty}
        </p>
      ) : (
        <div className="mt-10">
          <ExperienceTimeline experiences={visible} locale={locale} dict={dict} />
        </div>
      )}
    </section>
  );
}
