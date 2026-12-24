/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-transfer/services/import-showdown-team.ts
 *
 * This service coordinates non-visual work such as API calls, parsing, and validation.
 * An async function returns a Promise, meaning its result will be available later.
 * await pauses this function until that Promise succeeds or throws an error.
 */
/**
 * Turns pasted Showdown text into fully loaded, legal app team members.
 *
 * The text parser handles syntax. This service handles meaning: it matches each
 * name to the roster, loads the full Pokémon data, and verifies every imported
 * choice before returning anything. If one set is invalid, the whole import is
 * rejected so the current team is never partly replaced.
 */
// This import brings values from another module into this file.
import { STAT_ALIGNMENTS, type ItemOption, type LegalPokemon, type TeamPokemon } from "@/shared/pokemon/model/types";
// This import brings values from another module into this file.
import { parseShowdownTeam } from "@/features/team-transfer/model/showdown-team-text";
import { checkSetChoices } from "@/features/team-validation";

// This function type lets the importer receive hydration as an input. Tests can
// provide a small fake function instead of making real network requests.
type HydratePokemon = (pokemon: LegalPokemon) => Promise<TeamPokemon>;

/** A closed dialog cannot commit the result of an already-running import. */
export async function commitShowdownImport(pending: Promise<TeamPokemon[]>, signal: AbortSignal, commit: (team: TeamPokemon[]) => void): Promise<boolean> {
  const loaded = await pending;
  if (signal.aborted) return false;
  commit(loaded);
  return true;
}

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

export async function importShowdownTeam(
  text: string,
  roster: LegalPokemon[],
  items: ItemOption[],
  hydrate: HydratePokemon,
): Promise<TeamPokemon[]> {
  // Empty arrays have length 0, and `!0` is true.
  if (!roster.length || !items.length) {
    // Stop this operation and report a specific error to the caller.
    throw new Error("The Regulation M-D catalog is still loading.");
  }

  const parsed = parseShowdownTeam(text);

  // map creates one async validation task per pasted set. Promise.all returns only
  // after every task succeeds. If one throws, no partial team is returned.
  return Promise.all(parsed.map(async (set, slot) => {
    // Showdown IDs remove spaces and punctuation, which also handles names such
    // as Farfetch'd and form labels consistently.
    const speciesId = normalizedId(set.species);
    // Use find to return the first entry that passes the test.
    const option = roster.find((pokemon) => (
      pokemon.showdownId === speciesId
      || normalizedId(pokemon.name) === speciesId
      || pokemon.aliases?.some((alias) => normalizedId(alias) === speciesId)
    ));
    // throw immediately rejects the surrounding Promise with a useful message.
    if (!option) throw new Error(`${set.species} is not legal in Regulation M-D.`);

    // Wait for this Promise to finish before continuing this async function.
    const pokemon = await hydrate(option);
    // Check this condition and run the following block only when it is true.
    if (pokemon.optionsError || !pokemon.stats) throw new Error(`Could not load ${set.species}.`);

    const ability = set.ability ?? pokemon.availableAbilities[0] ?? null;

    // Start with no item. Assign a legal item only after every item check passes.
    let item: string | null = null;
    // Check this condition and run the following block only when it is true.
    if (set.item) {
      // Use find to return the first entry that passes the test.
      const itemOption = items.find((candidate) => candidate.name === set.item);
      // Check this condition and run the following block only when it is true.
      if (!itemOption) throw new Error(`${set.item} is not a legal Regulation M-D held item.`);

      // A legal Mega Stone must also belong to this specific Pokémon.
      const validStones = new Set(pokemon.megaForms.flatMap((form) => form.stones));
      // Check this condition and run the following block only when it is true.
      if (itemOption.isMegaStone && !validStones.has(itemOption.name)) {
        // Stop this operation and report a specific error to the caller.
        throw new Error(`${itemOption.name} cannot Mega Evolve ${pokemon.name}.`);
      }
      item = itemOption.name;
    }

    // Draft imports may omit item or moves. A completed team still needs all
    // four moves and an item when the validation endpoint checks it.
    const issue = checkSetChoices({ name: pokemon.name, ability, item, moves: set.moves, sp: set.sp }, {
      abilities: pokemon.availableAbilities,
      moves: pokemon.availableMoves.map((move) => move.name),
      items: items.map((candidate) => candidate.name),
    }, slot, false)[0];
    if (issue) throw new Error(issue.message);

    // Use find to return the first entry that passes the test.
    const alignment = STAT_ALIGNMENTS.find(
      (candidate) => candidate.name.toLowerCase() === set.alignment.toLowerCase(),
    )?.name;
    // Check this condition and run the following block only when it is true.
    if (!alignment) throw new Error(`${set.alignment} is not a recognized Stat Alignment.`);


    // Return this value to the function that called the current function.
    return {
      // Spread the source object's properties into the new object.
      ...pokemon,
      ability,
      item,
      alignment,
      sp: set.sp,
      // The editor always renders four slots, even when the imported set has fewer moves.
      moves: Array.from({ length: 4 }, (_, index) => set.moves[index] ?? null),
    // satisfies checks this object against TeamPokemon without changing its value.
    } satisfies TeamPokemon;
  }));
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

function normalizedId(value: string): string {
  // The regular expression matches every character that is not a letter or digit.
  // The `g` flag means replace every match, not only the first.
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}
