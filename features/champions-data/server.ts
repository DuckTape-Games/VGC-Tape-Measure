/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/server.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public server API for roster, legality, artwork, options, and usage data. */
// Re-export every named export from the referenced internal module.
export * from "./model/champions-data";
// Re-export approved values through this feature's public boundary.
export { getChampionsRoster } from "./server/get-champions-roster";
// Re-export approved values through this feature's public boundary.
export { getPokemonArt } from "./server/get-pokemon-art";
// Re-export approved values through this feature's public boundary.
export { getPokemonOptions } from "./server/get-pokemon-options";
// Re-export approved values through this feature's public boundary.
export { getPokemonUsage, normalizeLegalPokemonId } from "./server/get-pokemon-usage";

