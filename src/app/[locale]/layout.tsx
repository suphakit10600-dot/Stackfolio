import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Footer } from "@/components/public/footer";
import { Navbar, NavbarFallback } from "@/components/public/navbar";
import { ScrollProgress } from "@/components/public/scroll-progress";
import { RootShell, rootViewport } from "@/components/root-shell";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { localizeProfile } from "@/i18n/localize";
import { OPEN_GRAPH_LOCALE, localizedAlternates } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { getProfile } from "@/services/portfolio";

export const viewport = rootViewport;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) return {};

  const dict = getDictionary(locale);

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: `${siteConfig.name} | Developer Portfolio`,
      template: `%s | ${siteConfig.name}`,
    },
    description: dict.siteDescription,
    alternates: localizedAlternates(locale),
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: OPEN_GRAPH_LOCALE[locale],
      title: `${siteConfig.name} | Developer Portfolio`,
      description: dict.siteDescription,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const profile = await getProfile();
  const name = localizeProfile(profile, locale).name || siteConfig.name;

  return (
    <RootShell lang={locale}>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {dict.nav.skip}
      </a>
      <ScrollProgress />
      <Suspense fallback={<NavbarFallback />}>
        <Navbar locale={locale} name={name} labels={dict.nav} />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer profile={profile} locale={locale} />
    </RootShell>
  );
}
