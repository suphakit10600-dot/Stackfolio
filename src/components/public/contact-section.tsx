import { Mail } from "lucide-react";
import { ContactForm } from "@/components/public/contact-form";
import { FadeIn } from "@/components/public/fade-in";
import { SectionHeading } from "@/components/public/section-heading";
import { SocialLinks } from "@/components/public/social-links";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Profile } from "@/types";

export function ContactSection({
  profile,
  labels,
  locale,
}: {
  profile: Profile | null;
  labels: Dictionary["contact"];
  locale: Locale;
}) {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="container-page scroll-mt-20 py-16 sm:py-20"
    >
      <FadeIn>
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-12">
          <div
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-secondary/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative grid gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="min-w-0">
              <SectionHeading
                id="contact-heading"
                eyebrow={labels.eyebrow}
                title={labels.title}
                description={labels.description}
              />

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {profile?.email ? (
                  <Button asChild size="lg" className="max-w-full">
                    <a href={`mailto:${profile.email}`}>
                      <Mail aria-hidden="true" />
                      <span className="truncate">{profile.email}</span>
                    </a>
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">{labels.none}</p>
                )}
                <SocialLinks profile={profile} includeEmail={false} />
              </div>
            </div>

            <div className="min-w-0">
              <ContactForm locale={locale} labels={labels.form} />
            </div>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}
