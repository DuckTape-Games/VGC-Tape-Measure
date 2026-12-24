import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";

test("architecture check blocks relative deep imports, testing APIs, and server paths from the browser", async () => {
  const fixture = await mkdtemp(join(tmpdir(), "vgc-architecture-"));
  const files = {
    "features/one/index.ts": 'export { publicValue } from "./model/public";',
    "features/one/testing.ts": "export const testOnly = 1;",
    "features/one/server.ts": "export const serverOnly = 1;",
    "features/one/model/public.ts": "export const publicValue = 1;",
    "features/two/index.ts": "export const other = 1;",
    "features/two/components/view.tsx": ['"use client";', 'im' + 'port { publicValue } from "../../one/model/public";', 'im' + 'port { testOnly } from "@/features/one/testing";', 'im' + 'port { serverOnly } from "@/features/one/server";'].join("\n"),
    "app/page.tsx": "export const page = 1;",
    "shared/index.ts": 'export { common } from "./cycle";',
    "shared/cycle.ts": 'export { common } from "./index";',
    "tests/sample.ts": "export const sample = 1;",
  };
  try {
    for (const [path, text] of Object.entries(files)) {
      const full = join(fixture, path);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, text);
    }
    const script = resolve("scripts/check-architecture.mjs");
    assert.throws(() => execFileSync(process.execPath, [script, fixture], { encoding: "utf8", stdio: "pipe" }), (error) => {
      const report = String(error.stderr);
      return report.includes("Circular import") && report.includes("public entry point") && report.includes("testing entry point") && report.includes("browser graph reaches server-only");
    });
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
