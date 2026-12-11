import { z } from "zod";

/**
 * Kept under Vercel's 4.5 MB request body limit for Functions. The buckets
 * themselves allow 5 MB (see the storage migrations).
 */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export const IMAGE_EXTENSIONS: Record<AllowedImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const IMAGE_FOLDERS = ["thumbnails", "gallery", "content", "avatars"] as const;
export const DOCUMENT_FOLDERS = ["resume"] as const;

export const uploadFolderSchema = z.enum([...IMAGE_FOLDERS, ...DOCUMENT_FOLDERS]);

export function isDocumentFolder(
  folder: string,
): folder is (typeof DOCUMENT_FOLDERS)[number] {
  return (DOCUMENT_FOLDERS as readonly string[]).includes(folder);
}

/** Client-side pre-check; the server repeats it and also inspects file bytes. */
export function validateImageFile(file: File): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Only JPEG, PNG, WebP, GIF or AVIF images are allowed.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `Image must be smaller than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`;
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  return null;
}

export function validateDocumentFile(file: File): string | null {
  if (file.type !== "application/pdf") return "Only PDF files are allowed.";
  if (file.size > MAX_DOCUMENT_BYTES) {
    return `The PDF must be smaller than ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB.`;
  }
  if (file.size === 0) return "The selected file is empty.";
  return null;
}
