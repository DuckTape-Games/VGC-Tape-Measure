/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/model/normalize-cosmetic-forms.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/** Groups alternate forms only when every stored battle field is identical. */
// Export a TypeScript type that documents an allowed data shape for other files.
export type BattleFormRecord = {
  name: string;
  showdownId: string;
  baseSpecies: string;
  dexNumber: number;
  form: string;
  types: unknown;
  abilities: unknown;
  stats: unknown;
  moves: unknown;
  megaForms: unknown;
};

// Export a TypeScript type that documents an allowed data shape for other files.
export type NormalizedFormGroup<T> = {
  canonical: T;
  aliases: Array<{ name: string; showdownId: string }>;
};

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

export function normalizeCosmeticForms<T extends BattleFormRecord>(pokemon: T[]): Array<NormalizedFormGroup<T>> {
  const groups = new Map<string, T[]>();
  // Loop through the collection described in this for statement.
  for (const entry of pokemon) {
    const key = battleDataKey(entry);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  // Return this value to the function that called the current function.
  return [...groups.values()].map((group) => ({
    // Use find to return the first entry that passes the test.
    canonical: group.find((entry) => entry.name === entry.baseSpecies)
      // Use find to return the first entry that passes the test.
      ?? group.find((entry) => entry.form === "Base")
      ?? [...group].sort((first, second) => first.name.localeCompare(second.name))[0],
    // Use map to create a new array by transforming each entry.
    aliases: group.map(({ name, showdownId }) => ({ name, showdownId })),
  }));
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

function battleDataKey(pokemon: BattleFormRecord) {
  // Return this value to the function that called the current function.
  return JSON.stringify({
    baseSpecies: pokemon.baseSpecies,
    dexNumber: pokemon.dexNumber,
    types: pokemon.types,
    abilities: pokemon.abilities,
    stats: pokemon.stats,
    moves: pokemon.moves,
    megaForms: pokemon.megaForms,
  });
}
