/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-builder/index.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public API for the team-builder slice. */
// Re-export these approved values through the feature's public API.
export { PokemonPicker } from "./components/pokemon-picker";
// Re-export these approved values through the feature's public API.
export { TeamSlot } from "./components/team-slot";
// Re-export these approved values through the feature's public API.
export { useTeamController } from "./hooks/team-controller";
// Re-export these approved values through the feature's public API.
export { canApplyRestore, createEmptyTeam, updateTeamState } from "./model/team-state";
// Export the persistence boundary so tests can verify blocked-cookie behavior.
export { readSavedTeam, saveTeamCookie } from "./model/team-storage";

