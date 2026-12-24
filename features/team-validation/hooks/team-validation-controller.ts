/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-validation/hooks/team-validation-controller.ts
 *
 * This is a custom React hook. It groups state and side effects for one workflow.
 * useState remembers values. useEffect runs synchronization work after rendering.
 * The returned object gives a component both current data and actions it can call.
 */
// This tells the framework that hooks and browser APIs in this file run on the client.
"use client";

/** Owns debounced team validation, stale-response protection, and retry state. */
// This imports behavior or data defined in another module.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// This imports only TypeScript descriptions, so it adds no browser code.
import type { TeamPokemon } from "@/shared/pokemon/model/types";
// This imports behavior or data defined in another module.
import { createLatestRequestTracker } from "@/shared/lib/latest-request";
// This imports only TypeScript descriptions, so it adds no browser code.
import type { TeamValidationResult } from "@/features/team-validation/model/validate-team";
// This imports behavior or data defined in another module.
import { requestTeamValidation, validationRequestBody } from "@/features/team-validation/services/request-team-validation";

// Declare a TypeScript shape or restricted set of values.
export type ValidationStatus = "idle" | "pending" | "success" | "error";

export function useTeamValidationController(team: Array<TeamPokemon | null>, enabled: boolean) {
  // The object type inside useState documents every field that validation state
  // must contain. `TeamValidationResult | null` means a result may not exist yet.
  const [requestState, setRequestState] = useState<{
    teamKey: string;
    status: ValidationStatus;
    result: TeamValidationResult | null;
    error: string | null;
  }>({ teamKey: "[]", status: "idle", result: null, error: null });
  // Remember the current retry number while this screen is open; setRetryNumber updates it and redraws the screen.
  const [retryNumber, setRetryNumber] = useState(0);

  // The tracker gives each request a token. Only the newest token may update state.
  const requests = useRef(createLatestRequestTracker());
  // Keep only array entries for which this callback returns true.
  const teamCount = team.filter(Boolean).length;

  // JSON.stringify turns the current editable choices into one comparison string.
  // A different string means the visible team changed.
  const teamKey = useMemo(() => JSON.stringify(validationRequestBody(team)), [team]);

  // Run this synchronization effect after React commits a render.
  useEffect(() => {
    // Clearing first guarantees the previous team's success cannot remain on
    // screen while the current team waits, fails, or retries.
    const requestTracker = requests.current;
    requestTracker.invalidate();

    // Check this rule and enter the block only when it is true.
    if (!enabled || teamCount === 0) return;

    // AbortController lets cleanup ask fetch to stop when the team changes.
    const controller = new AbortController();
    const token = requestTracker.begin();

    // setTimeout creates a 250 ms debounce. Rapid edits cancel the old timer, so
    // the app waits for the user to pause before sending another request.
    const timeout = window.setTimeout(() => {
      void requestTeamValidation(team, controller.signal)
        // then runs when the Promise succeeds.
        .then((validation) => {
          // Check this rule and enter the block only when it is true.
          if (!requestTracker.isCurrent(token)) return;
          setRequestState({ teamKey, status: "success", result: validation, error: null });
        })
        // catch runs when the Promise rejects. Abort is expected during cleanup,
        // so it is ignored instead of being displayed as a connection error.
        .catch((requestError: unknown) => {
          // Check this rule and enter the block only when it is true.
          if ((requestError as Error).name === "AbortError" || !requestTracker.isCurrent(token)) return;
          setRequestState({
            teamKey,
            status: "error",
            result: null,
            error: "The team could not be validated. Check your connection and retry.",
          });
        });
    }, 250);

    // This cleanup runs whenever a dependency changes or the component unmounts.
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
      // Check this rule and enter the block only when it is true.
      if (requestTracker.isCurrent(token)) requestTracker.invalidate();
    };
  }, [enabled, retryNumber, team, teamCount, teamKey]);

  // Memoize this callback until one of its listed dependencies changes.
  const retry = useCallback(() => {
    setRequestState({ teamKey, status: "pending", result: null, error: null });
    // Passing a function to the setter guarantees this uses the latest number.
    setRetryNumber((current) => current + 1);
  }, [teamKey]);

  // If state belongs to an older team, expose a fresh pending state immediately.
  // This prevents an old green "legal" result from describing the new team.
  const currentState = enabled && requestState.teamKey === teamKey
    ? requestState
    : {
        teamKey,
        status: enabled && teamCount > 0 ? "pending" as const : "idle" as const,
        result: null,
        error: null,
      };

  // Finish this function and give this value to its caller.
  return { status: currentState.status, result: currentState.result, error: currentState.error, retry };
}
