import { ArrowRight, Download, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FadeIn } from "@/components/public/fade-in";
import { SocialLinks } from "@/components/public/social-links";
import { Terminal, type TerminalLine } from "@/components/public/terminal";
import { Button } from "@/components/ui/button";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/get-dictionary";
import { localizeProfile } from "@/i18n/localize";
import type { Profile, Technology } from "@/types";

interface HeroProps {
  profile: Profile | null;
  technologies: Technology[];
  projectCount: number;
  locale: Locale;
  labels: Dictionary["hero"];
  /** Link to the CV in the visitor's language, if one was added. */
  resumeHref?: string | null;
}

export function Hero({
  profile,
  technologies,
  projectCount,
  locale,
  labels,
  resumeHref,
}: HeroProps) {
  const localized = localizeProfile(profile, locale);
  const name = localized.name || "Your Name";
  const title = localized.jobTitle || labels.fallbackTitle;
  const bio = localized.bio || labels.fallbackBio;

  const lines: TerminalLine[] = [
    { command: "whoami", output: `${name} · ${title}` },
    {
      command: "cat stack.txt",
      output:
        technologies
          .slice(0, 6)
          .map((tech) => tech.name)
          .join(" · ") || labels.stackFallback,
    },
    { command: "ls projects | wc -l", output: String(projectCount) },
  ];

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-border/60"
    >
      <div
        className="bg-grid pointer-events-none absolute inset-0 -z-10 opacity-60"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 -z-10 size-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-page grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-24">
        <FadeIn className="min-w-0">
          <div className="flex items-center gap-4">
            {profile?.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={format(labels.portraitOf, { name })}
                width={56}
                height={56}
                priority
                className="size-14 shrink-0 rounded-full border border-border object-cover"
              />
            ) : null}
            <p className="min-w-0 break-words font-mono text-sm text-primary">{`> ${title}`}</p>
          </div>

          <h1
            id="hero-heading"
            className="mt-5 text-balance text-3xl font-bold tracking-tight min-[400px]:text-4xl sm:text-5xl lg:text-6xl"
          >
            {labels.greeting} <span className="text-gradient">{name}</span>
          </h1>

          <p className="mt-5 max-w-xl whitespace-pre-line text-base text-muted-foreground sm:text-lg">
            {bio.length > 260 ? `${bio.slice(0, 257).trimEnd()}…` : bio}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={localePath(locale, "/projects")}>
                {labels.viewProjects}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={`${localePath(locale, "/")}#contact`}>
                <Mail aria-hidden="true" />
                {labels.contactMe}
              </Link>
            </Button>
            {resumeHref ? (
              <Button asChild size="lg" variant="ghost">
                <a href={resumeHref} target="_blank" rel="noopener noreferrer">
                  <Download aria-hidden="true" />
                  {labels.downloadCv}
                </a>
              </Button>
            ) : null}
          </div>

          <SocialLinks profile={profile} includeEmail={false} className="mt-8" />
        </FadeIn>

        <FadeIn delay={0.15} className="w-full min-w-0">
          <Terminal lines={lines} />
        </FadeIn>
      </div>
    </section>
  );
}
