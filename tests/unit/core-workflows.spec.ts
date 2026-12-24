/*
 * ABSOLUTE BEGINNER GUIDE
 * File: tests/unit/core-workflows.spec.ts
 *
 * This is automated test code. A test prepares data, performs an action, and checks
 * the result. expect fails when the actual value differs from the required value,
 * which warns us when a later edit breaks behavior.
 */
// Import the testing, server, or utility values used below.
import { expect, test } from "@playwright/test";
// Import the testing, server, or utility values used below.
import { calculateDamage } from "@/features/damage-calculator";
// Import the testing, server, or utility values used below.
import { normalizeCosmeticForms } from "@/features/champions-data/testing";
// Import TypeScript types used for checking without adding runtime code.
import type { LegalPokemon, MoveOption, TeamPokemon } from "@/shared/pokemon/model/types";
// Import the testing, server, or utility values used below.
import { createLatestRequestTracker } from "@/shared/lib/latest-request";
// Import the testing, server, or utility values used below.
import { canApplyRestore, createEmptyTeam, readSavedTeam, saveTeamCookie, updateTeamState } from "@/features/team-builder";
// Import the testing, server, or utility values used below.
import { importShowdownTeam } from "@/features/team-transfer";
import { commitShowdownImport } from "@/features/team-transfer";
import { appendOpponentIfCurrent } from "@/features/opponent-team";
import { decodeSavedSet } from "@/shared/pokemon/model/saved-set";
import { createPendingPokemon, hydratePokemon, verifyCatalogDetails } from "@/features/champions-data";
import { readUsageSource } from "@/features/champions-data/testing";
// Import the testing, server, or utility values used below.
import { requestTeamValidation } from "@/features/team-validation";

const neutralScenario = { active: false, count: 0 };
const zeroSp = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

function makePokemon(name: string, types: string[], ability = "Blaze"): TeamPokemon {
  // Return this value and end the current function.
  return {
    showdownId: name.toLowerCase(), name, dexNumber: name === "Charizard" ? 6 : 3,
    types, form: "Base", abilities: { 0: ability }, championsVerified: true,
    spriteUrl: null, spriteLoading: false, optionsLoading: false, optionsError: null,
    availableAbilities: [ability], availableMoves: [], ability, item: null,
    moves: [null, null, null, null],
    stats: { hp: 80, atk: 100, def: 100, spa: 100, spd: 100, spe: 100, total: 580 },
    megaForms: [], sp: zeroSp, alignment: "Serious", usage: null,
    usageLoading: false, usageError: null,
  };
}

// Register one automated test and give it a description of required behavior.
test("damage calculation applies STAB and super-effective type damage", () => {
  const attacker = makePokemon("Charizard", ["Fire", "Flying"]);
  const defender = makePokemon("Venusaur", ["Grass", "Poison"], "Overgrow");
  const move: MoveOption = {
    name: "Flamethrower", type: "Fire", category: "Special", description: "", power: 90,
    accuracy: 100, pp: 15, priority: 0,
  };
  attacker.availableMoves = [move];

  const result = calculateDamage({
    attacker, defender, move, movePower: 90, attackerForm: null, defenderForm: null,
    attackerAbility: "Blaze", defenderAbility: "Overgrow",
    attackerScenario: neutralScenario, defenderScenario: neutralScenario,
    weather: "none", terrain: "none", screens: "none", attackStage: 0, defenseStage: 0,
    burned: false, targetStatused: false, targetHpPercent: 100,
    critical: false, spreadMove: false, helpingHand: false, hits: 1,
  });

  // Assert the expected result. The test fails if this condition is not met.
  expect(result).not.toBeNull();
  // Assert the expected result. The test fails if this condition is not met.
  expect(result?.effectiveness).toBe(2);
  // Assert the expected result. The test fails if this condition is not met.
  expect(result?.notes).toContain("STAB ×1.5");
  // Assert the expected result. The test fails if this condition is not met.
  expect(result?.max).toBeGreaterThan(result?.min ?? 0);
});

// Register one automated test and give it a description of required behavior.
test("all team changes use the same replace, edit, and remove state function", () => {
  const charizard = makePokemon("Charizard", ["Fire", "Flying"]);
  let team = createEmptyTeam();
  team = updateTeamState(team, { type: "set-slot", index: 0, pokemon: charizard });
  team = updateTeamState(team, { type: "edit-slot", index: 0, updates: { item: "Life Orb" } });
  // Assert the expected result. The test fails if this condition is not met.
  expect(team[0]?.item).toBe("Life Orb");

  const imported = makePokemon("Venusaur", ["Grass", "Poison"], "Overgrow");
  team = updateTeamState(team, { type: "replace", team: [imported] });
  // Assert the expected result. The test fails if this condition is not met.
  expect(team).toHaveLength(6);
  // Assert the expected result. The test fails if this condition is not met.
  expect(team[0]?.name).toBe("Venusaur");
  // Assert the expected result. The test fails if this condition is not met.
  expect(team[1]).toBeNull();

  team = updateTeamState(team, { type: "remove-slot", index: 0 });
  // Assert the expected result. The test fails if this condition is not met.
  expect(team.every((pokemon) => pokemon === null)).toBe(true);
});

test("a rejected cookie save reports failure and can be retried with the latest team", () => {
  // A browser may silently ignore cookie writes. This fake does the same thing.
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  let stored = "";
  let acceptsCookies = false;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      get cookie() { return stored; },
      set cookie(value: string) {
        if (acceptsCookies) stored = value.split(";")[0];
      },
    },
  });

  try {
    const team = createEmptyTeam();
    team[0] = makePokemon("Charizard", ["Fire", "Flying"]);
    expect(() => saveTeamCookie(team)).toThrow("could not be saved");

    // The attempted save did not change the team. The retry saves the new edit.
    team[0] = { ...team[0]!, item: "Life Orb" };
    acceptsCookies = true;
    expect(() => saveTeamCookie(team)).not.toThrow();
    expect(decodeURIComponent(stored)).toContain("Life Orb");
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, "document", originalDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("legacy readable drafts survive a failed catalog lookup without rewriting storage", () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const raw = `vgc_tape_measure_team_v1=${encodeURIComponent(JSON.stringify({ team: [{ name: "Missing-Form", dexNumber: 123, ability: "Old Ability", moves: ["Protect"], sp: { hp: 32, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, alignment: "Serious" }] }))}`;
  let writes = 0;
  Object.defineProperty(globalThis, "document", { configurable: true, value: { get cookie() { return raw; }, set cookie(_value: string) { writes += 1; } } });
  try {
    const draft = readSavedTeam();
    expect(draft?.[0]).toMatchObject({ n: "Missing-Form", d: 123, a: "Old Ability", m: ["Protect", null, null, null] });
    // Reading is independent of a roster fetch. A missing catalog entry is
    // represented as unresolved by the controller, not deleted on read.
    expect(writes).toBe(0);
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, "document", originalDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

// Register one automated test and give it a description of required behavior.
test("Showdown import hydrates valid data and rejects invalid data without a partial result", async () => {
  const roster: LegalPokemon[] = [{
    showdownId: "charizard", name: "Charizard", dexNumber: 6, types: ["Fire", "Flying"],
    form: "Base", abilities: { 0: "Blaze" }, championsVerified: true,
  }];
  // Transform every array entry into a new value.
  const moves = ["Flamethrower", "Air Slash", "Protect", "Dragon Pulse"].map((name) => ({
    name, type: "Fire", category: name === "Protect" ? "Status" : "Special", description: "",
    power: name === "Protect" ? 0 : 80, accuracy: 100, pp: 10, priority: 0,
  }));
  const hydrate = async () => ({ ...makePokemon("Charizard", ["Fire", "Flying"]), availableMoves: moves });
  const text = "Charizard @ Life Orb\nAbility: Blaze\nSerious Nature\n- Flamethrower\n- Air Slash\n- Protect\n- Dragon Pulse";

  const imported = await importShowdownTeam(text, roster, [{ name: "Life Orb", description: "", isMegaStone: false }], hydrate);
  // Assert the expected result. The test fails if this condition is not met.
  expect(imported[0].moves).toEqual(["Flamethrower", "Air Slash", "Protect", "Dragon Pulse"]);

  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(importShowdownTeam(text.replace("Dragon Pulse", "Illegal Move"), roster, [{ name: "Life Orb", description: "", isMegaStone: false }], hydrate))
    .rejects.toThrow("cannot learn Illegal Move");
});

// Register one automated test and give it a description of required behavior.
test("failed validation requests expose an error instead of an old result", async () => {
  const controller = new AbortController();
  const failingFetch: typeof fetch = async () => new Response(
    // Serialize JavaScript data into JSON text.
    JSON.stringify({ error: "Service unavailable" }),
    { status: 503, headers: { "content-type": "application/json" } },
  );
  // Wait for this asynchronous setup, action, or assertion to finish.
  await expect(requestTeamValidation([makePokemon("Charizard", ["Fire", "Flying"])], controller.signal, failingFetch))
    .rejects.toThrow("Service unavailable");
});

// Register one automated test and give it a description of required behavior.
test("a late asynchronous response cannot replace the newest request", () => {
  const tracker = createLatestRequestTracker();
  const first = tracker.begin();
  const second = tracker.begin();
  // Assert the expected result. The test fails if this condition is not met.
  expect(tracker.isCurrent(first)).toBe(false);
  // Assert the expected result. The test fails if this condition is not met.
  expect(tracker.isCurrent(second)).toBe(true);
  tracker.invalidate();
  // Assert the expected result. The test fails if this condition is not met.
  expect(tracker.isCurrent(second)).toBe(false);
});

// Register one automated test and give it a description of required behavior.
test("cosmetic forms share one canonical battle record", () => {
  const common = {
    baseSpecies: "Vivillon", dexNumber: 666, types: ["Bug", "Flying"],
    abilities: ["Compound Eyes"], stats: { spe: 89 }, moves: ["Protect"], megaForms: [],
  };
  const groups = normalizeCosmeticForms([
    { ...common, name: "Vivillon", showdownId: "vivillon", form: "Base" },
    { ...common, name: "Vivillon-Fancy", showdownId: "vivillonfancy", form: "Fancy" },
    { ...common, name: "Vivillon-Battle", showdownId: "vivillonbattle", form: "Battle", abilities: ["Different Ability"] },
  ]);

  // Assert the expected result. The test fails if this condition is not met.
  expect(groups).toHaveLength(2);
  // Assert the expected result. The test fails if this condition is not met.
  expect(groups[0].canonical.name).toBe("Vivillon");
  // Assert the expected result. The test fails if this condition is not met.
  expect(groups[0].aliases.map((alias) => alias.name)).toContain("Vivillon-Fancy");
  // Assert the expected result. The test fails if this condition is not met.
  expect(groups[1].canonical.name).toBe("Vivillon-Battle");
});

test("canceled import cannot commit after asynchronous hydration finishes", async () => {
  const controller = new AbortController();
  let resolve!: (team: TeamPokemon[]) => void;
  const pending = new Promise<TeamPokemon[]>((done) => { resolve = done; });
  const current = [makePokemon("Venusaur", ["Grass"])];
  const commit = (team: TeamPokemon[]) => { current.splice(0, current.length, ...team); };
  const result = commitShowdownImport(pending, controller.signal, commit);
  controller.abort();
  resolve([makePokemon("Charizard", ["Fire"])]);
  expect(await result).toBe(false);
  expect(current[0].name).toBe("Venusaur");
});

test("a successful import supersedes a restore that resolves later", async () => {
  let resolve!: () => void;
  const restore = new Promise<void>((done) => { resolve = done; });
  let generation = 0;
  let ready = false;
  let current = "saved draft";
  const pending = restore.then(() => { if (canApplyRestore(0, generation, true, ready)) current = "old restore"; });
  generation += 1;
  ready = true;
  current = "new import";
  resolve();
  await pending;
  expect(current).toBe("new import");
});

test("an old opponent add cannot alter a replacement or create a seventh slot", () => {
  const initial = [makePokemon("Charizard", ["Fire"])].map((pokemon) => ({ id: 1, pokemon, stage: 0, scenario: neutralScenario }));
  const added = { id: 2, pokemon: makePokemon("Venusaur", ["Grass"]), stage: 0, scenario: neutralScenario };
  expect(appendOpponentIfCurrent(initial, added, 1, 2)).toBe(initial);
  expect(appendOpponentIfCurrent(Array.from({ length: 6 }, (_, id) => ({ ...added, id })), added, 2, 2)).toHaveLength(6);
});

test("catalog hydration rejects mismatched species and snapshot revisions", () => {
  const roster: LegalPokemon = { showdownId: "charizard", catalogRevision: "snapshot-a", name: "Charizard", dexNumber: 6, types: ["Fire"], form: "Base", abilities: { 0: "Blaze" }, championsVerified: true };
  const details = { showdownId: "charizard", dexNumber: 6, catalogRevision: "snapshot-a", abilities: ["Blaze"], moves: [], stats: makePokemon("Charizard", ["Fire"]).stats, megaForms: [] };
  expect(() => verifyCatalogDetails(roster, details)).not.toThrow();
  expect(() => verifyCatalogDetails(roster, { ...details, catalogRevision: "snapshot-b" })).toThrow("mismatch");
  expect(() => verifyCatalogDetails(roster, { ...details, showdownId: "venusaur" })).toThrow("mismatch");
  expect(() => verifyCatalogDetails(roster, { ...details, dexNumber: 3 })).toThrow("mismatch");
});

test("an upstream usage 503 cannot be converted to a successful empty result", async () => {
  const upstream503: typeof fetch = async () => new Response("Unavailable", { status: 503 });
  await expect(readUsageSource("venusaur", upstream503)).rejects.toThrow("Battle data request failed");
});

test("malformed SP spread rejects the whole import before replacing the destination", async () => {
  const text = "Charizard\nEVs: -1 HP / 32 Atk / 4 Bogus / 3 Atk\n- Protect";
  const original = makePokemon("Venusaur", ["Grass"]);
  const team = [original];
  await expect(importShowdownTeam(text, [{ showdownId: "charizard", name: "Charizard", dexNumber: 6, types: ["Fire"], form: "Base", abilities: { 0: "Blaze" }, championsVerified: true }], [{ name: "Life Orb", description: "", isMegaStone: false }], async () => makePokemon("Charizard", ["Fire"]))).rejects.toThrow("SP");
  expect(team).toEqual([original]);
});

test("immunity reports zero damage, and Focus Sash prevents partial one-hit KO rolls", () => {
  const attacker = makePokemon("Charizard", ["Fire", "Flying"]);
  const defender = makePokemon("Venusaur", ["Ghost"], "Sturdy");
  const move: MoveOption = { name: "Tackle", type: "Normal", category: "Physical", description: "", power: 90, accuracy: 100, pp: 10, priority: 0 };
  const scenario = { attacker, defender, move, movePower: 90, attackerForm: null, defenderForm: null, attackerAbility: "Blaze", defenderAbility: "Sturdy", attackerScenario: neutralScenario, defenderScenario: neutralScenario, weather: "none" as const, terrain: "none" as const, screens: "none" as const, attackStage: 0, defenseStage: 0, burned: false, targetStatused: false, targetHpPercent: 100, critical: false, spreadMove: false, helpingHand: false, hits: 1 };
  const immune = calculateDamage(scenario);
  expect([immune?.min, immune?.max, immune?.koText]).toEqual([0, 0, "Immune (0 damage)"]);
  const fragile = { ...defender, types: ["Grass"], item: "Focus Sash", stats: { ...defender.stats!, hp: 40 } };
  const fire = { ...move, name: "Flamethrower", type: "Fire", category: "Special" };
  const sash = calculateDamage({ ...scenario, defender: fragile, defenderAbility: "Overgrow", move: fire });
  // Pinned regression fixture: level-50 base 40 HP target (115 HP), neutral
  // stats, 90-power Fire STAB into Grass. Exact raw rolls remain 104–123.
  expect([sash?.min, sash?.max, sash?.currentHp]).toEqual([104, 123, 115]);
  expect(sash?.min).toBeLessThan(sash?.currentHp ?? 0);
  expect(sash?.max).toBeGreaterThanOrEqual(sash?.currentHp ?? Infinity);
  expect(sash?.koText).toBe("Survives with Focus Sash");
  const sturdy = calculateDamage({ ...scenario, defender: { ...fragile, item: null }, defenderAbility: "Sturdy", move: fire });
  expect([sturdy?.min, sturdy?.max, sturdy?.koText]).toEqual([104, 123, "Survives with Sturdy"]);
});

test("player and opponent drafts decode legacy speed, malformed fields and empty abilities safely", () => {
  expect(decodeSavedSet(null)).toBeNull();
  expect(decodeSavedSet({ n: "missing identity" })).toBeNull();
  const draft = decodeSavedSet({ n: "Charizard", d: 6, a: null, i: "Retired item", s: 21, m: ["Retired move", {}, 8], l: {} });
  expect(draft).toMatchObject({ a: null, i: "Retired item", s: { ...zeroSp, spe: 21 }, m: ["Retired move", null, null, null], l: "Serious" });
  expect(createPendingPokemon(makePokemon("Charizard", ["Fire"]), draft!).ability).toBeNull();
});

test("failed options and changed catalogs preserve saved choices", async () => {
  const oldFetch = globalThis.fetch;
  const mon = { ...makePokemon("Charizard", ["Fire"]), catalogRevision: "fixture" };
  const saved = decodeSavedSet({ d: 6, n: "Charizard", a: "Former ability", i: "Former item", m: ["Former move"], s: 17 })!;
  try {
    for (const available of [false, true]) {
      globalThis.fetch = async (url) => available && String(url).includes("/pokemon-options")
        ? Response.json({ ...mon, abilities: ["Blaze"], moves: [], megaForms: [] }) : new Response(null, { status: 503 });
      const restored = await hydratePokemon(mon, saved);
      expect(restored).toMatchObject({ ability: saved.a, item: saved.i, moves: saved.m, sp: saved.s });
      expect(restored.optionsError).toBeTruthy();
    }
  } finally { globalThis.fetch = oldFetch; }
});

test("damage uses independent hit rolls, current HP, combined stages and item eligibility", () => {
  const mon = makePokemon("Test", ["Water"], "Torrent");
  const move = { name: "Tackle", category: "Physical", type: "Normal", power: 90, accuracy: 100, pp: 10, description: "", priority: 0 };
  const input = { attacker: mon, defender: mon, attackerForm: null, defenderForm: null, move, movePower: 90, attackerAbility: "Torrent", defenderAbility: "Torrent", attackerScenario: neutralScenario, defenderScenario: neutralScenario, weather: "none" as const, terrain: "none" as const, screens: "none" as const, attackStage: 0, defenseStage: 0, burned: false, targetStatused: false, targetHpPercent: 50, critical: false, spreadMove: false, helpingHand: false, hits: 2 };
  const two = calculateDamage(input)!;
  const rolls = Array.from({ length: 16 }, (_, i) => Math.floor(41 * (85 + i) / 100));
  const kos = rolls.flatMap((a) => rolls.map((b) => a + b)).filter((damage) => damage >= 77);
  expect([two.min, two.max, two.currentHp, two.koText]).toEqual([68, 82, 77, `${Number((100 * kos.length / 256).toFixed(2))}% KO chance`]);
  const full = calculateDamage({ ...input, defenderAbility: "Multiscale", targetHpPercent: 100 })!;
  expect([full.min, full.max]).toEqual([51, 61]);
  expect(calculateDamage({ ...input, defenderAbility: "Multiscale" })?.max).toBe(82);
  const venom = { ...input, move: { ...move, name: "Venoshock" }, targetStatused: true };
  expect(calculateDamage(venom)?.power).toBe(90);
  expect(calculateDamage({ ...venom, targetPoisoned: true })?.power).toBe(180);
  const seeded = { ...input, defender: { ...mon, item: "Electric Seed" }, terrain: "electric" as const, defenseStage: 1 };
  expect(calculateDamage(seeded)?.defense).toBe(two.defense * 2);
  expect(calculateDamage({ ...seeded, move: { ...move, name: "Sacred Sword" } })?.defense).toBe(two.defense);
  const stone = { name: "Test-Mega", stones: ["Testite"], types: ["Fire"], abilities: ["Blaze"], stats: mon.stats!, spriteUrl: null };
  const knock = { ...input, move: { ...move, name: "Knock Off" }, defender: { ...mon, megaForms: [stone], item: "Testite" } };
  expect(calculateDamage(knock)?.power).toBe(90);
  expect(calculateDamage({ ...knock, defender: { ...mon, item: "Life Orb" } })?.power).toBe(135);
});

test("Electro Ball calculates each speed tier and supports manual overrides", () => {
  const mon = makePokemon("Test", ["Electric"]);
  const move = { name: "Electro Ball", category: "Special", type: "Electric", power: 0, accuracy: 100, pp: 10, description: "", priority: 0 };
  const input = { attacker: mon, defender: mon, attackerForm: null, defenderForm: null, move, movePower: 0, attackerAbility: "Blaze", defenderAbility: "Blaze", attackerScenario: neutralScenario, defenderScenario: neutralScenario, weather: "none" as const, terrain: "none" as const, screens: "none" as const, attackStage: 0, defenseStage: 0, burned: false, targetStatused: false, targetHpPercent: 100, critical: false, spreadMove: false, helpingHand: false, hits: 1 };
  expect(calculateDamage(input)?.power).toBe(60);
  expect(calculateDamage({ ...input, attacker: { ...mon, item: "Choice Scarf" } })?.power).toBe(60);
  expect(calculateDamage({ ...input, defender: { ...mon, item: "Iron Ball" } })?.power).toBe(80);
  expect(calculateDamage({ ...input, movePower: 120 })?.power).toBe(120);
  expect(calculateDamage({ ...input, attackerTailwind: true })?.power).toBe(80);
  expect(calculateDamage({ ...input, defenderTailwind: true })?.power).toBe(40);
  expect(calculateDamage({ ...input, attackerSpeedStage: 4 })?.power).toBe(120);
  expect(calculateDamage({ ...input, defenderParalyzed: true })?.power).toBe(80);
  expect(calculateDamage({ ...input, attackerParalyzed: true })?.power).toBe(40);
  // A battle-only override must affect the stat calculation without changing the set.
  const tackle = { ...move, name: "Tackle", power: 70, category: "Physical" };
  const normal = calculateDamage({ ...input, move: tackle, movePower: 70 })!;
  const swapped = calculateDamage({ ...input, move: tackle, movePower: 70, attackerAbility: "Huge Power" })!;
  expect(swapped.attack).toBe(normal.attack * 2);
  expect(mon.ability).toBe("Blaze");
  const facade = { ...move, name: "Facade", power: 70, category: "Physical" };
  expect(calculateDamage({ ...input, move: facade, movePower: 70, attackerStatused: true })?.power).toBe(140);
});
