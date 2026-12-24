/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-transfer/model/showdown-team-text.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * Converts between Pokémon Showdown's plain-text team format and app data.
 *
 * Parsing only reads the text shape. Regulation M-D legality is checked later
 * by the import service because that step needs the current Pokémon catalog.
 */
// Export a TypeScript type that documents an allowed data shape for other files.
export type ShowdownStat = "hp" | "atk" | "def" | "spa" | "spd" | "spe";

// Export a TypeScript type that documents an allowed data shape for other files.
export type ParsedShowdownSet = {
  species: string;
  item: string | null;
  ability: string | null;
  moves: string[];
  alignment: string;
  sp: Record<ShowdownStat, number>;
};

// Export a TypeScript type that documents an allowed data shape for other files.
export type ExportableShowdownSet = {
  name: string;
  item: string | null;
  ability: string | null;
  moves: Array<string | null>;
  alignment: string;
  sp: Record<ShowdownStat, number>;
};

const STAT_NAMES: Record<string, ShowdownStat> = {
  hp: "hp",
  atk: "atk",
  def: "def",
  spa: "spa",
  spatk: "spa",
  spd: "spd",
  spdef: "spd",
  spe: "spe",
  speed: "spe",
};

const EXPORT_STAT_NAMES: Record<ShowdownStat, string> = {
  hp: "HP",
  atk: "Atk",
  def: "Def",
  spa: "SpA",
  spd: "SpD",
  spe: "Spe",
};

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

export function parseShowdownTeam(text: string): ParsedShowdownSet[] {
  const normalized = text.replace(/\r/g, "").trim();
  // Reject empty pasted text now, before trying to interpret any team sets.
  if (!normalized) throw new Error("Paste a Pokémon Showdown team first.");

  // Use filter to create a new array containing only entries that pass the test.
  const blocks = normalized.split(/\n\s*\n/).filter(Boolean);
  // Showdown uses a blank line between Pokémon; the editor supports six slots.
  if (blocks.length > 6) throw new Error("A team can contain at most 6 Pokémon.");

  // Return this value to the function that called the current function.
  return blocks.map((block, index) => {
    // Each blank-line-separated block represents one Pokémon set.
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const header = lines[0] ?? "";
    const species = speciesFromHeader(header);
    // Include the position so a malformed pasted set is easy to locate.
    if (!species) throw new Error(`Set ${index + 1} has no Pokémon name.`);

    const item = header.includes(" @ ") ? header.slice(header.indexOf(" @ ") + 3).trim() || null : null;
    // Showdown labels ability on its own line; `?.` handles a missing line.
    const ability = lines.find((line) => /^Ability:/i.test(line))?.replace(/^Ability:\s*/i, "").trim() || null;
    // Missing alignment is treated as neutral, not as a parsing error.
    const natureLine = lines.find((line) => / Nature$/i.test(line));
    const alignment = natureLine?.replace(/ Nature$/i, "").trim() || "Serious";
    // Only lines beginning with a dash represent move selections.
    const moves = lines.filter((line) => line.startsWith("-")).map((line) => line.replace(/^-\s*/, "").trim()).filter(Boolean);
    const sp = emptySpread();
    // Champions calls these values SP, but accepting Showdown's EV label makes
    // normal Showdown exports directly pasteable into this app.
    const spreadLine = lines.find((line) => /^(?:EVs|SPs|Stat Points):/i.test(line));
    // A missing SP/EV line leaves all six stat points at zero.
    if (spreadLine) {
      const seen = new Set<ShowdownStat>();
      // A slash separates the entries, such as `32 HP / 32 Atk / 2 Spe`.
      for (const part of spreadLine.replace(/^(?:EVs|SPs|Stat Points):\s*/i, "").split("/")) {
        const match = part.trim().match(/^([+-]?\d+)\s+(.+)$/);
        if (!match) throw new Error(`Set ${index + 1} has an invalid SP entry: ${part.trim() || "empty entry"}.`);
        const stat = STAT_NAMES[match[2].toLowerCase().replace(/[^a-z]/g, "")];
        if (!stat) throw new Error(`Set ${index + 1} has an unknown SP stat: ${match[2]}.`);
        if (seen.has(stat)) throw new Error(`Set ${index + 1} lists ${match[2]} more than once.`);
        seen.add(stat);
        sp[stat] = Number(match[1]);
      }
    }

    // Return this value to the function that called the current function.
    return { species, item, ability, moves, alignment, sp };
  });
}

export function exportShowdownTeam(team: ExportableShowdownSet[]) {
  // Blank lines separate sets in the format expected by Pokémon Showdown.
  return team.map((pokemon) => {
    const lines = [`${pokemon.name}${pokemon.item ? ` @ ${pokemon.item}` : ""}`];
    // Omit the ability line only when the set has no selected ability.
    if (pokemon.ability) lines.push(`Ability: ${pokemon.ability}`);
    const spread = (Object.entries(pokemon.sp) as Array<[ShowdownStat, number]>)
      // Showdown only needs SP entries with a nonzero allocation.
      .filter(([, value]) => value > 0)
      // Turn `{ hp: 32 }` into `32 HP` using the display-name map.
      .map(([stat, value]) => `${value} ${EXPORT_STAT_NAMES[stat]}`)
      .join(" / ");
    // The EVs label is accepted by normal Showdown importers.
    if (spread) lines.push(`EVs: ${spread}`);
    lines.push(`${pokemon.alignment} Nature`);
    // Export configured moves only, without blank editor slots.
    for (const move of pokemon.moves) if (move) lines.push(`- ${move}`);
    // Return this value to the function that called the current function.
    return lines.join("\n");
  }).join("\n\n");
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

function emptySpread(): Record<ShowdownStat, number> {
  // Return this value to the function that called the current function.
  return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

function speciesFromHeader(header: string) {
  // Showdown headers may be "Species @ Item" or "Nickname (Species) @ Item".
  const beforeItem = header.split(" @ ")[0].trim().replace(/\s+\((?:M|F)\)$/i, "");
  const nicknameMatch = beforeItem.match(/^.+\s+\(([^()]+)\)$/);
  // Return this value to the function that called the current function.
  return nicknameMatch?.[1]?.trim() || beforeItem;
}
