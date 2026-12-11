"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/public/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/utils";

interface NavbarProps {
  locale: Locale;
  name: string;
  labels: Dictionary["nav"];
}

export function Navbar({ locale, name, labels }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = [
    { href: localePath(locale, "/"), label: labels.home, exact: true },
    { href: localePath(locale, "/about"), label: labels.about },
    { href: localePath(locale, "/projects"), label: labels.projects },
    { href: `${localePath(locale, "/")}#contact`, label: labels.contact, hash: true },
  ];

  const isActive = (link: (typeof links)[number]) => {
    if (link.hash) return false;
    return link.exact
      ? pathname === link.href
      : pathname === link.href || pathname.startsWith(`${link.href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link
          href={localePath(locale, "/")}
          className="min-w-0 truncate font-mono text-sm font-semibold tracking-tight transition-colors hover:text-primary"
        >
          <span className="text-primary">~/</span>
          {name}
        </Link>

        <div className="flex items-center gap-2">
          <nav aria-label={labels.mainNav} className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link) ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                  isActive(link) && "bg-accent text-foreground",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <LanguageSwitcher
            locale={locale}
            label={labels.language}
            switchTo={labels.switchTo}
          />

          <ThemeToggle
            labels={{ toLight: labels.themeToLight, toDark: labels.themeToDark }}
          />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label={labels.openMenu}
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 max-w-[85vw]">
              <SheetHeader>
                <SheetTitle className="truncate font-mono">
                  <span className="text-primary">~/</span>
                  {name}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {labels.siteNav}
                </SheetDescription>
              </SheetHeader>
              <nav aria-label={labels.mobileNav} className="flex flex-col gap-1 px-4">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(link) ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-2 text-base text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                      isActive(link) && "bg-accent text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

/** Static placeholder shown while the navbar's client state hydrates. */
export function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container-page flex h-16 items-center">
        <span className="font-mono text-sm font-semibold">
          <span className="text-primary">~/</span>
        </span>
      </div>
    </header>
  );
}
