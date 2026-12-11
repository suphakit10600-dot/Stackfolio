"use client";

import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { discardUploadedImageAction } from "@/app/admin/storage-actions";
import { Button } from "@/components/ui/button";
import type { ImageFolder } from "@/lib/storage-paths";
import { uploadImageFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";
import { ALLOWED_IMAGE_TYPES } from "@/lib/validations/upload";

const ACCEPT = ALLOWED_IMAGE_TYPES.join(",");

/**
 * Tracks files uploaded during this editing session. Removing or replacing
 * one of them deletes it from storage right away, because nothing saved can
 * point to it yet. Previously saved images are cleaned up by the server when
 * the form is saved.
 */
function useSessionUploads() {
  const uploaded = useRef(new Set<string>());

  return {
    track(url: string) {
      uploaded.current.add(url);
    },
    release(url: string) {
      if (!uploaded.current.delete(url)) return;
      void discardUploadedImageAction(url);
    },
  };
}

async function uploadWithToast(file: File, folder: ImageFolder) {
  try {
    return await uploadImageFile(file, folder);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Upload failed.");
    return null;
  }
}

interface SingleImageFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: ImageFolder;
  /** Tailwind aspect class for the preview, e.g. "aspect-video". */
  aspectClass?: string;
  hint?: string;
  invalid?: boolean;
}

export function SingleImageField({
  id,
  label,
  value,
  onChange,
  folder,
  aspectClass = "aspect-video",
  hint,
  invalid,
}: SingleImageFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const session = useSessionUploads();

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const url = await uploadWithToast(file, folder);
    setUploading(false);
    if (input.current) input.current.value = "";
    if (!url) return;

    if (value) session.release(value);
    session.track(url);
    onChange(url);
  }

  function remove() {
    if (value) session.release(value);
    onChange("");
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-label={label}
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />

      {value ? (
        <div className="space-y-2">
          <div
            className={cn(
              "relative w-full max-w-md overflow-hidden rounded-lg border border-border bg-muted",
              aspectClass,
            )}
          >
            <Image
              src={value}
              alt={`${label} preview`}
              fill
              sizes="28rem"
              className="object-cover"
            />
            {uploading ? <BusyOverlay /> : null}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => input.current?.click()}
            >
              <RefreshCw aria-hidden="true" />
              Replace
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={remove}
            >
              <Trash2 className="text-destructive" aria-hidden="true" />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void handleFile(event.dataTransfer.files[0]);
          }}
          className={cn(
            "flex w-full max-w-md flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            dragging ? "border-primary bg-primary/5" : "border-border",
            invalid && "border-destructive",
          )}
        >
          {uploading ? (
            <Loader className="size-6 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="size-6" aria-hidden="true" />
          )}
          <span>{uploading ? "Uploading…" : "Click or drop an image to upload"}</span>
        </button>
      )}

      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

interface GalleryFieldProps {
  id: string;
  value: string[];
  onChange: (urls: string[]) => void;
  max: number;
}

export function GalleryField({ id, value, onChange, max }: GalleryFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const session = useSessionUploads();
  const remaining = max - value.length;

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    const selected = [...files].slice(0, Math.max(remaining, 0));
    if (files.length > selected.length) {
      toast.warning(`Only ${max} images are allowed in the gallery.`);
    }

    setUploading(selected.length);
    const urls: string[] = [];
    for (const file of selected) {
      const url = await uploadWithToast(file, "gallery");
      if (url) {
        session.track(url);
        urls.push(url);
      }
      setUploading((count) => count - 1);
    }
    if (input.current) input.current.value = "";
    if (urls.length > 0) onChange([...value, ...urls]);
  }

  function remove(index: number) {
    session.release(value[index]);
    onChange(value.filter((_, position) => position !== index));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        aria-label="Add gallery images"
        onChange={(event) => void handleFiles(event.target.files)}
      />

      {value.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {value.map((url, index) => (
            <li
              key={url}
              className="group relative aspect-video overflow-hidden rounded-lg border border-border bg-muted"
            >
              <Image
                src={url}
                alt={`Gallery image ${index + 1}`}
                fill
                sizes="(min-width: 640px) 14rem, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-background/85 p-1 opacity-100 backdrop-blur sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                <div className="flex">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Move image ${index + 1} earlier`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowLeft />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Move image ${index + 1} later`}
                    disabled={index === value.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowRight />
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove image ${index + 1}`}
                  onClick={() => remove(index)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </li>
          ))}
          {Array.from({ length: uploading }).map((_, index) => (
            <li
              key={`uploading-${index}`}
              className="relative flex aspect-video items-center justify-center rounded-lg border border-dashed border-border"
              aria-label="Uploading"
            >
              <Loader className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
            </li>
          ))}
        </ul>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={uploading > 0 || remaining <= 0}
        onClick={() => input.current?.click()}
      >
        <ImagePlus aria-hidden="true" />
        Add images
      </Button>
      <p className="text-xs text-muted-foreground">
        {value.length} / {max} images. JPEG, PNG, WebP, GIF or AVIF, up to 4 MB each.
      </p>
    </div>
  );
}

function BusyOverlay() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/70">
      <Loader className="size-6 animate-spin" aria-hidden="true" />
    </div>
  );
}
