/**
 * Lint rules for project code and the small set of generated UI primitives.
 * Linting catches common React, TypeScript, and accessibility mistakes.
 */
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["shared/ui/primitives/**/*.{ts,tsx}"],
    rules: {
      // These files are vendored verbatim from shadcn@4.17.0. Keep the
      // registry source intact while applying the stricter rules to Site code.
      "@typescript-eslint/no-unused-vars": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: ["app/_components/**/*.{ts,tsx}", "features/**/*.{ts,tsx}", "shared/pokemon/**/*.{ts,tsx}"],
    rules: {
      // Pokémon art comes from runtime API URLs and form-specific Showdown
      // fallbacks, so a fixed next/image domain list cannot describe it safely.
      "@next/next/no-img-element": "off",
    },
  },
]);

export default eslintConfig;
