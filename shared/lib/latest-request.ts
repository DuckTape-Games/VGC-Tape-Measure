/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/lib/latest-request.ts
 *
 * This belongs to the shared kernel. More than one feature needs it, so it stays
 * independent from every feature. Shared code can be imported by features, but shared
 * code is not allowed to import feature code.
 */
/**
 * Tracks which asynchronous request is allowed to update state.
 *
 * Aborting a fetch is useful, but an already-resolved promise can still finish
 * after a newer request. The numeric token gives hooks a second guard: only the
 * most recently started request may publish a result.
 */
export function createLatestRequestTracker() {
  let currentToken = 0;

  // Return this value to the function that called the current function.
  return {
    begin() {
      currentToken += 1;
      // Return this value to the function that called the current function.
      return currentToken;
    },
    invalidate() {
      currentToken += 1;
    },
    isCurrent(token: number) {
      // Return this value to the function that called the current function.
      return token === currentToken;
    },
  };
}
