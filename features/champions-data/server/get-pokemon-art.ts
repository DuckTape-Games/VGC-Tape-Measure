/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/champions-data/server/get-pokemon-art.ts
 *
 * This code runs on the server. It can read trusted project data and call outside
 * services before returning a smaller value to an API route. React components do not
 * belong here because this layer does not draw the interface.
 */
/**
 * Resolves artwork for a legal Pokémon or Mega form.
 *
 * PokéAPI is preferred for official artwork. Champions can contain forms that
 * PokéAPI does not know yet, so Pokémon Showdown sprites are the final fallback.
 */
// This import brings a function, type, or framework helper into this file.
import { CHAMPIONS_POKEMON } from "@/features/champions-data/model/champions-data";

// Declare a TypeScript data shape used to check values before the app runs.
type PokeApiResponse = {
  sprites?: {
    front_default?: string | null;
    other?: {
      "official-artwork"?: { front_default?: string | null };
      home?: { front_default?: string | null };
    };
  };
};

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

// Returns the best available image URL, or null when no source has the form.
export async function getPokemonArt(name: string, dexNumber: number): Promise<string | null> {
  // Repeat the next block for every matching entry.
  for (const candidate of slugCandidates(name, dexNumber)) {
    // Try work that can fail and let the catch block handle that failure.
    try {
      // Wait for this asynchronous operation to finish before using its result.
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${candidate}`, {
        headers: { Accept: "application/json" },
        cf: { cacheTtl: 86400, cacheEverything: true },
      } as RequestInit);
      // Run the next block only when this condition is true.
      if (!response.ok) continue;

      // Wait for this asynchronous operation to finish before using its result.
      const data = await response.json() as PokeApiResponse;
      const spriteUrl = data.sprites?.other?.["official-artwork"]?.front_default
        ?? data.sprites?.other?.home?.front_default
        ?? data.sprites?.front_default
        ?? null;

      // Run the next block only when this condition is true.
      if (spriteUrl) {
        // Send this value back to the caller and end the function.
        return spriteUrl;
      }
    } catch {
      continue;
    }
  }

  // Champions-only forms are not always available in PokéAPI yet. Showdown's
  // Champions mod uses these same internal IDs for its maintained sprite set.
  const matchingPokemon = CHAMPIONS_POKEMON.find((pokemon) => pokemon.name === name && pokemon.dexNumber === dexNumber);
  const matchingMega = CHAMPIONS_POKEMON.flatMap((pokemon) => pokemon.megaForms)
    // Use find to select the first array entry that passes this test.
    .find((pokemon) => pokemon.name === name);
  const showdownSpriteId = matchingPokemon?.showdownId ?? matchingMega?.id ?? null;

  // Send this value back to the caller and end the function.
  return showdownSpriteId
    ? `https://play.pokemonshowdown.com/sprites/gen5/${showdownSpriteId}.png`
    : null;
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

// Mirrors the form-name conversion used by the options route before asking PokeAPI for artwork.
function slugCandidates(name: string, dexNumber: number) {
  const cleaned = name.toLowerCase().replace(/[.'’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const candidates: string[] = [];

  // Run the next block only when this condition is true.
  if (cleaned.startsWith("mega-")) {
    const base = cleaned.slice(5);
    const match = base.match(/^(.*)-(x|y|z)$/);
    candidates.push(match ? `${match[1]}-mega-${match[2]}` : `${base}-mega`);
    // Run the next block only when this condition is true.
    if (base === "floette") candidates.push("floette-eternal-mega");
  } else if (cleaned.startsWith("alolan-")) {
    candidates.push(`${cleaned.slice(7)}-alola`);
  } else if (cleaned.startsWith("galarian-")) {
    candidates.push(`${cleaned.slice(9)}-galar`);
  } else if (cleaned.startsWith("hisuian-")) {
    candidates.push(`${cleaned.slice(8)}-hisui`);
  } else if (cleaned === "paldean-tauros") {
    candidates.push("tauros-paldea-combat-breed");
  } else {
    candidates.push(cleaned);
  }

  // A numeric fallback is safe only for a base species. On a Champions-only
  // form it would silently return the base species' artwork instead.
  if (!cleaned.startsWith("mega-") && !/(?:-mega(?:-|$)|-alola$|-galar$|-hisui$)/.test(cleaned)) {
    candidates.push(String(dexNumber));
  }
  // Send this value back to the caller and end the function.
  return [...new Set(candidates)];
}
