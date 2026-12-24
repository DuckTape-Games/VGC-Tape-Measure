/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-validation/index.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public browser API for current-team validation state. */
// Re-export these approved values through the feature's public API.
export { useTeamValidationController } from "./hooks/team-validation-controller";
// Re-export these approved values through the feature's public API.
export { requestTeamValidation } from "./services/request-team-validation";
export { checkSetChoices } from "./model/set-legality";

