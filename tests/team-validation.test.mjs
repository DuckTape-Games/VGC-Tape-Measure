/*
 * ABSOLUTE BEGINNER GUIDE
 * File: tests/team-validation.test.mjs
 *
 * This is automated test code. A test prepares data, performs an action, and checks
 * the result. expect or assert fails when the actual value differs from the required
 * value, which warns us when a later edit breaks behavior.
 */
/** Integration tests for the built Regulation M-D validation route. */
// Import the testing, server, or utility values used below.
import assert from "node:assert/strict";
// Import the testing, server, or utility values used below.
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("team-validation-test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

const environment = {
  ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
};
const executionContext = { waitUntil() {}, passThroughOnException() {} };

// Register one automated test and give it a description of required behavior.
test("rejects a team that does not contain six Pokémon", async () => {
  const response = await worker.fetch(
    new Request("http://localhost/api/team-validation", {
      method: "POST",
      headers: { "content-type": "application/json" },
      // Serialize JavaScript data into JSON text.
      body: JSON.stringify({ team: [] }),
    }),
    environment,
    executionContext,
  );

  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(response.status, 200);
  const data = await response.json();
  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(data.valid, false);
  // Assert the expected result. The test fails if this condition is not met.
  assert.ok(data.errors.some((error) => error.includes("requires 6 Pokémon")));
});

// Register one automated test and give it a description of required behavior.
test("rejects malformed request bodies before running team rules", async () => {
  const response = await worker.fetch(
    new Request("http://localhost/api/team-validation", {
      method: "POST",
      headers: { "content-type": "application/json" },
      // Serialize JavaScript data into JSON text.
      body: JSON.stringify({ wrongField: [] }),
    }),
    environment,
    executionContext,
  );

  // Assert the expected result. The test fails if this condition is not met.
  assert.equal(response.status, 400);
  // Assert the expected result. The test fails if this condition is not met.
  const data = await response.json();
  assert.equal(data.error, "Invalid team");
  assert.deepEqual(data.issues[0], { code: "request_shape", slot: null, message: "Invalid team array." });
});

test("rejects malformed nested moves, unknown SP keys, and fractional SP with slot issues", async () => {
  const badSet = { name: "Venusaur", ability: "Overgrow", item: null, moves: ["Protect", 42], sp: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, bogus: 1 } };
  const response = await worker.fetch(new Request("http://localhost/api/team-validation", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ team: [badSet] }),
  }), environment, executionContext);
  assert.equal(response.status, 400);
  assert.deepEqual((await response.json()).issues[0].slot, 0);
  const fractional = { ...badSet, moves: ["Protect"], sp: { hp: 1.5, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } };
  const next = await worker.fetch(new Request("http://localhost/api/team-validation", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ team: [fractional] }),
  }), environment, executionContext);
  assert.equal(next.status, 400);
  assert.equal((await next.json()).issues[0].code, "set_shape");
});
