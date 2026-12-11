import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { RootShell, rootViewport } from "@/components/root-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/dal";
import { countUnreadMessages } from "@/services/admin/messages";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

// Everything here depends on the signed-in session, so a prefetch would only
// trigger wasted server renders (and Supabase reads the clock while doing so).
export const prefetch = "force-disabled";

// Every admin route needs the signed-in session, so none is expected to be
// instant. Each page also exports `instant = false` (a layout alone is not enough).
export const instant = false;

export const viewport = rootViewport;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Everything below reads the session cookie, so it streams at request time.
  return (
    <RootShell lang="en">
      <Suspense fallback={<AdminShellSkeleton />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </RootShell>
  );
}

/**
 * Server-side authorization for the whole admin area. Individual pages,
 * services and Server Actions verify the session again: a layout does not
 * re-run on every client navigation, so it must never be the only check.
 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const unreadMessages = await countUnreadMessages();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminSidebar email={admin.email} unreadMessages={unreadMessages} />
      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

function AdminShellSkeleton() {
  return (
    <div className="flex min-h-screen" aria-busy="true">
      <Skeleton className="hidden h-screen w-60 rounded-none md:block" />
      <div className="flex-1 space-y-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}
