/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/move-search/server.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public server API for the move-search slice. */
// Re-export approved values through this feature's public boundary.
export { buildAbilityIndex, buildMoveIndex } from "./model/build-move-index";

