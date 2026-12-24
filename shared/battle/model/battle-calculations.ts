/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/battle/model/battle-calculations.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * Shared battle math for the overview and damage calculator.
 *
 * Functions in this file receive plain values and return calculated values.
 * They do not render UI or change React state, which makes each formula easier
 * to follow and reuse. Start with `calculatedStat`, then follow calls into
 * `effectiveBattleStats` for the full field-and-ability path.
 */
// This imports only TypeScript descriptions, so it adds no browser code.
import type { AbilityCondition, AbilityScenario, AlignmentStat, BattleField, BattlePokemon, BattleStats, MegaForm, PokemonType, StatAlignment, StatKey, SpSpread, Stats, TeamPokemon } from "@/shared/pokemon/model/types";
// This imports behavior or data defined in another module.
import { STAT_ALIGNMENTS } from "@/shared/pokemon/model/types";

export const STAT_LABELS: Record<AlignmentStat, string> = {
  atk: "Atk",
  def: "Def",
  spa: "Sp. Atk",
  spd: "Sp. Def",
  spe: "Spe",
};

// The type chart is stored by attacking type, then defending type.
export const TYPE_CHART: Record<PokemonType, Partial<Record<PokemonType, number>>> = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

// Applies supported field, ability, item, and stage effects to a Pokémon's Level 50 stats.
export function effectiveBattleStats(pokemon: BattlePokemon, field: BattleField, scenario: AbilityScenario, speedStage = 0, form?: MegaForm | null, battleStage?: { stat: StatKey; amount: number; ignore?: "positive" | "negative" | "all" }, abilityOverride?: string) {
  const pre = preEffectStats(pokemon, form);
  // Check this rule and enter the block only when it is true.
  if (!pre) return { pre: null, effective: null, effects: [] as string[] };

  const activeMega = form === undefined ? activeMegaForm(pokemon) : form;
  // Transform each array entry and collect the transformed entries in a new array.
  const types = (activeMega?.types ?? pokemon.types).map((type) => type.toLowerCase());
  const ability = abilityOverride ?? activeMega?.abilities[0] ?? pokemon.ability ?? "";
  const normalizedAbility = ability.toLowerCase();
  const item = pokemon.item ?? "";
  const multipliers: BattleStats = { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 };
  const effects: string[] = [];
  const stages: BattleStats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: speedStage };
  // Check this rule and enter the block only when it is true.
  if (speedStage) effects.push(`Manual Speed stage ${speedStage > 0 ? "+" : ""}${speedStage}`);

  function apply(stat: StatKey, multiplier: number, label: string) {
    multipliers[stat] *= multiplier;
    effects.push(label);
  }

  function applyStage(stat: AlignmentStat, stages: number, label: string) {
    // Check this rule and enter the block only when it is true.
    if (!stages) return;
    addStage(stat, stages);
    effects.push(label);
  }

  function addStage(stat: StatKey, amount: number) {
    stages[stat] += amount;
  }

  // Check this rule and enter the block only when it is true.
  if (field.tailwind) apply("spe", 2, "Tailwind ×2 Speed");
  // Check this rule and enter the block only when it is true.
  if (field.weather === "sand" && types.includes("rock")) apply("spd", 1.5, "Sandstorm ×1.5 Sp. Def");
  // Check this rule and enter the block only when it is true.
  if (field.weather === "snow" && types.includes("ice")) apply("def", 1.5, "Snow ×1.5 Defense");

  // Check this rule and enter the block only when it is true.
  if (!field.suppressAbilities) {
    // Check this rule and enter the block only when it is true.
    if (["huge power", "pure power"].includes(normalizedAbility)) apply("atk", 2, `${ability} ×2 Attack`);
    // Check this rule and enter the block only when it is true.
    if (["hustle", "gorilla tactics"].includes(normalizedAbility)) apply("atk", 1.5, `${ability} ×1.5 Attack`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "fur coat") apply("def", 2, "Fur Coat ×2 Defense");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "ice scales") apply("spd", 2, "Ice Scales ×2 Sp. Def");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "chlorophyll" && field.weather === "sun") apply("spe", 2, "Chlorophyll ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "swift swim" && field.weather === "rain") apply("spe", 2, "Swift Swim ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "sand rush" && field.weather === "sand") apply("spe", 2, "Sand Rush ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "slush rush" && field.weather === "snow") apply("spe", 2, "Slush Rush ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "surge surfer" && field.terrain === "electric") apply("spe", 2, "Surge Surfer ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "solar power" && field.weather === "sun") apply("spa", 1.5, "Solar Power ×1.5 Sp. Atk");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "grass pelt" && field.terrain === "grassy") apply("def", 1.5, "Grass Pelt ×1.5 Defense");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "flower gift" && field.weather === "sun") {
      apply("atk", 1.5, "Flower Gift ×1.5 Attack");
      apply("spd", 1.5, "Flower Gift ×1.5 Sp. Def");
    }
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "orichalcum pulse" && field.weather === "sun") apply("atk", 4 / 3, "Orichalcum Pulse ×1.33 Attack");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "hadron engine" && field.terrain === "electric") apply("spa", 4 / 3, "Hadron Engine ×1.33 Sp. Atk");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "intrepid sword") apply("atk", 1.5, "Intrepid Sword +1 Attack");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "dauntless shield") apply("def", 1.5, "Dauntless Shield +1 Defense");

    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "unburden" && scenario.active) apply("spe", 2, "Unburden ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "guts" && scenario.active) apply("atk", 1.5, "Guts ×1.5 Attack");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "quick feet" && scenario.active) apply("spe", 1.5, "Quick Feet ×1.5 Speed");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "marvel scale" && scenario.active) apply("def", 1.5, "Marvel Scale ×1.5 Defense");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "anger point" && scenario.active) applyStage("atk", 6, "Anger Point: Attack +6");
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "battle bond" && scenario.active) {
      applyStage("atk", 1, "Battle Bond: Attack +1");
      applyStage("spa", 1, "Battle Bond: Sp. Atk +1");
      applyStage("spe", 1, "Battle Bond: Speed +1");
    }
    // Check this rule and enter the block only when it is true.
    if (["plus", "minus"].includes(normalizedAbility) && scenario.active) apply("spa", 1.5, `${ability} ×1.5 Sp. Atk`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "speed boost") applyStage("spe", scenario.count, `Speed Boost: Speed +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "moxie") applyStage("atk", scenario.count, `Moxie: Attack +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "stamina") applyStage("def", scenario.count, `Stamina: Defense +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "steadfast") applyStage("spe", scenario.count, `Steadfast: Speed +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "justified") applyStage("atk", scenario.count, `Justified: Attack +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "lightning rod") applyStage("spa", scenario.count, `Lightning Rod: Sp. Atk +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "motor drive") applyStage("spe", scenario.count, `Motor Drive: Speed +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "sap sipper") applyStage("atk", scenario.count, `Sap Sipper: Attack +${Math.min(6, scenario.count)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "weak armor" && scenario.count) {
      // Choose the smallest supplied value, often to enforce a maximum.
      applyStage("def", -scenario.count, `Weak Armor: Defense -${Math.min(6, scenario.count)}`);
      // Choose the smallest supplied value, often to enforce a maximum.
      applyStage("spe", scenario.count * 2, `Weak Armor: Speed +${Math.min(6, scenario.count * 2)}`);
    }
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "competitive") applyStage("spa", scenario.count * 2, `Competitive: Sp. Atk +${Math.min(6, scenario.count * 2)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "defiant") applyStage("atk", scenario.count * 2, `Defiant: Attack +${Math.min(6, scenario.count * 2)}`);
    // Check this rule and enter the block only when it is true.
    if (normalizedAbility === "berserk") applyStage("spa", scenario.count, `Berserk: Sp. Atk +${Math.min(6, scenario.count)}`);

    const paradoxActive = (normalizedAbility === "protosynthesis" && field.weather === "sun") || (normalizedAbility === "quark drive" && field.terrain === "electric") || (!field.magicRoom && item === "Booster Energy");
    // Check this rule and enter the block only when it is true.
    if (paradoxActive && ["protosynthesis", "quark drive"].includes(normalizedAbility)) {
      // Combine the array into one accumulated value.
      const highestStat = (["atk", "def", "spa", "spd", "spe"] as AlignmentStat[]).reduce((highest, stat) => pre[stat] > pre[highest] ? stat : highest, "atk");
      const multiplier = highestStat === "spe" ? 1.5 : 1.3;
      apply(highestStat, multiplier, `${ability} ×${multiplier} ${STAT_LABELS[highestStat]}`);
    }
  }

  const itemLostToUnburden = normalizedAbility === "unburden" && scenario.active;
  // Check this rule and enter the block only when it is true.
  if (!field.magicRoom && !itemLostToUnburden) {
    // Check this rule and enter the block only when it is true.
    if (item === "Choice Band") apply("atk", 1.5, "Choice Band ×1.5 Attack");
    // Check this rule and enter the block only when it is true.
    if (item === "Choice Specs") apply("spa", 1.5, "Choice Specs ×1.5 Sp. Atk");
    // Check this rule and enter the block only when it is true.
    if (item === "Choice Scarf") apply("spe", 1.5, "Choice Scarf ×1.5 Speed");
    // Check this rule and enter the block only when it is true.
    if (item === "Assault Vest") apply("spd", 1.5, "Assault Vest ×1.5 Sp. Def");
    // Check this rule and enter the block only when it is true.
    if (item === "Iron Ball") apply("spe", 0.5, "Iron Ball ×0.5 Speed");
    // Check this rule and enter the block only when it is true.
    if (item === "Light Ball" && pokemon.name === "Pikachu") {
      apply("atk", 2, "Light Ball ×2 Attack");
      apply("spa", 2, "Light Ball ×2 Sp. Atk");
    }
    // Check this rule and enter the block only when it is true.
    if (item === "Thick Club" && ["Cubone", "Marowak", "Alolan Marowak"].includes(pokemon.name)) apply("atk", 2, "Thick Club ×2 Attack");
    // Check this rule and enter the block only when it is true.
    if (item === "Quick Powder" && pokemon.name === "Ditto") apply("spe", 2, "Quick Powder ×2 Speed");
    // Check this rule and enter the block only when it is true.
    if (item === "Metal Powder" && pokemon.name === "Ditto") apply("def", 2, "Metal Powder ×2 Defense");
    // Check this rule and enter the block only when it is true.
    if (["Macho Brace", "Power Anklet", "Power Band", "Power Belt", "Power Bracer", "Power Lens", "Power Weight"].includes(item)) apply("spe", 0.5, `${item} ×0.5 Speed`);
    // Check this rule and enter the block only when it is true.
    if (item === "Room Service" && field.trickRoom) applyStage("spe", -1, "Room Service -1 Speed");
    // Check this rule and enter the block only when it is true.
    if (item === "Electric Seed" && field.terrain === "electric") applyStage("def", 1, "Electric Seed +1 Defense");
    // Check this rule and enter the block only when it is true.
    if (item === "Grassy Seed" && field.terrain === "grassy") applyStage("def", 1, "Grassy Seed +1 Defense");
    // Check this rule and enter the block only when it is true.
    if (item === "Misty Seed" && field.terrain === "misty") applyStage("spd", 1, "Misty Seed +1 Sp. Def");
    // Check this rule and enter the block only when it is true.
    if (item === "Psychic Seed" && field.terrain === "psychic") applyStage("spd", 1, "Psychic Seed +1 Sp. Def");
  }

  // Check this rule and enter the block only when it is true.
  if (field.suppressAbilities && ability) effects.push(`${ability} suppressed`);
  // Check this rule and enter the block only when it is true.
  if (field.magicRoom && item) effects.push(`${item} suppressed`);
  // Check this rule and enter the block only when it is true.
  if (itemLostToUnburden && item) effects.push(`${item} consumed or lost`);

  // Transform each array entry and collect the transformed entries in a new array.
  // Combine the manual stage with triggered stages before applying a single capped multiplier.
  if (battleStage) {
    const combined = stages[battleStage.stat] + battleStage.amount;
    const ignored = battleStage.ignore === "all" || (battleStage.ignore === "positive" && combined > 0) || (battleStage.ignore === "negative" && combined < 0);
    stages[battleStage.stat] = ignored ? 0 : combined;
  }
  const effective = Object.fromEntries((Object.keys(pre) as StatKey[]).map((stat) => [stat, Math.floor(Math.floor(pre[stat] * statStageMultiplier(stages[stat])) * multipliers[stat])])) as BattleStats;
  // Finish this function and give this value to its caller.
  return { pre, effective, effects };
}

// Champions stat formula at Level 50 with max IVs and direct SP additions.
export function calculatedStat(baseStats: Stats, spread: SpSpread, alignmentName: StatAlignment, stat: StatKey) {
  // Check this rule and enter the block only when it is true.
  if (stat === "hp") return baseStats.hp + spread.hp + 75;
  // Select the first array entry that satisfies this callback.
  const alignment = STAT_ALIGNMENTS.find((option) => option.name === alignmentName);
  const multiplier = alignment?.boosted === stat ? 1.1 : alignment?.lowered === stat ? 0.9 : 1;
  // Finish this function and give this value to its caller.
  return Math.floor((baseStats[stat] + spread[stat] + 20) * multiplier);
}

// Multiplies the type chart against both current defending types.
export function defensiveMultiplier(pokemon: TeamPokemon, attackingType: PokemonType, form?: MegaForm | null) {
  const activeMega = form === undefined ? activeMegaForm(pokemon) : form;
  const defendingTypes = activeMega?.types ?? pokemon.types;
  // Finish this function and give this value to its caller.
  return defendingTypes.reduce((multiplier, type) => {
    // Finish this function and give this value to its caller.
    return multiplier * (TYPE_CHART[attackingType][type.toLowerCase() as PokemonType] ?? 1);
  }, 1);
}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

export function alignmentLabel(name: string) {
  // Select the first array entry that satisfies this callback.
  const alignment = STAT_ALIGNMENTS.find((option) => option.name === name);
  // Check this rule and enter the block only when it is true.
  if (!alignment?.boosted || !alignment.lowered) return `${name} (neutral)`;
  // Finish this function and give this value to its caller.
  return `${name} (+${STAT_LABELS[alignment.boosted]}, -${STAT_LABELS[alignment.lowered]})`;
}

// Finds the battle form caused by the currently equipped Mega Stone.
export function activeMegaForm(pokemon: BattlePokemon) {
  // Finish this function and give this value to its caller.
  return pokemon.megaForms.find((form) => pokemon.item && form.stones.includes(pokemon.item)) ?? null;
}

// Lets Overview and the calculator preview a specific form without changing the saved item.
export function selectedMegaForm(pokemon: TeamPokemon, form: string | null | undefined) {
  // Check this rule and enter the block only when it is true.
  if (form === undefined) return activeMegaForm(pokemon);
  // Check this rule and enter the block only when it is true.
  if (!form || form === "Base") return null;
  // Finish this function and give this value to its caller.
  return pokemon.megaForms.find((option) => option.name === form) ?? null;
}

// Converts API-style lowercase type names into UI labels.
export function displayType(type: string) {
  // Finish this function and give this value to its caller.
  return type.charAt(0).toUpperCase() + type.slice(1);
}

// Gives the Overview a quick set label based on the moves currently selected.
export function roleFor(pokemon: TeamPokemon) {
  // Keep only array entries for which this callback returns true.
  const selectedMoves = pokemon.availableMoves.filter((move) => pokemon.moves.includes(move.name));
  // Keep only array entries for which this callback returns true.
  const physical = selectedMoves.filter((move) => move.category.toLowerCase() === "physical").length;
  // Keep only array entries for which this callback returns true.
  const special = selectedMoves.filter((move) => move.category.toLowerCase() === "special").length;
  // Keep only array entries for which this callback returns true.
  const status = selectedMoves.filter((move) => move.category.toLowerCase() === "status").length;

  // Check this rule and enter the block only when it is true.
  if (!selectedMoves.length) return "Set incomplete";
  // Check this rule and enter the block only when it is true.
  if (status >= 2) return "Support";
  // Check this rule and enter the block only when it is true.
  if (physical && special) return "Mixed offense";
  // Check this rule and enter the block only when it is true.
  if (physical) return "Physical offense";
  // Check this rule and enter the block only when it is true.
  if (special) return "Special offense";
  // Finish this function and give this value to its caller.
  return "Support";
}

// Calculates visible stats before items, abilities, weather, or in-battle stages.
export function preEffectStats(pokemon: BattlePokemon, form?: MegaForm | null): BattleStats | null {
  const activeMega = form === undefined ? activeMegaForm(pokemon) : form;
  const stats = activeMega?.stats ?? pokemon.stats;
  // Check this rule and enter the block only when it is true.
  if (!stats) return null;
  // Finish this function and give this value to its caller.
  return {
    hp: calculatedStat(stats, pokemon.sp, pokemon.alignment, "hp"),
    atk: calculatedStat(stats, pokemon.sp, pokemon.alignment, "atk"),
    def: calculatedStat(stats, pokemon.sp, pokemon.alignment, "def"),
    spa: calculatedStat(stats, pokemon.sp, pokemon.alignment, "spa"),
    spd: calculatedStat(stats, pokemon.sp, pokemon.alignment, "spd"),
    spe: calculatedStat(stats, pokemon.sp, pokemon.alignment, "spe"),
  };
}

// Describes only the abilities that need an extra user-controlled battle condition.
export function abilityCondition(ability: string): AbilityCondition | null {
  const conditions: Record<string, AbilityCondition> = {
    "unburden": { kind: "toggle", label: "Item consumed or lost", detail: "Doubles Speed and removes the held item's effect." },
    "blaze": { kind: "toggle", label: "At or below one-third HP", detail: "Boosts Fire-type move damage." },
    "torrent": { kind: "toggle", label: "At or below one-third HP", detail: "Boosts Water-type move damage." },
    "overgrow": { kind: "toggle", label: "At or below one-third HP", detail: "Boosts Grass-type move damage." },
    "swarm": { kind: "toggle", label: "At or below one-third HP", detail: "Boosts Bug-type move damage." },
    "flash fire": { kind: "toggle", label: "Fire-type attack absorbed", detail: "Boosts Fire-type move damage." },
    "analytic": { kind: "toggle", label: "Moving last", detail: "Boosts the move's damage." },
    "stakeout": { kind: "toggle", label: "Target switched in", detail: "Doubles the move's damage." },
    "guts": { kind: "toggle", label: "Non-volatile status", detail: "Applies the Attack boost while statused." },
    "quick feet": { kind: "toggle", label: "Non-volatile status", detail: "Applies the Speed boost while statused." },
    "marvel scale": { kind: "toggle", label: "Non-volatile status", detail: "Applies the Defense boost while statused." },
    "anger point": { kind: "toggle", label: "Critical hit taken", detail: "Sets Attack to its maximum stage." },
    "battle bond": { kind: "toggle", label: "KO secured", detail: "Applies its once-per-battle stat boosts." },
    "plus": { kind: "toggle", label: "Matching ally active", detail: "Applies the Special Attack boost from Plus or Minus." },
    "minus": { kind: "toggle", label: "Matching ally active", detail: "Applies the Special Attack boost from Plus or Minus." },
    "speed boost": { kind: "count", label: "Full turns active", detail: "+1 Speed stage after each full turn.", max: 6 },
    "moxie": { kind: "count", label: "KOs secured", detail: "+1 Attack stage per KO.", max: 6 },
    "stamina": { kind: "count", label: "Hits taken", detail: "+1 Defense stage per hit.", max: 6 },
    "steadfast": { kind: "count", label: "Times flinched", detail: "+1 Speed stage per flinch.", max: 6 },
    "justified": { kind: "count", label: "Dark-type hits taken", detail: "+1 Attack stage per hit.", max: 6 },
    "lightning rod": { kind: "count", label: "Electric moves absorbed", detail: "+1 Special Attack stage per activation.", max: 6 },
    "motor drive": { kind: "count", label: "Electric moves absorbed", detail: "+1 Speed stage per activation.", max: 6 },
    "sap sipper": { kind: "count", label: "Grass moves absorbed", detail: "+1 Attack stage per activation.", max: 6 },
    "weak armor": { kind: "count", label: "Physical hits taken", detail: "Each hit lowers Defense by 1 and raises Speed by 2.", max: 6 },
    "competitive": { kind: "count", label: "Opposing stat-drop triggers", detail: "+2 Special Attack stages per trigger.", max: 3 },
    "defiant": { kind: "count", label: "Opposing stat-drop triggers", detail: "+2 Attack stages per trigger.", max: 3 },
    "berserk": { kind: "count", label: "Half-HP triggers", detail: "+1 Special Attack stage per trigger.", max: 6 },
  };
  // Finish this function and give this value to its caller.
  return conditions[ability.toLowerCase()] ?? null;
}

// Uses the standard Pokémon stage fractions and prevents values outside -6 to +6.
export function statStageMultiplier(stage: number) {
  // Choose the largest supplied value, often to enforce a minimum.
  const cappedStage = Math.max(-6, Math.min(6, stage));
  // Finish this function and give this value to its caller.
  return cappedStage >= 0 ? (2 + cappedStage) / 2 : 2 / (2 - cappedStage);
}
