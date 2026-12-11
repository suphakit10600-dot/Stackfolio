import { Award, ArrowUpRight, Quote } from "lucide-react";
import { FadeIn } from "@/components/public/fade-in";
import { SectionHeading } from "@/components/public/section-heading";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { localizeCertification, localizeTestimonial } from "@/i18n/localize";
import type { Certification, Testimonial } from "@/types";

export function TestimonialsSection({
  testimonials,
  locale,
  labels,
}: {
  testimonials: Testimonial[];
  locale: Locale;
  labels: Dictionary["testimonials"];
}) {
  if (testimonials.length === 0) return null;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="container-page scroll-mt-20 py-16 sm:py-20"
    >
      <FadeIn>
        <SectionHeading
          id="testimonials-heading"
          eyebrow={labels.eyebrow}
          title={labels.title}
          description={labels.description}
        />
      </FadeIn>
      <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {testimonials.map((item, index) => {
          const { quote, author, role } = localizeTestimonial(item, locale);
          return (
            <li key={item.id}>
              <FadeIn delay={Math.min(index, 5) * 0.06} className="h-full">
                <figure className="flex h-full flex-col rounded-xl border border-border bg-card p-6">
                  <Quote className="size-6 text-secondary" aria-hidden="true" />
                  <blockquote className="mt-4 flex-1 whitespace-pre-line text-base leading-relaxed text-foreground/90">
                    {quote}
                  </blockquote>
                  <figcaption className="mt-5 border-t border-border/60 pt-4">
                    <p className="font-medium">{author}</p>
                    {role ? (
                      <p className="text-sm text-muted-foreground">{role}</p>
                    ) : null}
                  </figcaption>
                </figure>
              </FadeIn>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CertificationsSection({
  certifications,
  locale,
  labels,
  months,
}: {
  certifications: Certification[];
  locale: Locale;
  labels: Dictionary["certifications"];
  months: Dictionary["months"];
}) {
  if (certifications.length === 0) return null;

  return (
    <section
      id="certifications"
      aria-labelledby="certifications-heading"
      className="container-page scroll-mt-20 py-16 sm:py-20"
    >
      <FadeIn>
        <SectionHeading
          id="certifications-heading"
          eyebrow={labels.eyebrow}
          title={labels.title}
          description={labels.description}
        />
      </FadeIn>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {certifications.map((item, index) => {
          const { name, issuer } = localizeCertification(item, locale);
          const issued = item.issued_month
            ? `${months[item.issued_month - 1]} ${item.issued_year}`
            : String(item.issued_year);

          return (
            <li key={item.id}>
              <FadeIn delay={Math.min(index, 5) * 0.05} className="h-full">
                <div className="flex h-full flex-col gap-2 rounded-xl border border-border bg-card p-5">
                  <Award className="size-5 text-primary" aria-hidden="true" />
                  <p className="font-semibold leading-snug">{name}</p>
                  {issuer ? (
                    <p className="text-sm text-secondary">{issuer}</p>
                  ) : null}
                  <p className="mt-auto pt-2 font-mono text-xs text-muted-foreground">
                    {issued}
                  </p>
                  {item.credential_url ? (
                    <a
                      href={item.credential_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-primary hover:text-primary/80"
                    >
                      {labels.viewCredential}
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </FadeIn>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
