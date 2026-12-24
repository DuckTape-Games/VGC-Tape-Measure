/*
 * ABSOLUTE BEGINNER GUIDE
 * File: tests/cosmetic-forms.test.mjs
 *
 * This is automated test code. A test prepares data, performs an action, and checks
 * the result. expect or assert fails when the actual value differs from the required
 * value, which warns us when a later edit breaks behavior.
 */
/** Integration tests proving cosmetic normalization reaches every public catalog API. */
// Import the testing, server, or utility values used below.
import assert from "node:assert/strict";
// Import the testing, server, or utility values used below.
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("cosmetic-forms-test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

const environment = {
  ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
};
const executionContext = { waitUntil() {}, passThroughOnException() {} };

// Register one automated test and give it a description of required behavior.
test("the roster exposes one canonical entry with its cosmetic aliases", async () => {
  const response = await worker.fetch(
    new Request("http://localhost/api/champions-roster", { headers: { accept: "application/json" } }),
    environment,
    executionContext,
  );
  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(response.status, 200);
  const data = await response.json();

  // Keep only the array entries that pass this callback.
  const vivillon = data.pokemon.filter((pokemon) => pokemon.name.startsWith("Vivillon"));
  // Keep only the array entries that pass this callback.
  const alcremie = data.pokemon.filter((pokemon) => pokemon.name.startsWith("Alcremie"));
  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(vivillon.length, 1);
  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(alcremie.length, 1);
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(vivillon[0].aliases.includes("Vivillon-Fancy"));
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(alcremie[0].aliases.includes("Alcremie-Rainbow-Swirl"));
  assert.equal(vivillon[0].catalogRevision, data.revision);
});

// Register one automated test and give it a description of required behavior.
test("a cosmetic alias loads the canonical options record", async () => {
  const response = await worker.fetch(
    new Request("http://localhost/api/pokemon-options?name=Vivillon-Fancy&dex=666"),
    environment,
    executionContext,
  );
  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(response.status, 200);
  const data = await response.json();
  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(data.showdownId, "vivillon");
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(data.moves.some((move) => move.name === "Protect"));
});

test("options API refuses a mismatched revision or canonical species identity", async () => {
  const stale = await worker.fetch(new Request("http://localhost/api/pokemon-options?name=Vivillon&dex=666&catalog=older-commit"), environment, executionContext);
  assert.equal(stale.status, 409);
  assert.equal(stale.headers.get("cache-control"), "no-store");
  const wrongSpecies = await worker.fetch(new Request("http://localhost/api/pokemon-options?name=Vivillon&dex=666&id=alcremie"), environment, executionContext);
  assert.equal(wrongSpecies.status, 409);
});
