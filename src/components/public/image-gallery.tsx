"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/get-dictionary";

interface ImageGalleryProps {
  images: string[];
  /** Project title, used in alt text. */
  title: string;
  labels: Dictionary["project"];
}

/** Thumbnail grid that opens a full-size viewer with keyboard navigation. */
export function ImageGallery({ images, title, labels }: ImageGalleryProps) {
  const [active, setActive] = useState<number | null>(null);
  const total = images.length;

  const step = useCallback(
    (direction: 1 | -1) =>
      setActive((current) =>
        current === null ? current : (current + direction + total) % total,
      ),
    [total],
  );

  useEffect(() => {
    if (active === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, step]);

  const alt = (index: number) =>
    format(labels.screenshot, { title, n: index + 1 });

  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((url, index) => (
          <li key={url}>
            <button
              type="button"
              onClick={() => setActive(index)}
              aria-label={format(labels.galleryOpen, { n: index + 1 })}
              className="group relative block aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Image
                src={url}
                alt={alt(index)}
                fill
                sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={active !== null}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
      >
        <DialogContent className="max-w-[min(96vw,72rem)] gap-3 p-3 sm:max-w-[min(96vw,72rem)]">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {active !== null
              ? format(labels.imageOf, { n: active + 1, total })
              : ""}
          </DialogDescription>

          {active !== null ? (
            <div className="relative h-[70vh] w-full overflow-hidden rounded-md bg-black/40">
              <Image
                key={images[active]}
                src={images[active]}
                alt={alt(active)}
                fill
                sizes="96vw"
                className="object-contain"
              />
            </div>
          ) : null}

          {total > 1 && active !== null ? (
            <div className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => step(-1)}
                aria-label={labels.galleryPrev}
              >
                <ChevronLeft aria-hidden="true" />
                <span className="hidden sm:inline">{labels.galleryPrev}</span>
              </Button>
              <p className="font-mono text-sm text-muted-foreground" aria-live="polite">
                {active + 1} / {total}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => step(1)}
                aria-label={labels.galleryNext}
              >
                <span className="hidden sm:inline">{labels.galleryNext}</span>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
