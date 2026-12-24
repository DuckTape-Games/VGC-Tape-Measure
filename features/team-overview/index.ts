/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-overview/index.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public API for the team-overview slice. */
// Re-export these approved values through the feature's public API.
export { TeamOverviewController } from "./components/team-overview-controller";

