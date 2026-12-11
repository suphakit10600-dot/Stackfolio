import { isStorageImageUrl } from "@/lib/storage-paths";

const IMG_SRC_PATTERN = /<img\b[^>]*?\bsrc="([^"]+)"/gi;

/** Image URLs embedded in editor HTML. */
export function extractContentImageUrls(html: string): string[] {
  return [...html.matchAll(IMG_SRC_PATTERN)].map((match) => match[1]);
}

/**
 * Every storage image a project references: thumbnail, gallery and images
 * placed inside the rich text. Used to clean up files that are no longer used.
 */
export function collectProjectImageUrls(project: {
  thumbnail_url: string | null;
  gallery: string[];
  content: string;
  content_th: string;
}): string[] {
  const urls = [
    project.thumbnail_url,
    ...project.gallery,
    ...extractContentImageUrls(project.content),
    ...extractContentImageUrls(project.content_th),
  ];
  return [...new Set(urls.filter((url): url is string => !!url && isStorageImageUrl(url)))];
}
