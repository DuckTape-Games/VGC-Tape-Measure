/*
 * ABSOLUTE BEGINNER GUIDE
 * File: build/sites-vite-plugin.ts
 *
 * This is build tooling, not React UI. Vite calls the exported plugin while creating
 * the production files. It copies required hosting metadata into the final output.
 */
/**
 * Small Vite plugin that copies Sites deployment metadata into `dist`.
 * The hosting service reads this file after the normal application build.
 */
// This imports behavior or data defined in another module.
import { access, cp, mkdir, rm } from "node:fs/promises";
// This imports behavior or data defined in another module.
import { resolve } from "node:path";
// This imports only TypeScript descriptions, so it adds no browser code.
import type { Plugin } from "vite";

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

// Copies deployment metadata into the final build output.
export function sites(): Plugin {
  let root = process.cwd();

  // Finish this function and give this value to its caller.
  return {
    name: "sites",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    async closeBundle() {
      const outputDirectory = resolve(root, "dist", ".openai");
      const hostingConfig = resolve(root, ".openai", "hosting.json");

      // Pause this async function until the Promise settles.
      await rm(outputDirectory, { recursive: true, force: true });
      // Pause this async function until the Promise settles.
      await mkdir(outputDirectory, { recursive: true });

      // Check this rule and enter the block only when it is true.
      if (await exists(hostingConfig)) {
        // Pause this async function until the Promise settles.
        await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));
      }
    },
  };
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

// Checks optional Sites files without hiding real filesystem failures.
async function exists(path: string): Promise<boolean> {
  try {
    // Pause this async function until the Promise settles.
    await access(path);
    // Finish this function and give this value to its caller.
    return true;
  } catch (error) {
    // Check this rule and enter the block only when it is true.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      // Finish this function and give this value to its caller.
      return false;
    }
    throw error;
  }
}
