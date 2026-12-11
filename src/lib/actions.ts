import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ServiceError } from "@/services/errors";
import type { ActionResult } from "@/types";

/**
 * Runs a Server Action body and converts failures into an `ActionResult`.
 *
 * - `ServiceError` messages are written for the admin, so they are returned.
 * - Anything else is logged on the server and replaced with a generic message,
 *   so internal details (SQL, stack traces) never reach the browser.
 * - Next.js control-flow errors (redirect, notFound) are re-thrown untouched.
 */
export async function runAction<T = void>(
  body: () => Promise<T>,
  successMessage?: string,
): Promise<ActionResult<T>> {
  try {
    const data = await body();
    return { ok: true, message: successMessage, data };
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof ServiceError) {
      return {
        ok: false,
        error: error.message,
        fieldErrors: error.field ? { [error.field]: [error.message] } : undefined,
      };
    }

    console.error("Server action failed:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
