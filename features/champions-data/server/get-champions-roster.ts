/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/server/get-champions-roster.ts
 *
 * This code runs on the server. It can read trusted project data and call outside
 * services before returning a smaller value to an API route. React components do not
 * belong here because this layer does not draw the interface.
 */
/**
 * Builds the public catalog sent to the browser.
 *
 * The checked-in snapshot contains more server-only legality detail than the
 * roster picker needs. This function returns the smaller initial payload. A
 * selected Pokémon's full moves and stats are loaded through pokemon-options.
 */
// This import brings a function, type, or framework helper into this file.
import {
  CHAMPIONS_FORMAT,
  CHAMPIONS_COSMETIC_ALIASES,
  CHAMPIONS_ITEMS,
  CHAMPIONS_POKEMON,
  CHAMPIONS_SOURCE,
  CHAMPIONS_REVISION,
} from "@/features/champions-data/model/champions-data";

export function getChampionsRoster() {
  // Use map to transform each array entry into a new array entry.
  const pokemon = CHAMPIONS_POKEMON.map((entry) => ({
    showdownId: entry.showdownId,
    catalogRevision: CHAMPIONS_REVISION,
    name: entry.name,
    dexNumber: entry.dexNumber,
    types: entry.types,
    form: entry.form,
    abilities: entry.abilities,
    // Use map to transform each array entry into a new array entry.
    aliases: CHAMPIONS_COSMETIC_ALIASES.get(entry.showdownId)?.map((alias) => alias.name) ?? [entry.name],
    championsVerified: true,
  }));

  // Use map to transform each array entry into a new array entry.
  const items = CHAMPIONS_ITEMS.map((item) => ({
    name: item.name,
    description: item.description,
    isMegaStone: item.isMegaStone,
  }));

  // Send this value back to the caller and end the function.
  return { pokemon, items, format: CHAMPIONS_FORMAT, source: CHAMPIONS_SOURCE, revision: CHAMPIONS_REVISION };
}
