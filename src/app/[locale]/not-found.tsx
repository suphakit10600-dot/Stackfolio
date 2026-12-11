import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { locale as getLocale } from "next/root-params";
import { Button } from "@/components/ui/button";
import { hasLocale, localePath } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const value = await getLocale();
  const locale = hasLocale(value) ? value : "en";
  const { errors } = getDictionary(locale);

  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center gap-4 py-24 text-center">
      <FileQuestion className="size-10 text-muted-foreground" aria-hidden="true" />
      <p className="font-mono text-sm text-primary">404</p>
      <h1 className="text-3xl font-semibold">{errors.notFoundTitle}</h1>
      <p className="max-w-md text-muted-foreground">{errors.notFoundText}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href={localePath(locale, "/")}>{errors.backHome}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={localePath(locale, "/projects")}>{errors.browse}</Link>
        </Button>
      </div>
    </div>
  );
}
