"use client";

import { cn } from "@/lib/utils";

export type FormLang = "en" | "th";

interface LangTabsProps {
  value: FormLang;
  onChange: (lang: FormLang) => void;
  /** Marks a language whose fields contain validation errors. */
  errors?: Partial<Record<FormLang, boolean>>;
  className?: string;
}

/**
 * EN / TH toggle for forms that hold both language versions. Both panels stay
 * mounted (hidden) so nothing typed is lost when switching.
 */
export function LangTabs({ value, onChange, errors, className }: LangTabsProps) {
  const options: { lang: FormLang; label: string }[] = [
    { lang: "en", label: "English" },
    { lang: "th", label: "ไทย" },
  ];

  return (
    <div
      role="group"
      aria-label="Content language"
      className={cn(
        "inline-flex rounded-lg border border-border bg-muted p-0.5 text-sm",
        className,
      )}
    >
      {options.map(({ lang, label }) => (
        <button
          key={lang}
          type="button"
          aria-pressed={value === lang}
          onClick={() => onChange(lang)}
          className={cn(
            "relative rounded-md px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === lang
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
          {errors?.[lang] ? (
            <span
              className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-destructive"
              aria-label="has errors"
            />
          ) : null}
        </button>
      ))}
    </div>
  );
}
