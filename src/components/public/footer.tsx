import { cacheLife } from "next/cache";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { SocialLinks } from "@/components/public/social-links";
import { localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { localizeProfile } from "@/i18n/localize";
import type { Profile } from "@/types";

/** Cached so the current year is computed once per day, not per request. */
export async function Footer({
  profile,
  locale,
}: {
  profile: Profile | null;
  locale: Locale;
}) {
  "use cache";
  cacheLife("days");

  const dict = getDictionary(locale);
  const year = new Date().getFullYear();
  const { name: profileName, jobTitle } = localizeProfile(profile, locale);
  const name = profileName || "Stackfolio";

  const links = [
    { href: localePath(locale, "/"), label: dict.nav.home },
    { href: localePath(locale, "/about"), label: dict.nav.about },
    { href: localePath(locale, "/projects"), label: dict.nav.projects },
    { href: `${localePath(locale, "/")}#contact`, label: dict.nav.contact },
  ];

  const linkClass =
    "-mx-2 inline-flex rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <footer className="mt-auto border-t border-border bg-card/40">
      <div className="container-page py-10 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-12">
          <div className="space-y-2">
            <Link
              href={localePath(locale, "/")}
              className="inline-block font-mono text-base font-semibold tracking-tight transition-colors hover:text-primary"
            >
              <span className="text-primary">~/</span>
              {name}
            </Link>
            {jobTitle ? (
              <p className="max-w-xs text-sm text-muted-foreground">{jobTitle}</p>
            ) : null}
          </div>

          <nav aria-label={dict.footer.nav}>
            <h2 className="mb-3 font-mono text-xs uppercase tracking-wider text-muted-foreground/70">
              {dict.footer.explore}
            </h2>
            <ul className="space-y-0.5">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="mb-3 font-mono text-xs uppercase tracking-wider text-muted-foreground/70">
              {dict.footer.connect}
            </h2>
            <SocialLinks profile={profile} />
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {name}. {dict.footer.rights}
            </p>
            <p className="text-muted-foreground/70">{dict.footer.builtWith}</p>
          </div>
          <a
            href="#main"
            className="-mx-2 inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:mx-0"
          >
            <ArrowUp className="size-3.5" aria-hidden="true" />
            {dict.footer.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
