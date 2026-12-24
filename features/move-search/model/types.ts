/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/move-search/model/types.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/** Data shapes returned by `/api/move-search` and rendered by the move-search screen. */
// Declare a TypeScript shape or restricted set of values.
export type MoveSearchPokemon = {
  showdownId: string;
  // Mega forms keep their own identity but use the pre-Mega form's legal moves.
  learnsetId?: string;
  name: string;
  dexNumber: number;
  types: string[];
};

// Declare a TypeScript shape or restricted set of values.
export type MoveSearchEntry = {
  id: string;
  name: string;
  type: string;
  category: string;
  description: string;
  power: number;
  accuracy: number | null;
  pp: number;
  priority: number;
  pokemon: MoveSearchPokemon[];
};

// Declare a TypeScript shape or restricted set of values.
export type MoveSearchResponse = {
  format: string;
  abilities: { name: string; pokemon: MoveSearchPokemon[] }[];
  moves: MoveSearchEntry[];
};
