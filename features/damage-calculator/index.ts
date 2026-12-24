/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/damage-calculator/index.ts
 *
 * This is a public feature entry point. Re-export statements expose approved values
 * without exposing the feature's internal folder layout. Other slices import this file
 * instead of reaching directly into components, hooks, models, or services.
 */
/** Public API for the damage-calculator slice. */
// Re-export approved values through this feature's public boundary.
export { DamageCalculatorController } from "./components/damage-calculator-controller";
// Re-export approved values through this feature's public boundary.
export { calculateDamage } from "./model/calculate-damage";

