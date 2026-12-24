/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/testing.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Pure helpers exposed for focused unit tests. */
// Re-export approved values through this feature's public boundary.
export { normalizeCosmeticForms } from "./model/normalize-cosmetic-forms";
export { readUsageSource } from "./server/read-usage-source";

