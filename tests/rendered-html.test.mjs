/*
 * ABSOLUTE BEGINNER GUIDE
 * File: tests/rendered-html.test.mjs
 *
 * This is automated test code. A test prepares data, performs an action, and checks
 * the result. expect or assert fails when the actual value differs from the required
 * value, which warns us when a later edit breaks behavior.
 */
/** Smoke test proving the built Worker can render the application's HTML entry point. */
// Import the testing, server, or utility values used below.
import assert from "node:assert/strict";
// Import the testing, server, or utility values used below.
import test from "node:test";

// The built Worker must preserve this metadata so the Sites preview can identify development output.
const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

// Smoke-tests the real compiled Worker instead of a mocked page component.
test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(response.status, 200);
  // Assert the expected result. The test fails if this condition is not met.
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  // Assert the expected result. The test fails if this condition is not met.
  assert.match(await response.text(), developmentPreviewMeta);
});
