import type { Viewport } from "next";
import Script from "next/script";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { geistMono, geistSans, notoSansThai } from "@/lib/fonts";
import "@/app/globals.css";

/** Shared by every root layout (public site, admin, login). */
export const rootViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d1117" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
  colorScheme: "dark light",
};

/**
 * Runs before first paint so a visitor who chose the light theme never sees a
 * dark flash. Dark is the default (the server renders `class="dark"`), so the
 * script only has to remove the class.
 */
const THEME_INIT_SCRIPT = `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

interface RootShellProps {
  lang: string;
  children: React.ReactNode;
}

/** `<html>` + `<body>`: the site has several root layouts, one per area. */
export function RootShell({ lang, children }: RootShellProps) {
  return (
    <html
      lang={lang}
      // Tells Next.js the page uses `scroll-behavior: smooth` (see globals.css),
      // so it can turn it off briefly during route transitions.
      data-scroll-behavior="smooth"
      // The theme script may remove `dark` before React hydrates.
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansThai.variable} dark h-full`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {/* Next.js injects this into the initial HTML <head> (no React script-tag warning).
            The lint rule below targets the Pages Router; this component is rendered by the
            root layouts, which is where the App Router docs say beforeInteractive belongs. */}
        {/* eslint-disable-next-line @next/next/no-before-interactive-script-outside-document */}
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
