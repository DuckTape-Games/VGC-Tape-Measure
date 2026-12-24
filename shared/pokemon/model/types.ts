/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/pokemon/model/types.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * Shared Pokémon and battle data types.
 *
 * These definitions are the contract between API responses, team editors,
 * calculations, and browser storage. They contain no runtime logic.
 */
// `type Name = { ... }` creates a TypeScript description for an object. Every
// property without a question mark is required.
export type LegalPokemon = {
  // Showdown's machine-readable identifier, used when matching source data.
  showdownId: string;
  // Matches the Showdown commit used to produce this catalog entry.
  catalogRevision?: string;
  // Name shown in search results and used for imports and exports.
  name: string;
  // Pokédex number ties cosmetic forms to the same underlying species.
  dexNumber: number;
  // One or two type names, such as Fire and Flying.
  types: string[];
  // Form label, if this entry is not the ordinary base form.
  form: string;
  // Ability slot identifiers mapped to the displayed ability names.
  abilities: Record<string, string>;
  /** Names accepted for cosmetic variants that share this battle record. */
  // `?` makes this property optional. `string[]` means an array of text values.
  aliases?: string[];
  // Confirms this option came from the current legal Champions roster.
  championsVerified: boolean;
};

// Small choices sent in the initial catalog response.
// These smaller types describe focused pieces of data shared by several screens.
export type ItemOption = {
  // The text displayed in the item picker and exported to Showdown.
  name: string;
  // Help text explaining what the held item does.
  description: string;
  // A stone may also change which Mega form is shown.
  isMegaStone: boolean;
};

// Declare a TypeScript shape or restricted set of values.
export type MoveOption = {
  // These fields power both the move picker and the damage calculator.
  name: string;
  type: string;
  category: string;
  description: string;
  // Status moves may have zero power, while damaging moves use this base value.
  power: number;
  // Accuracy may be a number or null for moves that do not perform an accuracy check.
  accuracy: number | null;
  // PP is the normal number of uses for a move.
  pp: number;
  // Priority decides which moves act first before Speed is compared.
  priority: number;
};

// Optional popularity data from Champions Battle Data.
export type UsageEntry = {
  // Percentage is human-readable; percentageValue is numeric for sorting.
  name: string;
  percentage: string;
  percentageValue: number;
};

// Declare a TypeScript shape or restricted set of values.
export type UsageSummary = {
  // Optional popularity information is not required for team legality.
  season: string;
  abilities: UsageEntry[];
  items: UsageEntry[];
  moves: UsageEntry[];
};

// Declare a TypeScript shape or restricted set of values.
export type Stats = {
  // The six actual stats are kept separately so formulas can address each one.
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  // Total is the sum of the base stats, not a seventh battle stat.
  total: number;
};

// Declare a TypeScript shape or restricted set of values.
export type MegaForm = {
  // A Mega form can change types, abilities, stats, and artwork.
  name: string;
  types: string[];
  abilities: string[];
  stats: Stats | null;
  // A form may need more than one possible stone from the Showdown rules.
  stones: string[];
  spriteUrl: string | null;
};

// Shared stat and field names keep calculations and controls in agreement.
// A string-literal union allows only these exact pieces of text.
export type StatKey = "hp" | "atk" | "def" | "spa" | "spd" | "spe";
// Exclude creates a new union by removing hp from StatKey.
export type AlignmentStat = Exclude<StatKey, "hp">;
// Record<keys, value> describes an object with one numeric property per StatKey.
export type SpSpread = Record<StatKey, number>;
// Declare a TypeScript shape or restricted set of values.
export type Weather = "none" | "sun" | "rain" | "sand" | "snow";
// Declare a TypeScript shape or restricted set of values.
export type Terrain = "none" | "electric" | "grassy" | "psychic" | "misty";
// Declare a TypeScript shape or restricted set of values.
export type Screens = "none" | "reflect" | "light-screen" | "both" | "aurora-veil";

// Declare a TypeScript shape or restricted set of values.
export type BattleField = {
  // These settings are shared by overview and damage calculations.
  weather: Weather;
  terrain: Terrain;
  screens: Screens;
  // These switches change how the battle formulas interpret current state.
  tailwind: boolean;
  trickRoom: boolean;
  magicRoom: boolean;
  suppressAbilities: boolean;
};

// Declare a TypeScript shape or restricted set of values.
export type BattleStats = Record<StatKey, number>;
// Declare a TypeScript shape or restricted set of values.
export type AbilityScenario = { active: boolean; count: number };
// Declare a TypeScript shape or restricted set of values.
export type AbilityScenarioMap = Record<string, AbilityScenario>;
// Both union members have a kind property. Checking kind later tells TypeScript
// whether the object also contains max.
export type AbilityCondition =
  | { kind: "toggle"; label: string; detail: string }
  | { kind: "count"; label: string; detail: string; max: number };

// `as const` preserves each exact type name instead of widening every entry to string.
export const TYPE_ORDER = ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"] as const;
// typeof reads the array's type, and [number] means the type of any array entry.
export type PokemonType = typeof TYPE_ORDER[number];

// A TeamPokemon is a small LegalPokemon after the hydration service adds details.
// `LegalPokemon & { ... }` is an intersection. TeamPokemon contains every field
// from LegalPokemon plus every additional field listed below.
export type TeamPokemon = LegalPokemon & {
  // Artwork and option requests can be loading independently of each other.
  spriteUrl: string | null;
  spriteLoading: boolean;
  optionsLoading: boolean;
  // A failed option request does not discard the Pokémon already chosen.
  optionsError: string | null;
  // Legal choices are taken from the current Showdown snapshot.
  availableAbilities: string[];
  availableMoves: MoveOption[];
  // These are the user's current editable choices, not the whole legal catalog.
  ability: string | null;
  item: string | null;
  // Each of the four editor positions may hold a move name or be empty.
  moves: Array<string | null>;
  // Base stats and Mega forms feed both analysis screens.
  stats: Stats | null;
  megaForms: MegaForm[];
  // Champions SP and alignment replace standard EV and nature controls.
  sp: SpSpread;
  alignment: StatAlignment;
  // Usage is optional; its error must not block team building.
  usage: UsageSummary | null;
  usageLoading: boolean;
  usageError: string | null;
};

// A calculation needs battle choices and stats, not UI loading or usage state.
// effectiveBattleStats resolves these into level-50 effective battle stats.
export type BattlePokemon = Pick<TeamPokemon, "name" | "types" | "stats" | "sp" | "alignment" | "megaForms" | "ability" | "item">;

// Compact names are intentional because this shape is stored inside a cookie.
export type SavedTeamPokemon = {
  // Compact cookie keys: d=dex number, n=name, a=ability, i=item,
  // m=moves, s=SP, l=alignment. Artwork and fetched options are rebuilt.
  d: number;
  n: string;
  a: string | null;
  i: string | null;
  m: Array<string | null>;
  s: SpSpread;
  l: StatAlignment;
};

// These unions prevent misspelled modes from reaching import/export logic.
export type TeamSide = "user" | "opponent";
// Declare a TypeScript shape or restricted set of values.
export type TransferMode = "import" | "export";

// Champions Stat Alignments use the same boost/lower pattern as Pokémon natures.
export const STAT_ALIGNMENTS = [
  { name: "Serious", boosted: null, lowered: null },
  { name: "Lonely", boosted: "atk", lowered: "def" },
  { name: "Adamant", boosted: "atk", lowered: "spa" },
  { name: "Naughty", boosted: "atk", lowered: "spd" },
  { name: "Brave", boosted: "atk", lowered: "spe" },
  { name: "Bold", boosted: "def", lowered: "atk" },
  { name: "Impish", boosted: "def", lowered: "spa" },
  { name: "Lax", boosted: "def", lowered: "spd" },
  { name: "Relaxed", boosted: "def", lowered: "spe" },
  { name: "Modest", boosted: "spa", lowered: "atk" },
  { name: "Mild", boosted: "spa", lowered: "def" },
  { name: "Rash", boosted: "spa", lowered: "spd" },
  { name: "Quiet", boosted: "spa", lowered: "spe" },
  { name: "Calm", boosted: "spd", lowered: "atk" },
  { name: "Gentle", boosted: "spd", lowered: "def" },
  { name: "Careful", boosted: "spd", lowered: "spa" },
  { name: "Sassy", boosted: "spd", lowered: "spe" },
  { name: "Timid", boosted: "spe", lowered: "atk" },
  { name: "Hasty", boosted: "spe", lowered: "def" },
  { name: "Jolly", boosted: "spe", lowered: "spa" },
  { name: "Naive", boosted: "spe", lowered: "spd" },
] as const satisfies ReadonlyArray<{ name: string; boosted: AlignmentStat | null; lowered: AlignmentStat | null }>;

// This derives the final name union directly from the array above, so adding a
// new alignment updates both the runtime list and its TypeScript type.
export type StatAlignment = typeof STAT_ALIGNMENTS[number]["name"];
