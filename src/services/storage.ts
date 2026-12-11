import "server-only";
import { isPdf, sniffImageType } from "@/lib/content/image-sniff";
import { createClient } from "@/lib/supabase/server";
import {
  DOCUMENT_BUCKET,
  IMAGE_BUCKET,
  documentPathFromUrl,
  isStorageDocumentUrl,
  isStorageImageUrl,
  storagePathFromUrl,
  type DocumentFolder,
  type ImageFolder,
} from "@/lib/storage-paths";
import {
  IMAGE_EXTENSIONS,
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
} from "@/lib/validations/upload";
import { ServiceError } from "./errors";

/**
 * Storage operations run with the caller's session, so Storage RLS (admin
 * only, see 0004_storage.sql) is the final authority. Callers must still
 * verify the admin session first to return a clean 401 / redirect.
 */

export async function uploadImage(
  file: File,
  folder: ImageFolder,
): Promise<{ url: string; path: string }> {
  if (file.size === 0) throw new ServiceError("The selected file is empty.");
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ServiceError(
      `Image must be smaller than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  // Trust the file's content, not the client-supplied MIME type or name.
  const detectedType = sniffImageType(bytes);
  if (!detectedType) {
    throw new ServiceError(
      "Unsupported image. Use a JPEG, PNG, WebP, GIF or AVIF file.",
    );
  }

  const path = `${folder}/${crypto.randomUUID()}.${IMAGE_EXTENSIONS[detectedType]}`;
  const supabase = await createClient();

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, bytes, {
      contentType: detectedType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    console.error("Image upload failed:", error.message);
    throw new ServiceError("The image could not be uploaded. Please try again.");
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);

  return { url: publicUrl, path };
}

/** Stores a PDF after checking its real content, not the declared type. */
export async function uploadDocument(
  file: File,
  folder: DocumentFolder,
): Promise<{ url: string; path: string }> {
  if (file.size === 0) throw new ServiceError("The selected file is empty.");
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new ServiceError(
      `The PDF must be smaller than ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB.`,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isPdf(bytes)) throw new ServiceError("Only PDF files are allowed.");

  const path = `${folder}/${crypto.randomUUID()}.pdf`;
  const supabase = await createClient();

  const { error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(path, bytes, {
      contentType: "application/pdf",
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    console.error("Document upload failed:", error.message);
    throw new ServiceError("The file could not be uploaded. Please try again.");
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(DOCUMENT_BUCKET).getPublicUrl(path);

  return { url: publicUrl, path };
}

/** Removes uploaded PDFs. URLs outside the document bucket are ignored. */
export async function deleteDocuments(urls: string[]): Promise<void> {
  const paths = [...new Set(urls)]
    .filter(isStorageDocumentUrl)
    .map(documentPathFromUrl)
    .filter((path): path is string => path !== null);

  if (paths.length === 0) return;

  const supabase = await createClient();
  const { error } = await supabase.storage.from(DOCUMENT_BUCKET).remove(paths);
  if (error) console.error("Document cleanup failed:", error.message);
}

/** Removes images from the bucket. URLs outside the bucket are ignored. */
export async function deleteImages(urls: string[]): Promise<void> {
  const paths = [...new Set(urls)]
    .filter(isStorageImageUrl)
    .map(storagePathFromUrl)
    .filter((path): path is string => path !== null);

  if (paths.length === 0) return;

  const supabase = await createClient();
  const { error } = await supabase.storage.from(IMAGE_BUCKET).remove(paths);

  // Leftover files are harmless, so a cleanup failure must not fail the save.
  if (error) console.error("Image cleanup failed:", error.message);
}

/** True when a saved project or the profile still points at this image. */
export async function isImageReferenced(url: string): Promise<boolean> {
  const supabase = await createClient();
  const escaped = url.replace(/[\\%_]/g, (char) => `\\${char}`);

  const projects = () =>
    supabase.from("projects").select("id", { count: "exact", head: true });

  const results = await Promise.all([
    projects().eq("thumbnail_url", url),
    projects().contains("gallery", [url]),
    projects().ilike("content", `%${escaped}%`),
    projects().ilike("content_th", `%${escaped}%`),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("avatar_url", url),
  ]);

  return results.some((result) => (result.count ?? 0) > 0);
}
