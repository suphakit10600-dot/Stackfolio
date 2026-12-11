import "server-only";
import { updateTag } from "next/cache";
import { CACHE_TAGS } from "./cache-tags";

/*
 * Public pages are cached by tag. Admin Server Actions call these helpers
 * after a successful write so the change is visible on the next request
 * (read-your-own-writes) instead of after the cache lifetime expires.
 * `updateTag` may only be called from a Server Action.
 */

export function refreshProjects(): void {
  updateTag(CACHE_TAGS.projects);
}

/** Technologies are embedded in project queries, so both caches are cleared. */
export function refreshTechnologies(): void {
  updateTag(CACHE_TAGS.technologies);
  updateTag(CACHE_TAGS.projects);
}

export function refreshProfile(): void {
  updateTag(CACHE_TAGS.profile);
}

export function refreshExperience(): void {
  updateTag(CACHE_TAGS.experience);
}

export function refreshCredentials(): void {
  updateTag(CACHE_TAGS.credentials);
}
