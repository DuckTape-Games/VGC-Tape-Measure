/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-validation/server.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public server API for Regulation M-D validation. */
// Re-export these approved values through the feature's public API.
export { validateTeam, decodeValidationRequest, type TeamSetInput, type TeamValidationResult } from "./model/validate-team";

