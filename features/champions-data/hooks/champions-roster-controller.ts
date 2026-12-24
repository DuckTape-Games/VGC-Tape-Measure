/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/hooks/champions-roster-controller.ts
 *
 * This is a custom React hook. It groups state and side effects for one workflow.
 * useState remembers values. useEffect runs synchronization work after rendering.
 * The returned object gives a component both current data and actions it can call.
 */
"use client";

/** Owns legal-roster loading, errors, cancellation, and retries. */
// This import brings a function, type, or framework helper into this file.
import { useCallback, useEffect, useRef, useState } from "react";
// This type-only import is used by TypeScript and disappears from the built JavaScript.
import type { ItemOption, LegalPokemon } from "@/shared/pokemon/model/types";
// This import brings a function, type, or framework helper into this file.
import { loadChampionsRoster } from "@/features/champions-data/services/hydrate-pokemon";
// This import brings a function, type, or framework helper into this file.
import { createLatestRequestTracker } from "@/shared/lib/latest-request";

// A union restricts status to these three exact strings.
type RosterStatus = "loading" | "success" | "error";

export function useChampionsRosterController() {
  const [roster, setRoster] = useState<LegalPokemon[]>([]);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [status, setStatus] = useState<RosterStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [retryNumber, setRetryNumber] = useState(0);
  const requests = useRef(createLatestRequestTracker());

  useEffect(() => {
    const requestTracker = requests.current;
    const controller = new AbortController();
    const token = requestTracker.begin();

    // This Promise chain starts the request. `void` marks the Promise as
    // intentionally handled by then and catch instead of awaited here.
    void loadChampionsRoster(controller.signal)
      .then((payload) => {
        // A response may arrive after retry started. Only the newest token wins.
        if (!requestTracker.isCurrent(token)) return;
        // Run the next block only when this condition is true.
        if (!payload.pokemon.length) throw new Error("The legal roster was empty.");
        setRoster(payload.pokemon);
        setItems(payload.items);
        setStatus("success");
      })
      .catch((requestError: unknown) => {
        // Run the next block only when this condition is true.
        if ((requestError as Error).name === "AbortError" || !requestTracker.isCurrent(token)) return;
        setStatus("error");
        setError("The legal roster could not be loaded. You can retry without losing your team.");
      });

    // React calls cleanup before retrying the effect or unmounting the app.
    return () => {
      controller.abort();
      // Run the next block only when this condition is true.
      if (requestTracker.isCurrent(token)) requestTracker.invalidate();
    };
  }, [retryNumber]);

  const retry = useCallback(() => {
    setStatus("loading");
    setError(null);
    setRetryNumber((current) => current + 1);
  }, []);

  // Send this value back to the caller and end the function.
  return {
    roster,
    items,
    error,
    retry,
    // These Booleans are derived from existing state instead of stored separately.
    loading: status === "loading" && roster.length === 0,
    ready: roster.length > 0,
  };
}
