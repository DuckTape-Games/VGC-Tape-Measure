/*
 * ABSOLUTE BEGINNER GUIDE
 * File: tests/move-search.test.mjs
 *
 * This is automated test code. A test prepares data, performs an action, and checks
 * the result. expect or assert fails when the actual value differs from the required
 * value, which warns us when a later edit breaks behavior.
 */
/** Integration test for the built move-search API route. */
// Import the testing, server, or utility values used below.
import assert from "node:assert/strict";
// Import the testing, server, or utility values used below.
import test from "node:test";
import { commonLearners } from "../features/move-search/testing.ts";

test("one through four filters require every move and distinguish forms", () => {
  const entry = (...ids) => ({ pokemon: ids.map((showdownId) => ({ showdownId })) });
  const filters = [entry("base", "form", "b", "c"), entry("form", "b", "c"), entry("form", "c"), entry("form")];
  assert.deepEqual(commonLearners([]), []);
  for (let count = 1; count <= 4; count++) {
    assert.deepEqual(commonLearners(filters.slice(0, count)), filters[count - 1].pokemon);
  }
  assert.deepEqual(commonLearners([filters[3], entry("base")]), []);
});

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("move-search-test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

// Register one automated test and give it a description of required behavior.
test("returns a move-first Regulation M-D learnset index", async () => {
  const response = await worker.fetch(
    new Request("http://localhost/api/move-search", { headers: { accept: "application/json" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );

  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(response.status, 200);
  const data = await response.json();
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(data.moves.length >= 500);

  const protect = data.moves.find((move) => move.name === "Protect");
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(protect);
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(protect.pokemon.some((pokemon) => pokemon.name === "Venusaur"));
  const overgrow = data.abilities.find((ability) => ability.name === "Overgrow");
  assert.ok(commonLearners([overgrow]).some((pokemon) => pokemon.name === "Venusaur"));
  const combined = commonLearners([protect], overgrow);
  assert.ok(combined.some((pokemon) => pokemon.name === "Venusaur"));
  assert.ok(!combined.some((pokemon) => pokemon.name === "Charizard"));
  const drought = data.abilities.find((ability) => ability.name === "Drought");
  for (const moves of [[], [protect]]) {
    const forms = commonLearners(moves, drought).filter((mon) => mon.dexNumber === 6);
    assert.deepEqual(forms.map((mon) => mon.showdownId), ["charizardmegay"]);
  }
  assert.ok(!commonLearners([data.moves.find((move) => move.name === "Frenzy Plant")], drought)
    .some((mon) => mon.showdownId === "charizardmegay"));
});
