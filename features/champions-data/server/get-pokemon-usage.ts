/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/server/get-pokemon-usage.ts
 *
 * This code runs on the server. It can read trusted project data and call outside
 * services before returning a smaller value to an API route. React components do not
 * belong here because this layer does not draw the interface.
 */
/**
 * Loads current doubles usage for one legal Champions Pokémon.
 *
 * Legality comes from the local Showdown snapshot. Usage is optional live data
 * from Champions Battle Data. An upstream failure is not an empty result.
 */
// This import brings a function, type, or framework helper into this file.
import { CHAMPIONS_POKEMON_BY_ID, showdownId } from "@/features/champions-data/model/champions-data";
import { readUsageSource } from "@/features/champions-data/server/read-usage-source";

// Declare a TypeScript data shape used to check values before the app runs.
type BattleDataRow = {
  category: string;
  rank: number;
  name: string;
  percentage: string;
  percentage_value: number;
};

// Declare a TypeScript data shape used to check values before the app runs.
export type PokemonUsageResult = {
  season: string;
  abilities: UsageChoice[];
  items: UsageChoice[];
  moves: UsageChoice[];
};

// Declare a TypeScript data shape used to check values before the app runs.
type UsageChoice = { name: string; percentage: string; percentageValue: number };

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

export async function getPokemonUsage(id: string): Promise<PokemonUsageResult> {
    const data = await readUsageSource(id);
    const rows: BattleDataRow[] = data.rows;

    // The upstream API returns one mixed list. Keep the highest-ranked choices
    // in each category and rename snake_case fields for the browser.
    const top = (category: string, count: number): UsageChoice[] => rows
      // Use filter to keep only array entries that pass this test.
      .filter((row) => row.category.toLowerCase() === category)
      .sort((first, second) => first.rank - second.rank)
      .slice(0, count)
      // Use map to transform each array entry into a new array entry.
      .map(({ name, percentage, percentage_value }) => ({
        name,
        percentage,
        percentageValue: percentage_value,
      }));

    // Send this value back to the caller and end the function.
    return {
      season: data.season ?? "Current",
      abilities: top("ability", 2),
      items: top("item", 3),
      moves: top("move", 4),
    };
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

export function normalizeLegalPokemonId(value: string): string | null {
  const id = showdownId(value);
  // Send this value back to the caller and end the function.
  return id ? CHAMPIONS_POKEMON_BY_ID.get(id)?.showdownId ?? null : null;
}
