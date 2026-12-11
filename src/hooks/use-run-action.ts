"use client";

import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

type SuccessResult<T> = Extract<ActionResult<T>, { ok: true }>;

/**
 * Runs a Server Action inside a transition and reports the outcome with a
 * toast. Keeps `isPending` for disabling buttons while the request is in flight.
 */
export function useRunAction() {
  const [isPending, startTransition] = useTransition();

  const run = useCallback(
    <T,>(
      action: () => Promise<ActionResult<T>>,
      onSuccess?: (result: SuccessResult<T>) => void,
    ) => {
      startTransition(async () => {
        try {
          const result = await action();
          if (result.ok) {
            if (result.message) toast.success(result.message);
            onSuccess?.(result);
          } else {
            toast.error(result.error);
          }
        } catch {
          toast.error("Something went wrong. Please try again.");
        }
      });
    },
    [],
  );

  return { isPending, run };
}
