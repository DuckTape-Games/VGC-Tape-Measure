/*
 * ABSOLUTE BEGINNER GUIDE
 * File: tests/e2e/team-workflows.spec.ts
 *
 * This is automated test code. A test prepares data, performs an action, and checks
 * the result. expect or assert fails when the actual value differs from the required
 * value, which warns us when a later edit breaks behavior.
 */
// Import the testing, server, or utility values used below.
import { expect, test, type Page } from "@playwright/test";

const rosterPayload = {
  revision: "fixture-commit",
  pokemon: [{
    showdownId: "charizard", catalogRevision: "fixture-commit", name: "Charizard", dexNumber: 6, types: ["Fire", "Flying"],
    form: "Base", abilities: { 0: "Blaze" }, championsVerified: true,
  }],
  items: [{ name: "Life Orb", description: "Boosts damage.", isMegaStone: false }],
};

const optionsPayload = {
  showdownId: "charizard", dexNumber: 6, catalogRevision: "fixture-commit",
  abilities: ["Blaze"],
  // Transform every array entry into a new value.
  moves: ["Protect", "Flamethrower", "Air Slash", "Dragon Pulse"].map((name) => ({
    name, type: name === "Air Slash" ? "Flying" : name === "Dragon Pulse" ? "Dragon" : "Fire",
    category: name === "Protect" ? "Status" : "Special", description: `${name} description`,
    power: name === "Protect" ? 0 : 80, accuracy: 100, pp: 10, priority: 0,
  })),
  stats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100, total: 534 },
  megaForms: [],
};

async function mockPokemonServices(page: Page) {
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/pokemon-art**", (route) => route.fulfill({ json: { spriteUrl: null } }));
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/pokemon-options**", (route) => route.fulfill({ json: optionsPayload }));
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/champions-usage**", (route) => route.fulfill({ json: { season: "test", abilities: [], items: [], moves: [] } }));
}

test("calculator additions and Overview removals use the same opponent team", async ({ page }) => {
  await page.route("**/api/champions-roster**", (route) => route.fulfill({ json: rosterPayload }));
  await mockPokemonServices(page);
  await page.goto("/");
  // A player Pokémon is required to open a matchup.
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.getByRole("textbox", { name: "Pokémon Showdown team text" }).fill("Charizard\nAbility: Blaze\n- Protect");
  await page.getByRole("button", { name: "Import team" }).click();
  await expect(page.getByRole("heading", { name: "Charizard" })).toBeVisible();
  await page.getByRole("tab", { name: "Damage Calculator" }).click();
  await page.getByRole("combobox", { name: "Add to opponent team" }).fill("Charizard");
  await page.getByRole("option", { name: "Charizard" }).click();
  await expect(page.getByRole("combobox", { name: "Opposing Pokémon" })).toBeVisible();
  await page.getByRole("tab", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Remove opposing Charizard" }).click();
  await page.getByRole("tab", { name: "Damage Calculator" }).click();
  await expect(page.getByRole("combobox", { name: "Opposing Pokémon" })).toHaveCount(0);
});

test("canceling an in-flight import leaves the destination team unchanged", async ({ page }) => {
  await page.route("**/api/champions-roster**", (route) => route.fulfill({ json: rosterPayload }));
  let releaseOptions!: () => void;
  const delayedOptions = new Promise<void>((resolve) => { releaseOptions = resolve; });
  let optionsRequested!: () => void;
  const started = new Promise<void>((resolve) => { optionsRequested = resolve; });
  await page.route("**/api/pokemon-options**", async (route) => {
    optionsRequested();
    await delayedOptions;
    await route.fulfill({ json: optionsPayload });
  });
  await page.route("**/api/pokemon-art**", (route) => route.fulfill({ json: { spriteUrl: null } }));
  await page.route("**/api/champions-usage**", (route) => route.fulfill({ json: { season: "test", abilities: [], items: [], moves: [] } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.getByRole("textbox", { name: "Pokémon Showdown team text" }).fill("Charizard @ Life Orb\nAbility: Blaze\n- Protect");
  await page.getByRole("button", { name: "Import team" }).click();
  await started;
  await page.getByRole("button", { name: "Cancel" }).click();
  releaseOptions();
  await expect(page.getByRole("heading", { name: "Build your six" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Team slots" }).getByRole("heading", { name: "Charizard" })).toHaveCount(0);
});

test("a blocked team save warns the user and retry saves the current team", async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie")!;
    (window as Window & { allowTeamSave?: boolean }).allowTeamSave = false;
    Object.defineProperty(Document.prototype, "cookie", {
      configurable: true,
      get() { return nativeCookie.get!.call(this); },
      set(value: string) {
        if ((window as Window & { allowTeamSave?: boolean }).allowTeamSave) nativeCookie.set!.call(this, value);
      },
    });
  });
  await page.route("**/api/champions-roster**", (route) => route.fulfill({ json: rosterPayload }));
  await mockPokemonServices(page);
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("could not be saved");

  await page.getByRole("combobox", { name: "Search legal Pokémon" }).fill("Charizard");
  await page.getByRole("option", { name: /Charizard/ }).click();
  await expect(page.getByRole("region", { name: "Team slots" }).getByText("Charizard")).toBeVisible();
  await page.evaluate(() => { (window as Window & { allowTeamSave?: boolean }).allowTeamSave = true; });
  await page.getByRole("button", { name: "Retry saving" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Team slots" }).getByText("Charizard")).toBeVisible();
});

// Register one automated test and give it a description of required behavior.
test("a failed roster request can retry without a page refresh", async ({ page }) => {
  let rosterRequests = 0;
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/champions-roster**", (route) => {
    rosterRequests += 1;
    // Return this value and end the current function.
    return rosterRequests === 1
      ? route.fulfill({ status: 503, json: { error: "Unavailable" } })
      : route.fulfill({ json: rosterPayload });
  });
  // Wait for this asynchronous setup, action, or assertion to finish.
  await mockPokemonServices(page);

  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.goto("/");
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByText(/legal roster could not be loaded/i)).toBeVisible();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.getByRole("button", { name: /retry roster/i }).click();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByRole("combobox", { name: "Search legal Pokémon" })).toBeEnabled();
  // Assert the expected result. The test fails if this condition is not met.
  expect(rosterRequests).toBe(2);
});

// Register one automated test and give it a description of required behavior.
test("editing the team keeps validation tied to the newest request", async ({ page }) => {
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/champions-roster**", (route) => route.fulfill({ json: rosterPayload }));
  // Wait for this asynchronous setup, action, or assertion to finish.
  await mockPokemonServices(page);
  let validationRequests = 0;
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/team-validation", async (route) => {
    validationRequests += 1;
    // Run the next block only when this condition is true.
    if (validationRequests === 1) {
      // Wait for this asynchronous setup, action, or assertion to finish.
      await new Promise((resolve) => setTimeout(resolve, 900));
      // Return this value and end the current function.
      return route.fulfill({ json: { valid: true, format: { name: "Regulation M-D" }, revision: "fixture-commit", errors: [], issues: [] } });
    }
    // Return this value and end the current function.
    return route.fulfill({ status: 503, json: { error: "Unavailable" } });
  });

  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.goto("/");
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.getByRole("button", { name: "Import" }).click();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.getByRole("textbox", { name: "Pokémon Showdown team text" }).fill(
    "Charizard @ Life Orb\nAbility: Blaze\nSerious Nature\n- Protect\n- Air Slash\n- Dragon Pulse",
  );
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.getByRole("button", { name: "Import team" }).click();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByRole("heading", { name: "Charizard" })).toBeVisible();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect.poll(() => validationRequests).toBe(1);

  const firstMove = page.getByRole("combobox", { name: "Move 1" });
  // Wait for this asynchronous setup, action, or assertion to finish.
  await firstMove.fill("Flamethrower");
  // Wait for this asynchronous setup, action, or assertion to finish.
  await firstMove.press("ArrowDown");
  // Wait for this asynchronous setup, action, or assertion to finish.
  await firstMove.press("Enter");

  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByRole("heading", { name: "Validation unavailable" })).toBeVisible();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByRole("button", { name: /retry validation/i })).toBeVisible();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.waitForTimeout(1_000);
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByRole("heading", { name: "Regulation M-D legal" })).toHaveCount(0);
  // Assert the expected result. The test fails if this condition is not met.
  expect(validationRequests).toBeGreaterThanOrEqual(2);
});

// Register one automated test and give it a description of required behavior.
test("the main workflow remains keyboard accessible at a phone width", async ({ page }) => {
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/champions-roster**", (route) => route.fulfill({ json: rosterPayload }));
  // Wait for this asynchronous setup, action, or assertion to finish.
  await mockPokemonServices(page);
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.route("**/api/team-validation", (route) => route.fulfill({ json: { valid: false, format: { name: "Regulation M-D" }, revision: "fixture-commit", errors: [], issues: [] } }));
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.setViewportSize({ width: 390, height: 844 });
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.goto("/");

  const importButton = page.getByRole("button", { name: "Import" });
  // Wait for this asynchronous setup, action, or assertion to finish.
  await importButton.focus();
  // Wait for this asynchronous setup, action, or assertion to finish.
  await page.keyboard.press("Enter");
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(page.getByRole("dialog", { name: "Import Showdown team" })).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  // Assert the expected result. The test fails if this condition is not met.
  expect(hasHorizontalOverflow).toBe(false);
});
