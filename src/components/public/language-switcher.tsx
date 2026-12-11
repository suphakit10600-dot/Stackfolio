"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LOCALE_COOKIE,
  locales,
  switchLocalePath,
  type Locale,
} from "@/i18n/config";
import { cn } from "@/lib/utils";

const LABELS: Record<Locale, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  th: { short: "TH", full: "ไทย" },
};

interface LanguageSwitcherProps {
  locale: Locale;
  label: string;
  switchTo: string;
  className?: string;
}

/** Segmented EN / TH control. Keeps the current page and remembers the choice. */
export function LanguageSwitcher({
  locale,
  label,
  switchTo,
  className,
}: LanguageSwitcherProps) {
  const pathname = usePathname();

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-card p-0.5 font-mono text-xs",
        className,
      )}
    >
      {locales.map((target) => {
        const active = target === locale;
        return (
          <Link
            key={target}
            href={switchLocalePath(pathname, target)}
            hrefLang={target}
            lang={target}
            prefetch={false}
            aria-current={active ? "true" : undefined}
            aria-label={active ? LABELS[target].full : `${switchTo} ${LABELS[target].full}`}
            onClick={() => {
              document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
            }}
            className={cn(
              "rounded px-2.5 py-1 transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {LABELS[target].short}
          </Link>
        );
      })}
    </div>
  );
}
