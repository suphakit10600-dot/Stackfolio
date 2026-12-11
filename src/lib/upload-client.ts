import type { DocumentFolder, ImageFolder } from "@/lib/storage-paths";
import { validateDocumentFile, validateImageFile } from "@/lib/validations/upload";

/** Uploads a PDF (resume) and returns its public URL. */
export function uploadDocumentFile(
  file: File,
  folder: DocumentFolder,
): Promise<string> {
  return uploadFile(file, folder, validateDocumentFile(file));
}

/**
 * Uploads one image through the authenticated `/api/upload` route and returns
 * its public URL. Throws an Error whose message is safe to show to the user.
 */
export function uploadImageFile(file: File, folder: ImageFolder): Promise<string> {
  return uploadFile(file, folder, validateImageFile(file));
}

async function uploadFile(
  file: File,
  folder: ImageFolder | DocumentFolder,
  problem: string | null,
): Promise<string> {
  if (problem) throw new Error(problem);

  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);

  let response: Response;
  try {
    response = await fetch("/api/upload", { method: "POST", body });
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }

  const payload = (await response.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;

  if (response.status === 401) {
    throw new Error("Your session has expired. Please sign in again.");
  }
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.error ?? "Upload failed. Please try again.");
  }

  return payload.url;
}
