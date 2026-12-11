/** Name of the Supabase Storage bucket that holds every uploaded image. */
export const IMAGE_BUCKET = "project-images";

/** Bucket for PDF documents (resume / CV). */
export const DOCUMENT_BUCKET = "documents";

/** Folders inside the image bucket. */
export type ImageFolder = "thumbnails" | "gallery" | "content" | "avatars";

/** Folders inside the document bucket. */
export type DocumentFolder = "resume";

function publicBase(bucket: string): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return url
    ? `${url.replace(/\/+$/, "")}/storage/v1/object/public/${bucket}/`
    : null;
}

function isInBucket(value: string, bucket: string): boolean {
  const base = publicBase(bucket);
  return base !== null && value.startsWith(base) && value.length > base.length;
}

function pathInBucket(value: string, bucket: string): string | null {
  const base = publicBase(bucket);
  if (!base || !value.startsWith(base)) return null;
  const path = value.slice(base.length).split(/[?#]/)[0];
  return path ? decodeURIComponent(path) : null;
}

/** True when the URL points at an object in this project's image bucket. */
export function isStorageImageUrl(value: string): boolean {
  return isInBucket(value, IMAGE_BUCKET);
}

/** True when the URL points at an object in this project's document bucket. */
export function isStorageDocumentUrl(value: string): boolean {
  return isInBucket(value, DOCUMENT_BUCKET);
}

/** Extracts the object path ("gallery/abc.webp") from a public image URL. */
export function storagePathFromUrl(value: string): string | null {
  return pathInBucket(value, IMAGE_BUCKET);
}

/** Extracts the object path ("resume/abc.pdf") from a public document URL. */
export function documentPathFromUrl(value: string): string | null {
  return pathInBucket(value, DOCUMENT_BUCKET);
}
