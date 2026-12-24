/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/services/hydrate-pokemon.ts
 *
 * This service coordinates non-visual work such as API calls, parsing, and validation.
 * An async function returns a Promise, meaning its result will be available later.
 * await pauses this function until that Promise succeeds or throws an error.
 */
/**
 * Browser-side Pokémon data loader.
 *
 * The roster starts with small entries so the first page loads quickly. When a
 * Pokémon is selected, `hydratePokemon` combines that entry with artwork,
 * stats, legal moves, Mega forms, and optional usage suggestions. The result is
 * the complete `TeamPokemon` object used by every editor and calculator.
 */
// This type-only import gives TypeScript names for checking, but adds no runtime code.
import type {
  ItemOption,
  LegalPokemon,
  MegaForm,
  MoveOption,
  SavedTeamPokemon,
  Stats,
  TeamPokemon,
  UsageSummary,
} from "@/shared/pokemon/model/types";

// Export a TypeScript type that documents an allowed data shape for other files.
export type ChampionsRosterPayload = {
  pokemon: LegalPokemon[];
  items: ItemOption[];
  revision: string;
};

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

/** Expands one roster entry into the complete object required by the app. */
export async function hydratePokemon(
  pokemon: LegalPokemon,
  saved?: SavedTeamPokemon,
  onOptionsReady?: (pokemon: TeamPokemon) => void,
): Promise<TeamPokemon> {
  const pending = createPendingPokemon(pokemon, saved);
  if (!pokemon.catalogRevision) throw new Error("This Pokémon has no catalog revision. Retry the roster.");

  // These requests are independent, so running them together is faster than
  // waiting for artwork, then options, then usage in sequence.
  // Bound optional requests, including response body reads, to one shared deadline.
  const enrichmentDeadline = AbortSignal.timeout(4500);
  const artworkPromise = loadArtwork(pokemon.name, pokemon.dexNumber, pokemon.catalogRevision, enrichmentDeadline);
  const usagePromise = fetch(`/api/champions-usage?pokemon=${pokemon.showdownId}`, { cache: "no-store", signal: enrichmentDeadline }).catch(() => null);
  const optionsResponse = await (
    // Send an HTTP request and keep the returned Promise.
    fetch(
      `/api/pokemon-options?name=${encodeURIComponent(pokemon.name)}&dex=${pokemon.dexNumber}&id=${encodeURIComponent(pokemon.showdownId)}&catalog=${pokemon.catalogRevision}`,
      { cache: "no-store" },
    ).catch(() => null));

  // Check this condition and run the following block only when it is true.
  if (!optionsResponse?.ok) {
    // The spread makes a new object based on pending, then overwrites the fields
    // whose loading attempt has finished.
    return {
      // Spread the source object's properties into the new object.
      ...pending,
      spriteLoading: false,
      optionsLoading: false,
      optionsError: "Moves, abilities, and items could not be loaded.",
      usageLoading: false,
    };
  }

  // `as { ... }` tells TypeScript the shape expected from this trusted app route.
  const details = await optionsResponse.json() as {
    abilities: string[];
    moves: MoveOption[];
    stats: Stats | null;
    megaForms: Array<Omit<MegaForm, "spriteUrl">>;
    showdownId: string;
    dexNumber: number;
    catalogRevision: string;
  };
  verifyCatalogDetails(pokemon, details);

  const legalMoveNames = new Set(details.moves.map((move) => move.name));
  const savedChoiceUnavailable = Boolean(saved && (pending.moves.some((move) => move && !legalMoveNames.has(move)) || pending.ability && !details.abilities.includes(pending.ability)));
  const restoredMoves = pending.moves;
  const readyOptions: TeamPokemon = {
    ...pending,
    optionsLoading: false,
    availableAbilities: details.abilities,
    ability: saved ? pending.ability : details.abilities[0] ?? null,
    availableMoves: details.moves,
    moves: restoredMoves,
    stats: details.stats,
    optionsError: savedChoiceUnavailable ? "Some saved choices are not in this snapshot. Review this set before validating." : null,
    megaForms: details.megaForms.map((form) => ({ ...form, spriteUrl: null })),
  };
  onOptionsReady?.(readyOptions);

  // Each Mega form needs its own artwork request. Promise.all waits for every one.
  const megaForms = await Promise.all(details.megaForms.map(async (form) => ({
    // Spread the source object's properties into the new object.
    ...form,
    // Wait for this Promise to finish before continuing this async function.
    spriteUrl: await loadArtwork(form.name, pokemon.dexNumber, pokemon.catalogRevision!, enrichmentDeadline),
  })));
  const [spriteUrl, usageResponse] = await Promise.all([artworkPromise, usagePromise]);
  // `let` is used because these values are assigned after checking the response.
  let usage: UsageSummary | null = null;
  let usageError: string | null = null;
  // Check this condition and run the following block only when it is true.
  if (usageResponse?.ok) {
    // Try work that may fail so the catch block can handle the failure safely.
    try {
      // Wait for this Promise to finish before continuing this async function.
      usage = await usageResponse.json() as UsageSummary;
    } catch {
      usageError = "Usage data could not be read.";
    }
  } else {
    usageError = "Usage data is temporarily unavailable.";
  }

  // Return this value to the function that called the current function.
  return {
    // Spread the source object's properties into the new object.
    ...readyOptions,
    spriteUrl,
    spriteLoading: false,
    megaForms,
    usage,
    usageLoading: false,
    usageError,
  };
}

/** Loads the small roster and item list used to start the app. */
export async function loadChampionsRoster(signal: AbortSignal): Promise<ChampionsRosterPayload> {
  // fetch sends an HTTP request. The signal allows the caller to cancel it.
  const response = await fetch("/api/champions-roster", {
    signal,
    cache: "no-store",
  });
  // HTTP failures do not automatically throw, so the status must be checked.
  if (!response.ok) throw new Error("Roster request failed");
  // response.json reads JSON text and creates JavaScript arrays and objects.
  const payload = await response.json() as ChampionsRosterPayload;
  if (!payload || !Array.isArray(payload.pokemon) || !Array.isArray(payload.items) || !payload.revision || payload.pokemon.some((entry) => entry.catalogRevision !== payload.revision || !entry.showdownId)) {
    throw new Error("The roster response does not match a catalog revision.");
  }
  return payload;
}

/** Never merge one species or snapshot's options into a different roster entry. */
export function verifyCatalogDetails(pokemon: LegalPokemon, details: { showdownId: string; dexNumber: number; catalogRevision: string; abilities: string[]; moves: MoveOption[]; stats: Stats | null; megaForms: Array<Omit<MegaForm, "spriteUrl">> }) {
  if (pokemon.catalogRevision !== details.catalogRevision || pokemon.showdownId !== details.showdownId || pokemon.dexNumber !== details.dexNumber || !Array.isArray(details.abilities) || !Array.isArray(details.moves) || !Array.isArray(details.megaForms) || !details.stats) {
    throw new Error("Pokémon identity or catalog revision mismatch. Retry the roster.");
  }
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

/** Creates the immediate loading-state object shown before all API calls finish. */
export function createPendingPokemon(pokemon: LegalPokemon, saved?: SavedTeamPokemon): TeamPokemon {
  // Object.values changes the numbered ability object into a simple array.
  const abilities = Object.values(pokemon.abilities);
  // Return this value to the function that called the current function.
  return {
    // Spread copies all fields from the small roster entry first.
    ...pokemon,
    spriteUrl: null,
    spriteLoading: true,
    optionsLoading: true,
    optionsError: null,
    availableAbilities: abilities,
    availableMoves: [],
    // Prefer a saved choice, then the first legal choice, then null.
    ability: saved ? saved.a : abilities[0] ?? null,
    item: saved?.i ?? null,
    moves: saved?.m?.slice(0, 4) ?? [null, null, null, null],
    stats: null,
    megaForms: [],
    sp: saved?.s ?? { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    alignment: saved?.l ?? "Serious",
    usage: null,
    usageLoading: true,
    usageError: null,
  };
}

/** Uses the app route so every caller shares the same special-form naming rules. */
async function loadArtwork(name: string, dexNumber: number, revision: string, signal: AbortSignal): Promise<string | null> {
  // Try work that may fail so the catch block can handle the failure safely.
  try {
    // encodeURIComponent makes names safe to place inside a URL query string.
    const response = await fetch(
      `/api/pokemon-art?name=${encodeURIComponent(name)}&dex=${dexNumber}&catalog=${revision}`, { signal },
    );
    // Check this condition and run the following block only when it is true.
    if (!response.ok) return null;
    // Return this value to the function that called the current function.
    return (await response.json() as { spriteUrl: string | null }).spriteUrl;
  } catch {
    // Artwork is optional. A network failure returns null instead of failing the
    // entire Pokémon load.
    return null;
  }
}
