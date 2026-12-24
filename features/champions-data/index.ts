/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/index.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public browser API for the Champions data slice. */
// Re-export approved values through this feature's public boundary.
export { useChampionsRosterController } from "./hooks/champions-roster-controller";
export { hydratePokemon, createPendingPokemon, verifyCatalogDetails } from "./services/hydrate-pokemon";

