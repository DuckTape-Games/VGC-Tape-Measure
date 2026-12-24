/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-validation/services/request-team-validation.ts
 *
 * This service coordinates non-visual work such as API calls, parsing, and validation.
 * An async function returns a Promise, meaning its result will be available later.
 * await pauses this function until that Promise succeeds or throws an error.
 */
/** Browser request boundary for the server-side Regulation M-D validator. */
// This type-only import gives TypeScript names for checking, but adds no runtime code.
import type { TeamPokemon } from "@/shared/pokemon/model/types";
// This type-only import gives TypeScript names for checking, but adds no runtime code.
import type { TeamValidationResult } from "@/features/team-validation/model/validate-team";

// Declare a TypeScript-only data shape used inside this file.
type Fetcher = typeof fetch;

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

export async function requestTeamValidation(
  team: Array<TeamPokemon | null>,
  signal: AbortSignal,
  fetcher: Fetcher = fetch,
): Promise<TeamValidationResult> {
  const revisions = new Set(team.flatMap((pokemon) => pokemon?.catalogRevision ? [pokemon.catalogRevision] : []));
  if (revisions.size > 1) throw new Error("The selected team combines catalog revisions. Reload the roster.");
  const revision = [...revisions][0];
  // Wait for this Promise to finish before continuing this async function.
  const response = await fetcher("/api/team-validation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Convert JavaScript data into JSON text for comparison, storage, or transport.
    body: JSON.stringify({ team: validationRequestBody(team), revision }),
    signal,
  });

  // Check this condition and run the following block only when it is true.
  if (!response.ok) {
    // Wait for this Promise to finish before continuing this async function.
    const body = await response.json().catch(() => null) as { error?: string } | null;
    // Stop this operation and report a specific error to the caller.
    throw new Error(body?.error || `Validation request failed with status ${response.status}.`);
  }

  // Return this value to the function that called the current function.
  const result = await response.json() as TeamValidationResult;
  if (!result || !Array.isArray(result.issues) || !Array.isArray(result.errors) || typeof result.valid !== "boolean" || (revision && result.revision !== revision)) throw new Error("Validation returned a mismatched or malformed result.");
  return result;
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

export function validationRequestBody(team: Array<TeamPokemon | null>) {
  // Return this value to the function that called the current function.
  return team
    // Use filter to create a new array containing only entries that pass the test.
    .filter((pokemon): pokemon is TeamPokemon => Boolean(pokemon))
    // Use map to create a new array by transforming each entry.
    .map((pokemon) => ({
      name: pokemon.name,
      ability: pokemon.ability,
      item: pokemon.item,
      moves: pokemon.moves,
      sp: pokemon.sp,
    }));
}
