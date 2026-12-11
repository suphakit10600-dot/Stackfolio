import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactSection } from "@/components/public/contact-section";
import { ExperienceSection } from "@/components/public/experience-timeline";
import { FeaturedProjects } from "@/components/public/featured-projects";
import { Hero } from "@/components/public/hero";
import { SkillsSection } from "@/components/public/skills";
import { hasLocale, localePath } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { localizeProfile, resumeUrl } from "@/i18n/localize";
import { OPEN_GRAPH_LOCALE, localizedAlternates } from "@/lib/seo";
import {
  getExperiences,
  getFeaturedProjects,
  getProfile,
  getPublishedProjects,
  getSkillGroups,
  getTechnologies,
  getTestimonials,
} from "@/services/portfolio";
import { TestimonialsSection } from "@/components/public/credentials";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) return {};

  const dict = getDictionary(locale);
  const profile = await getProfile();
  const { name, jobTitle, bio } = localizeProfile(profile, locale);
  if (!name) return { alternates: localizedAlternates(locale) };

  const title = jobTitle ? `${name} | ${jobTitle}` : name;
  const description = bio ? bio.slice(0, 160) : dict.siteDescription;

  return {
    title: { absolute: title },
    description,
    alternates: localizedAlternates(locale),
    openGraph: {
      title,
      description,
      url: localePath(locale),
      locale: OPEN_GRAPH_LOCALE[locale],
      // No `images` key: the generated card in ./opengraph-image.tsx is used.
    },
  };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const [
    profile,
    technologies,
    groups,
    featured,
    projects,
    experiences,
    testimonials,
  ] = await Promise.all([
    getProfile(),
    getTechnologies(),
    getSkillGroups(),
    getFeaturedProjects(3),
    getPublishedProjects(),
    getExperiences(),
    getTestimonials(),
  ]);

  const categories = groups.flatMap((group) => (group.category ? [group.category] : []));

  return (
    <>
      <Hero
        profile={profile}
        technologies={technologies}
        projectCount={projects.length}
        locale={locale}
        labels={dict.hero}
        resumeHref={resumeUrl(profile, locale)}
      />
      <SkillsSection groups={groups} locale={locale} labels={dict.skills} />
      <FeaturedProjects
        projects={featured}
        categories={categories}
        locale={locale}
        dict={dict}
      />
      <ExperienceSection
        experiences={experiences}
        locale={locale}
        dict={dict}
        limit={3}
      />
      <TestimonialsSection
        testimonials={testimonials}
        locale={locale}
        labels={dict.testimonials}
      />
      <ContactSection profile={profile} labels={dict.contact} locale={locale} />
    </>
  );
}
