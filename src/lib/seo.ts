import type { Metadata } from "next";
import { localePath, locales, type Locale } from "@/i18n/config";

/** Canonical URL plus hreflang alternates for a localized page. */
export function localizedAlternates(
  locale: Locale,
  path = "/",
): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = Object.fromEntries(
    locales.map((l) => [l, localePath(l, path)]),
  );
  languages["x-default"] = localePath("en", path);

  return { canonical: localePath(locale, path), languages };
}

export const OPEN_GRAPH_LOCALE: Record<Locale, string> = {
  en: "en_US",
  th: "th_TH",
};
