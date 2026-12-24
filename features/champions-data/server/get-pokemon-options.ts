/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/server/get-pokemon-options.ts
 *
 * This code runs on the server. It can read trusted project data and call outside
 * services before returning a smaller value to an API route. React components do not
 * belong here because this layer does not draw the interface.
 */
/**
 * Returns the full editable data for one legal roster entry.
 *
 * The initial roster response is intentionally small. The browser calls this
 * function through its API route only after a user selects a Pokémon.
 */
// This import brings a function, type, or framework helper into this file.
import { CHAMPIONS_POKEMON_BY_NAME, CHAMPIONS_REVISION } from "@/features/champions-data/model/champions-data";

export function getPokemonOptions(name: string, dexNumber: number) {
  const pokemon = CHAMPIONS_POKEMON_BY_NAME.get(name);
  // Run the next block only when this condition is true.
  if (!pokemon || pokemon.dexNumber !== dexNumber) return null;

  // Send this value back to the caller and end the function.
  return {
    abilities: Object.values(pokemon.abilities),
    moves: pokemon.moves,
    stats: pokemon.stats,
    megaForms: pokemon.megaForms,
    showdownId: pokemon.showdownId,
    dexNumber: pokemon.dexNumber,
    catalogRevision: CHAMPIONS_REVISION,
  };
}
