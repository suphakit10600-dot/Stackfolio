import { User } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ExperienceSection } from "@/components/public/experience-timeline";
import { FadeIn } from "@/components/public/fade-in";
import { SectionHeading } from "@/components/public/section-heading";
import { SkillGroupsList } from "@/components/public/skills";
import { SocialLinks } from "@/components/public/social-links";
import { hasLocale, localePath } from "@/i18n/config";
import { format, getDictionary } from "@/i18n/get-dictionary";
import { localizeProfile, resumeUrl } from "@/i18n/localize";
import { OPEN_GRAPH_LOCALE, localizedAlternates } from "@/lib/seo";
import {
  getCertifications,
  getExperiences,
  getProfile,
  getSkillGroups,
} from "@/services/portfolio";
import { CertificationsSection } from "@/components/public/credentials";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) return {};

  const dict = getDictionary(locale);
  const profile = await getProfile();
  const { name, bio } = localizeProfile(profile, locale);
  const description = bio ? bio.slice(0, 160) : dict.about.metaDescription;

  return {
    title: dict.nav.about,
    description,
    alternates: localizedAlternates(locale, "/about"),
    openGraph: {
      title: name ? `${dict.nav.about} · ${name}` : dict.nav.about,
      description,
      url: localePath(locale, "/about"),
      locale: OPEN_GRAPH_LOCALE[locale],
      // No `images` key: the generated card in ./opengraph-image.tsx is used.
    },
  };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const [profile, groups, experiences, certifications] = await Promise.all([
    getProfile(),
    getSkillGroups(),
    getExperiences(),
    getCertifications(),
  ]);
  const resumeHref = resumeUrl(profile, locale);

  const { name: localizedName, jobTitle, bio } = localizeProfile(profile, locale);
  const name = localizedName || "Your Name";
  const paragraphs = bio
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <>
      <div className="container-page pt-14 sm:pt-20">
        <section
          aria-labelledby="about-heading"
          className="grid items-start gap-8 md:grid-cols-[16rem_1fr] md:gap-12 lg:grid-cols-[18rem_1fr] lg:gap-14"
        >
          <FadeIn>
            <div className="relative mx-auto aspect-square w-48 overflow-hidden rounded-2xl border border-border bg-card sm:w-56 md:w-full">
              {profile?.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt={format(dict.hero.portraitOf, { name })}
                  fill
                  priority
                  sizes="(min-width: 768px) 18rem, 14rem"
                  className="object-cover"
                />
              ) : (
                <div
                  className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10"
                  aria-hidden="true"
                >
                  <User className="size-16 text-muted-foreground/60" />
                </div>
              )}
            </div>
          </FadeIn>

          <FadeIn delay={0.1} className="min-w-0">
            <p className="font-mono text-sm text-primary">{dict.about.eyebrow}</p>
            <h1
              id="about-heading"
              className="mt-2 text-balance text-3xl font-bold tracking-tight min-[400px]:text-4xl sm:text-5xl"
            >
              {name}
            </h1>
            {jobTitle ? (
              <p className="mt-2 font-mono text-base text-secondary sm:text-lg">
                {jobTitle}
              </p>
            ) : null}

            <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph) => (
                  <p key={paragraph} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))
              ) : (
                <p>{dict.about.bioEmpty}</p>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {resumeHref ? (
                <Button asChild>
                  <a href={resumeHref} target="_blank" rel="noopener noreferrer">
                    <Download aria-hidden="true" />
                    {dict.hero.downloadCv}
                  </a>
                </Button>
              ) : null}
              <SocialLinks profile={profile} />
            </div>
          </FadeIn>
        </section>

        {groups.length > 0 ? (
          <section aria-labelledby="skills-heading" className="mt-16 sm:mt-20">
            <FadeIn>
              <SectionHeading
                id="skills-heading"
                eyebrow={dict.skills.eyebrow}
                title={dict.skills.title}
                description={dict.skills.description}
              />
            </FadeIn>
            <FadeIn className="mt-8" delay={0.1}>
              <SkillGroupsList groups={groups} locale={locale} labels={dict.skills} />
            </FadeIn>
          </section>
        ) : null}
      </div>

      <ExperienceSection experiences={experiences} locale={locale} dict={dict} />
      <CertificationsSection
        certifications={certifications}
        locale={locale}
        labels={dict.certifications}
        months={dict.months}
      />
    </>
  );
}
