/*
 * ABSOLUTE BEGINNER GUIDE
 * File: scripts/generate-champions-snapshot.mjs
 *
 * This is a command-line Node.js script, not React UI. It automates project
 * maintenance. process.argv holds command-line arguments, and filesystem functions
 * work with files on disk.
 */
/**
 * Generates `data/champions-reg-mc.json` from a built Pokémon Showdown checkout.
 * Run this maintenance script only when the Champions mod or format changes.
 */
// Import the testing, server, or utility values used below.
import { createRequire } from "node:module";
// Import the testing, server, or utility values used below.
import { execFileSync } from "node:child_process";
// Import the testing, server, or utility values used below.
import { mkdirSync, writeFileSync } from "node:fs";
// Import the testing, server, or utility values used below.
import { dirname, resolve } from "node:path";

const showdownRoot = resolve(process.argv[2] ?? process.env.POKEMON_SHOWDOWN_ROOT ?? "");
// Run the next block only when this condition is true.
if (!showdownRoot) throw new Error("Pass the path to a built Pokémon Showdown checkout.");

const require = createRequire(import.meta.url);
const { Dex } = require(resolve(showdownRoot, "dist/sim"));
Dex.includeFormats();

const format = Dex.formats.get("[Gen 9 Champions] VGC 2026 Reg M-D");
// Run the next block only when this condition is true.
if (!format.exists) throw new Error("The Regulation M-D format is missing from this Showdown checkout.");

const dex = Dex.mod(format.mod);
const rules = Dex.formats.getRuleTable(format);
const sourceCommit = execFileSync("git", ["-C", showdownRoot, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

// Ask Showdown's own rule table which catalog entries are legal.
const legalSpecies = dex.species.all().filter((species) => (
  species.exists && !species.isNonstandard && !rules.isBannedSpecies(species)
));
// Keep only the array entries that pass this callback.
const legalItems = dex.items.all().filter((item) => (
  item.exists && !item.isNonstandard && !rules.isBanned(`item:${item.id}`)
));
const megaTargetNames = new Set(legalItems.flatMap((item) => (
  item.megaStone ? Object.values(item.megaStone) : []
)));

function moveRecord(move) {
  // Keep only fields the browser needs instead of serializing Showdown classes.
  return {
    id: move.id,
    name: move.name,
    type: move.type,
    category: move.category,
    description: move.desc || move.shortDesc || "",
    power: move.basePower,
    accuracy: move.accuracy === true ? null : move.accuracy,
    pp: move.pp,
    priority: move.priority,
  };
}

function speciesStats(species) {
  // Store base stats plus a convenient total for future UI use.
  const stats = species.baseStats;
  // Return this value and end the current function.
  return {
    hp: stats.hp,
    atk: stats.atk,
    def: stats.def,
    spa: stats.spa,
    spd: stats.spd,
    spe: stats.spe,
    total: Object.values(stats).reduce((sum, value) => sum + value, 0),
  };
}

function legalAbilities(species) {
  // A species ability can still be banned by the selected format.
  return Object.fromEntries(Object.entries(species.abilities).filter(([, name]) => {
    const ability = dex.abilities.get(name);
    // Return this value and end the current function.
    return ability.exists && !ability.isNonstandard && !rules.isBanned(`ability:${ability.id}`);
  }));
}

function legalMoves(species) {
  // getMovePool already includes inherited and form-specific learnset entries.
  return [...dex.species.getMovePool(species.id)]
    // Transform every array entry into a new value.
    .map((id) => dex.moves.get(id))
    // Keep only the array entries that pass this callback.
    .filter((move) => move.exists && !move.isNonstandard && !rules.isBanned(`move:${move.id}`))
    // Transform every array entry into a new value.
    .map(moveRecord)
    .sort((first, second) => first.name.localeCompare(second.name));
}

// Keep only the array entries that pass this callback.
const selectableSpecies = legalSpecies.filter((species) => !species.battleOnly && !megaTargetNames.has(species.name));
// Transform every array entry into a new value.
const pokemon = selectableSpecies.map((species) => {
  // Mega forms are nested under their selectable base species in app data.
  const megaForms = legalItems.flatMap((item) => {
    // Run the next block only when this condition is true.
    if (!item.megaStone?.[species.name]) return [];
    const target = dex.species.get(item.megaStone[species.name]);
    // Run the next block only when this condition is true.
    if (!target.exists || target.isNonstandard || rules.isBannedSpecies(target)) return [];
    // Return this value and end the current function.
    return [{
      id: target.id,
      name: target.name,
      types: target.types,
      abilities: Object.values(legalAbilities(target)),
      stats: speciesStats(target),
      stones: [item.name],
    }];
  });

  // Return this value and end the current function.
  return {
    showdownId: species.id,
    name: species.name,
    baseSpecies: species.baseSpecies,
    dexNumber: species.num,
    types: species.types,
    form: species.forme || "Base",
    abilities: legalAbilities(species),
    stats: speciesStats(species),
    moves: legalMoves(species),
    megaForms,
  };
}).sort((first, second) => first.dexNumber - second.dexNumber || first.name.localeCompare(second.name));

// Transform every array entry into a new value.
const items = legalItems.map((item) => ({
  id: item.id,
  name: item.name,
  description: item.desc || item.shortDesc || "A held item legal in Pokémon Champions.",
  isMegaStone: Boolean(item.megaStone),
  megaStone: item.megaStone ?? null,
})).sort((first, second) => Number(second.isMegaStone) - Number(first.isMegaStone) || first.name.localeCompare(second.name));

const snapshot = {
  format: { id: format.id, name: format.name, mod: format.mod },
  source: {
    repository: "https://github.com/smogon/pokemon-showdown",
    commit: sourceCommit,
    generatedAt: new Date().toISOString(),
  },
  pokemon,
  items,
};

const output = resolve("data/champions-reg-mc.json");
// One-line JSON keeps the generated artifact deterministic and easy to replace.
mkdirSync(dirname(output), { recursive: true });
// Write the generated result to disk.
writeFileSync(output, `${JSON.stringify(snapshot)}\n`);
console.log(`Wrote ${pokemon.length} Pokémon and ${items.length} items to ${output}.`);
