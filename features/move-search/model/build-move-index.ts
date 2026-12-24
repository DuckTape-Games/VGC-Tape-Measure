/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/move-search/model/build-move-index.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/** Builds a move-first lookup from the snapshot's Pokémon-first learnsets. */
// This imports behavior or data defined in another module.
import { CHAMPIONS_POKEMON } from "@/features/champions-data/server";
// This imports only TypeScript descriptions, so it adds no browser code.
import type { MoveSearchEntry, MoveSearchResponse } from "@/features/move-search/model/types";

// Index selectable abilities by form, using the same ability slots as Team Builder.
export function buildAbilityIndex(): MoveSearchResponse["abilities"] {
  const index = new Map<string, MoveSearchEntry["pokemon"]>();
  function addForm(form: MoveSearchEntry["pokemon"][number], abilities: string[]) {
    for (const ability of new Set(Object.values(abilities))) {
      const members = index.get(ability) ?? [];
      if (!members.some((member) => member.showdownId === form.showdownId)) members.push(form);
      index.set(ability, members);
    }
  }
  for (const { showdownId, name, dexNumber, types, abilities, megaForms } of CHAMPIONS_POKEMON) {
    addForm({ showdownId, name, dexNumber, types }, Object.values(abilities));
    for (const mega of megaForms) {
      addForm({ showdownId: mega.id, name: mega.name, types: mega.types, dexNumber, learnsetId: showdownId }, mega.abilities);
    }
  }
  return [...index].sort(([a], [b]) => a.localeCompare(b)).map(([name, pokemon]) => ({ name, pokemon }));
}

// Converts the per-Pokémon learnsets into a move-first index for fast lookup.
export function buildMoveIndex(): MoveSearchEntry[] {
  const moveIndex = new Map<string, MoveSearchEntry>();

  // Repeat the block for each entry selected by this loop.
  for (const pokemon of CHAMPIONS_POKEMON) {
    // Repeat the block for each entry selected by this loop.
    for (const move of pokemon.moves) {
      let entry = moveIndex.get(move.id);
      // Check this rule and enter the block only when it is true.
      if (!entry) {
        entry = {
          id: move.id,
          name: move.name,
          type: move.type,
          category: move.category,
          description: move.description,
          power: move.power,
          accuracy: move.accuracy,
          pp: move.pp,
          priority: move.priority,
          pokemon: [],
        };
        moveIndex.set(move.id, entry);
      }

      entry.pokemon.push({
        showdownId: pokemon.showdownId,
        name: pokemon.name,
        dexNumber: pokemon.dexNumber,
        types: pokemon.types,
      });
    }
  }

  // Finish this function and give this value to its caller.
  return [...moveIndex.values()]
    // Transform each array entry and collect the transformed entries in a new array.
    .map((move) => ({
      // Copy the source properties into the new object.
      ...move,
      // Reorder this array using the comparison function.
      pokemon: move.pokemon.sort((first, second) => first.dexNumber - second.dexNumber || first.name.localeCompare(second.name)),
    }))
    // Reorder this array using the comparison function.
    .sort((first, second) => first.name.localeCompare(second.name));
}
