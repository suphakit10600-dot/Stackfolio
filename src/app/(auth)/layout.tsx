import type { Metadata } from "next";
import Link from "next/link";
import { RootShell, rootViewport } from "@/components/root-shell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const viewport = rootViewport;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootShell lang="en">
      <main className="relative isolate flex flex-1 items-center justify-center px-4 py-16">
        <div
          className="bg-grid pointer-events-none absolute inset-0 -z-10 opacity-50"
          aria-hidden="true"
        />
        <div className="w-full max-w-sm">
          <Link
            href="/"
            className="mb-8 block text-center font-mono text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <span className="text-primary">~/</span>stackfolio
          </Link>
          {children}
        </div>
      </main>
    </RootShell>
  );
}
