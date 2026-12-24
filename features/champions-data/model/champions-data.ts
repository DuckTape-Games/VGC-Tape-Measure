/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/model/champions-data.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * Typed access to the checked-in Pokémon Showdown Champions snapshot.
 * Maps provide fast name and ID lookups for server routes and validation.
 */
// This import brings values from another module into this file.
import snapshot from "@/data/champions-reg-mc.json";
// This import brings values from another module into this file.
import { normalizeCosmeticForms } from "@/features/champions-data/model/normalize-cosmetic-forms";

// Export a TypeScript type that documents an allowed data shape for other files.
export type ChampionsMove = (typeof snapshot.pokemon)[number]["moves"][number];
// Export a TypeScript type that documents an allowed data shape for other files.
export type ChampionsPokemon = (typeof snapshot.pokemon)[number];
// Export a TypeScript type that documents an allowed data shape for other files.
export type ChampionsItem = (typeof snapshot.items)[number];

export const CHAMPIONS_FORMAT = snapshot.format;
export const CHAMPIONS_SOURCE = snapshot.source;
// The actual snapshot commit is the revision, not a separately maintained date.
export const CHAMPIONS_REVISION = snapshot.source.commit;
export const CHAMPIONS_ITEMS = snapshot.items as ChampionsItem[];

// Declare a TypeScript-only data shape used inside this file.
type CosmeticAlias = { name: string; showdownId: string };

// Identity labels are excluded from comparison, so identical patterns collapse
// while forms with different battle properties remain separate.
const normalizedGroups = normalizeCosmeticForms(snapshot.pokemon as ChampionsPokemon[]);

export const CHAMPIONS_POKEMON = normalizedGroups
  // Use map to create a new array by transforming each entry.
  .map(({ canonical }) => canonical)
  .sort((first, second) => first.dexNumber - second.dexNumber || first.name.localeCompare(second.name));

export const CHAMPIONS_COSMETIC_ALIASES = new Map<string, CosmeticAlias[]>(
  // Use map to create a new array by transforming each entry.
  normalizedGroups.map(({ canonical, aliases }) => [canonical.showdownId, aliases]),
);

// Alias lookups preserve old cookies and Showdown imports that name a specific
// cosmetic pattern while returning the one canonical battle record everywhere.
export const CHAMPIONS_POKEMON_BY_NAME = new Map<string, ChampionsPokemon>();
export const CHAMPIONS_POKEMON_BY_ID = new Map<string, ChampionsPokemon>();
// Loop through the collection described in this for statement.
for (const { canonical, aliases } of normalizedGroups) {
  // Loop through the collection described in this for statement.
  for (const alias of aliases) {
    CHAMPIONS_POKEMON_BY_NAME.set(alias.name, canonical);
    CHAMPIONS_POKEMON_BY_ID.set(alias.showdownId, canonical);
  }
}
// Use map to create a new array by transforming each entry.
export const CHAMPIONS_ITEMS_BY_NAME = new Map(CHAMPIONS_ITEMS.map((item) => [item.name, item]));

export function showdownId(value: string) {
  // Return this value to the function that called the current function.
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}
