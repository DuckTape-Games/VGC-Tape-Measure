/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/lib/utils.ts
 *
 * This belongs to the shared kernel. More than one feature needs it, so it stays
 * independent from every feature. Shared code can be imported by features, but shared
 * code is not allowed to import feature code.
 */
/** Merges conditional Tailwind class names without leaving conflicting utilities. */
// This imports behavior or data defined in another module.
import { clsx, type ClassValue } from "clsx";
// This imports behavior or data defined in another module.
import { twMerge } from "tailwind-merge";

// Safely combines conditional class names and resolves conflicting Tailwind utilities.
export function cn(...inputs: ClassValue[]): string {
  // Finish this function and give this value to its caller.
  return twMerge(clsx(inputs));
}
