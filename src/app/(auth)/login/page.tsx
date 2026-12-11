import { Lock, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminUser } from "@/lib/auth/dal";
import { safeAdminRedirect } from "@/lib/auth/redirect";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-xl sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Lock className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-lg font-semibold leading-tight">Admin sign in</h1>
          <p className="text-sm text-muted-foreground">
            Authorized access only
          </p>
        </div>
      </div>

      <Suspense fallback={<Skeleton className="h-52 w-full" />}>
        <LoginContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginContent({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  if (!isSupabaseConfigured()) {
    return (
      <div
        role="alert"
        className="flex gap-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm"
      >
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
        <p>
          Supabase is not configured. Set{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>{" "}
          in <code className="font-mono">.env.local</code>.
        </p>
      </div>
    );
  }

  const { next } = await searchParams;
  const target = safeAdminRedirect(typeof next === "string" ? next : undefined);

  // Already signed in (verified with the Auth server): skip the form.
  if (await getAdminUser()) redirect(target);

  return <LoginForm next={target} />;
}
