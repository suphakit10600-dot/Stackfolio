"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default function PublicError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const params = useParams<{ locale: string }>();
  const { errors } = getDictionary(hasLocale(params.locale) ? params.locale : "en");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center gap-4 py-24 text-center">
      <TriangleAlert className="size-10 text-warning" aria-hidden="true" />
      <h1 className="text-2xl font-semibold">{errors.errorTitle}</h1>
      <p className="max-w-md text-muted-foreground">{errors.errorText}</p>
      <Button onClick={() => retry()} variant="outline">
        <RefreshCw aria-hidden="true" />
        {errors.retry}
      </Button>
    </div>
  );
}
