/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-transfer/index.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public API for Showdown import and export. */
// Re-export these approved values through the feature's public API.
export { TeamTransferController } from "./components/team-transfer-controller";
// Re-export these approved values through the feature's public API.
export { exportShowdownTeam } from "./model/showdown-team-text";
// Re-export these approved values through the feature's public API.
export { importShowdownTeam, commitShowdownImport } from "./services/import-showdown-team";

