/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-builder/model/team-state.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * The single state transition function for all six user-team slots.
 *
 * Keeping add, edit, remove, restore, and import changes here makes it easy to
 * see every operation that can modify the team and to test them without React.
 */
// This type-only import gives TypeScript names for checking, but adds no runtime code.
import type { TeamPokemon } from "@/shared/pokemon/model/types";

// `Array<X>` means a list whose entries must match X. The union `| null` lets an
// entry contain either a Pokémon object or an intentionally empty slot.
export type TeamSlots = Array<TeamPokemon | null>;
// Editable choices are separate from catalog identity, stats, and load status.
export type TeamEdits = Partial<Pick<TeamPokemon, "ability" | "item" | "moves" | "sp" | "alignment">>;

/** A hydration started before an import/edit cannot later restore old drafts. */
export function canApplyRestore(startedAt: number, currentGeneration: number, active: boolean, alreadyReady: boolean) {
  return active && !alreadyReady && startedAt === currentGeneration;
}

// This is a discriminated union. Every action has a `type` label, and that label
// tells TypeScript which additional properties exist. It also lists every legal
// way the application can change the user team in one visible place.
export type TeamAction =
  | { type: "replace"; team: TeamSlots }
  | { type: "set-slot"; index: number; pokemon: TeamPokemon | null }
  | { type: "edit-slot"; index: number; updates: TeamEdits }
  | { type: "remove-slot"; index: number };

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

export function updateTeamState(team: TeamSlots, action: TeamAction): TeamSlots {
  // Never edit the original array. Returning a new array gives React a changed
  // reference, which tells React that it may need to render again.
  if (action.type === "replace") {
    // `?? null` uses null when an imported array has no entry at this index.
    return Array.from({ length: 6 }, (_, index) => action.team[index] ?? null);
  }

  // Guard clauses end the function early when an input is invalid.
  if (action.index < 0 || action.index >= 6) return team;

  // map creates a new array. Unchanged slots return their old object. Only the
  // selected index receives a new value.
  return team.map((pokemon, index) => {
    // Check this condition and run the following block only when it is true.
    if (index !== action.index) return pokemon;
    // Check this condition and run the following block only when it is true.
    if (action.type === "set-slot") return action.pokemon;
    // Check this condition and run the following block only when it is true.
    if (action.type === "remove-slot") return null;
    // Object spread copies every old field, then overwrites only fields supplied
    // by updates. The original Pokémon object remains unchanged.
    return pokemon ? { ...pokemon, ...action.updates } : pokemon;
  });
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

export function createEmptyTeam(): TeamSlots {
  // Array.from creates six entries. The callback returns null for each entry.
  return Array.from({ length: 6 }, () => null);
}
