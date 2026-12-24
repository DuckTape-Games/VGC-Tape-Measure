/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/damage-calculator/model/calculate-damage.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * Pure damage calculation for one attacker, move, and defender.
 *
 * The React screen collects user choices. This file applies the Pokémon rules
 * and returns numbers plus explanation notes. Keeping the formula separate means
 * it can be read and tested without also reading the calculator's JSX layout.
 */
// This imports behavior or data defined in another module.
import {
  TYPE_CHART,
  displayType,
  effectiveBattleStats,
} from "@/shared/battle/model/battle-calculations";
// This imports only TypeScript descriptions, so it adds no browser code.
import type {
  AbilityScenario,
  BattleField,
  BattlePokemon,
  MegaForm,
  MoveOption,
  PokemonType,
  Screens,
  StatKey,
  Terrain,
  Weather,
} from "@/shared/pokemon/model/types";

// Maps held items that directly boost one move type for the damage calculation.
const TYPE_BOOST_ITEMS: Partial<Record<PokemonType, string[]>> = {
  normal: ["Silk Scarf"], fire: ["Charcoal", "Flame Plate"], water: ["Mystic Water", "Sea Incense", "Splash Plate"],
  electric: ["Magnet", "Zap Plate"], grass: ["Miracle Seed", "Meadow Plate"], ice: ["Never-Melt Ice", "Icicle Plate"],
  fighting: ["Black Belt", "Fist Plate"], poison: ["Poison Barb", "Toxic Plate"], ground: ["Soft Sand", "Earth Plate"],
  flying: ["Sharp Beak", "Sky Plate"], psychic: ["Twisted Spoon", "Mind Plate", "Odd Incense"], bug: ["Silver Powder", "Insect Plate"],
  rock: ["Hard Stone", "Stone Plate", "Rock Incense"], ghost: ["Spell Tag", "Spooky Plate"], dragon: ["Dragon Fang", "Draco Plate"],
  dark: ["Black Glasses", "Dread Plate"], steel: ["Metal Coat", "Iron Plate"], fairy: ["Fairy Feather", "Pixie Plate"],
};

// Maps each super-effective type to the matching single-use resistance Berry.
const RESIST_BERRIES: Partial<Record<PokemonType, string>> = {
  fire: "Occa Berry", water: "Passho Berry", electric: "Wacan Berry", grass: "Rindo Berry", ice: "Yache Berry",
  fighting: "Chople Berry", poison: "Kebia Berry", ground: "Shuca Berry", flying: "Coba Berry", psychic: "Payapa Berry",
  bug: "Tanga Berry", rock: "Charti Berry", ghost: "Kasib Berry", dragon: "Haban Berry", dark: "Colbur Berry",
  steel: "Babiri Berry", fairy: "Roseli Berry",
};

// Declare a TypeScript shape or restricted set of values.
export type DamageCalculationInput = {
  attacker: BattlePokemon | null;
  defender: BattlePokemon | null;
  move: MoveOption | null;
  movePower: number;
  attackerForm: MegaForm | null;
  defenderForm: MegaForm | null;
  attackerAbility: string;
  defenderAbility: string;
  attackerScenario: AbilityScenario;
  defenderScenario: AbilityScenario;
  weather: Weather;
  terrain: Terrain;
  screens: Screens;
  attackStage: number;
  defenseStage: number;
  burned: boolean;
  targetStatused: boolean;
  targetPoisoned?: boolean;
  targetHpPercent: number;
  critical: boolean;
  spreadMove: boolean;
  helpingHand: boolean;
  hits: number;
  attackerSpeedStage?: number;
  defenderSpeedStage?: number;
  attackerTailwind?: boolean;
  defenderTailwind?: boolean;
  attackerParalyzed?: boolean;
  defenderParalyzed?: boolean;
  attackerStatused?: boolean;
};

// ============================================================================
// MAIN FUNCTIONS: start here
// ============================================================================

/** Returns null until both Pokémon and a damaging move are ready. */
export function calculateDamage(input: DamageCalculationInput) {
  const {
    attacker,
    defender,
    move,
    movePower,
    attackerForm,
    defenderForm,
    attackerAbility,
    defenderAbility,
    attackerScenario,
    defenderScenario,
    weather,
    terrain,
    screens,
    attackStage,
    defenseStage,
    burned,
    targetStatused,
    targetPoisoned,
    targetHpPercent,
    critical,
    spreadMove,
    helpingHand,
    hits,
  } = input;

  // No numeric result is possible without both battlers and an attacking move.
  const targetFullHp = targetHpPercent === 100;
  if (!attacker || !defender || !move || move.category.toLowerCase() === "status" || (movePower <= 0 && move.name !== "Electro Ball")) return null;
  // Physical usually uses Attack/Defense; special uses Sp. Atk/Sp. Def.
  // Body Press and the listed special moves intentionally break that rule.
  const category = move.category.toLowerCase();
  const physical = category === "physical";
  const attackStat: StatKey = move.name === "Body Press" ? "def" : physical ? "atk" : "spa";
  const defenseStat: StatKey = ["Psyshock", "Psystrike", "Secret Sword"].includes(move.name) ? "def" : physical ? "def" : "spd";
  const field: BattleField = { weather, terrain, screens: "none", tailwind: false, trickRoom: false, magicRoom: false, suppressAbilities: false };
  // Some abilities activate automatically from status, even when the user has
  // not manually switched the scenario control on.
  const automaticAttackerScenario = { ...attackerScenario, active: attackerScenario.active || (burned && ["guts", "quick feet"].includes(attackerAbility.toLowerCase())) };
  const automaticDefenderScenario = { ...defenderScenario, active: defenderScenario.active || (targetStatused && defenderAbility.toLowerCase() === "marvel scale") };
  const attackerState = effectiveBattleStats(attacker, field, automaticAttackerScenario, 0, attackerForm, { stat: attackStat, amount: attackStage, ignore: critical ? "negative" : undefined }, attackerAbility);
  const defenderState = effectiveBattleStats(defender, field, automaticDefenderScenario, 0, defenderForm, { stat: defenseStat, amount: defenseStage, ignore: move.name === "Sacred Sword" ? "all" : critical ? "positive" : undefined }, defenderAbility);
  // Stat data may still be loading. Return no result instead of using zeroes.
  if (!attackerState.effective || !defenderState.effective) return null;

  // Critical hits ignore the attacker's negative stages and defender's positive stages.
  const attack = Math.max(1, move.name === "Foul Play" ? defenderState.effective.atk : attackerState.effective[attackStat]);
  const defense = Math.max(1, defenderState.effective[defenseStat]);

  // Electro Ball's snapshot power is zero because it depends on the Speed ratio.
  // Use the same effective Speed calculations as the rest of the app.
  const attackerSpeed = effectiveBattleStats(attacker, { ...field, tailwind: Boolean(input.attackerTailwind) }, { ...automaticAttackerScenario, active: automaticAttackerScenario.active || Boolean(input.attackerParalyzed && attackerAbility.toLowerCase() === "quick feet") }, input.attackerSpeedStage ?? 0, attackerForm, undefined, attackerAbility).effective?.spe ?? 1;
  const defenderSpeed = effectiveBattleStats(defender, { ...field, tailwind: Boolean(input.defenderTailwind) }, { ...automaticDefenderScenario, active: automaticDefenderScenario.active || Boolean(input.defenderParalyzed && defenderAbility.toLowerCase() === "quick feet") }, input.defenderSpeedStage ?? 0, defenderForm, undefined, defenderAbility).effective?.spe ?? 1;
  const speedA = input.attackerParalyzed && attackerAbility.toLowerCase() !== "quick feet" ? Math.max(1, Math.floor(attackerSpeed / 2)) : attackerSpeed;
  const speedD = input.defenderParalyzed && defenderAbility.toLowerCase() !== "quick feet" ? Math.max(1, Math.floor(defenderSpeed / 2)) : defenderSpeed;
  const ratio = Math.floor(speedA / Math.max(1, speedD));
  let power = move.name === "Electro Ball" && movePower <= 0
    ? [40, 60, 80, 120, 150][Math.min(4, Math.max(0, ratio))]
    : movePower;
  let moveType = move.type.toLowerCase() as PokemonType;
  const normalizedAttackerAbility = attackerAbility.toLowerCase();
  const normalizedDefenderAbility = defenderAbility.toLowerCase();
  // Transform each array entry and collect the transformed entries in a new array.
  const attackerTypes = (attackerForm?.types ?? attacker.types).map((type) => type.toLowerCase());
  // Transform each array entry and collect the transformed entries in a new array.
  const defenderTypes = (defenderForm?.types ?? defender.types).map((type) => type.toLowerCase());
  const attackerGrounded = !attackerTypes.includes("flying") && normalizedAttackerAbility !== "levitate";
  const defenderGrounded = !defenderTypes.includes("flying") && normalizedDefenderAbility !== "levitate";
  const notes: string[] = [];

  const ateType: Partial<Record<string, PokemonType>> = { aerilate: "flying", galvanize: "electric", pixilate: "fairy", refrigerate: "ice" };
  // Aerilate, Pixilate, and related abilities change Normal moves' type and power.
  if (moveType === "normal" && ateType[normalizedAttackerAbility]) {
    moveType = ateType[normalizedAttackerAbility]!;
    // Round the calculated number down to the nearest whole number.
    power = Math.floor(power * 1.2);
    notes.push(`${attackerAbility} changed the move to ${displayType(moveType)}`);
  } else if (normalizedAttackerAbility === "normalize") {
    moveType = "normal";
    // Round the calculated number down to the nearest whole number.
    power = Math.floor(power * 1.2);
    notes.push("Normalize changed the move to Normal");
  }
  // Weather Ball doubles power and changes type only while weather is active.
  if (move.name === "Weather Ball" && weather !== "none") {
    power *= 2;
    moveType = weather === "sun" ? "fire" : weather === "rain" ? "water" : weather === "sand" ? "rock" : "ice";
    notes.push(`Weather Ball became ${displayType(moveType)}`);
  }
  // Terrain Pulse changes type only if the attacking Pokémon is grounded.
  if (move.name === "Terrain Pulse" && terrain !== "none" && attackerGrounded) {
    power *= 2;
    moveType = terrain === "electric" ? "electric" : terrain === "grassy" ? "grass" : terrain === "psychic" ? "psychic" : "fairy";
    notes.push(`Terrain Pulse became ${displayType(moveType)}`);
  }
  // These moves have conditional power rules beyond their displayed base power.
  if (move.name === "Facade" && (burned || input.attackerStatused || input.attackerParalyzed)) power *= 2;
  // Check this rule and enter the block only when it is true.
  if ((move.name === "Hex" && targetStatused) || (move.name === "Venoshock" && targetPoisoned)) power *= 2;
  // Check this rule and enter the block only when it is true.
  if (move.name === "Brine" && targetHpPercent <= 50) power *= 2;
  // Check this rule and enter the block only when it is true.
  if (move.name === "Knock Off" && defender.item && !defender.megaForms.some((form) => form.stones.includes(defender.item!))) power = Math.floor(power * 1.5);
  // Check this rule and enter the block only when it is true.
  if (move.name === "Acrobatics" && !attacker.item) power *= 2;

  // Mold Breaker-like abilities bypass certain defenses and immunities.
  const ignoresDefenderAbility = ["mold breaker", "teravolt", "turboblaze"].includes(normalizedAttackerAbility);
  let effectiveness = damageTypeMultiplier(defender, moveType, defenderForm, attackerAbility, move.name);
  // Check this rule and enter the block only when it is true.
  if (!ignoresDefenderAbility) {
    const immuneAbilities: Partial<Record<PokemonType, string[]>> = {
      fire: ["flash fire", "well-baked body"], water: ["dry skin", "storm drain", "water absorb"],
      electric: ["lightning rod", "motor drive", "volt absorb"], grass: ["sap sipper"], ground: ["earth eater", "levitate"],
    };
    // Check this rule and enter the block only when it is true.
    if (immuneAbilities[moveType]?.includes(normalizedDefenderAbility) && !(move.name === "Thousand Arrows" && moveType === "ground")) effectiveness = 0;
  }

  let firstHitModifier = 1;
  let modifier = 1;
  // STAB is the same-type bonus; Adaptability changes it from 1.5 to 2.
  const stab = attackerTypes.includes(moveType) || ["protean", "libero"].includes(normalizedAttackerAbility)
    ? normalizedAttackerAbility === "adaptability" ? 2 : 1.5
    : 1;
  modifier *= stab * effectiveness;
  // Check this rule and enter the block only when it is true.
  if (stab > 1) notes.push(`STAB ×${stab}`);
  notes.push(effectiveness === 0 ? "Immune" : effectiveness > 1 ? `Super effective ×${effectiveness}` : effectiveness < 1 ? `Resisted ×${effectiveness}` : "Neutral matchup");

  // Matching weather strengthens Fire in sun or Water in rain.
  if (weather === "sun" && moveType === "fire" || weather === "rain" && moveType === "water") modifier *= 1.5;
  // Opposing weather weakens Water in sun or Fire in rain.
  if (weather === "sun" && moveType === "water" || weather === "rain" && moveType === "fire") modifier *= 0.5;
  // Check this rule and enter the block only when it is true.
  if (attackerGrounded && ((terrain === "electric" && moveType === "electric") || (terrain === "grassy" && moveType === "grass") || (terrain === "psychic" && moveType === "psychic"))) modifier *= 1.3;
  // Check this rule and enter the block only when it is true.
  if (terrain === "misty" && defenderGrounded && moveType === "dragon") modifier *= 0.5;
  // Spread attacks are weaker in doubles because they can hit multiple targets.
  if (spreadMove) { modifier *= 0.75; notes.push("Spread move ×0.75"); }
  // Helping Hand is a separate multiplier selected by the user.
  if (helpingHand) { modifier *= 1.5; notes.push("Helping Hand ×1.5"); }
  // Check this rule and enter the block only when it is true.
  if (critical) { modifier *= normalizedAttackerAbility === "sniper" ? 2.25 : 1.5; notes.push("Critical hit"); }
  // Check this rule and enter the block only when it is true.
  if (burned && physical && normalizedAttackerAbility !== "guts" && move.name !== "Facade") { modifier *= 0.5; notes.push("Burn ×0.5"); }

  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "technician" && power <= 60) modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "tinted lens" && effectiveness > 0 && effectiveness < 1) modifier *= 2;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "neuroforce" && effectiveness > 1) modifier *= 1.25;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "sand force" && weather === "sand" && ["rock", "ground", "steel"].includes(moveType)) modifier *= 1.3;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "steelworker" && moveType === "steel") modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "rocky payload" && moveType === "rock") modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "transistor" && moveType === "electric") modifier *= 1.3;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "dragon's maw" && moveType === "dragon") modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "water bubble" && moveType === "water") modifier *= 2;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "strong jaw" && moveGroupIncludes("bite", move.name)) modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "iron fist" && moveGroupIncludes("punch", move.name)) modifier *= 1.2;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "punk rock" && moveGroupIncludes("sound", move.name)) modifier *= 1.3;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "sharpness" && moveGroupIncludes("slice", move.name)) modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (normalizedAttackerAbility === "mega launcher" && moveGroupIncludes("pulse", move.name)) modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (attackerScenario.active && normalizedAttackerAbility === "flash fire" && moveType === "fire") modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (attackerScenario.active && ((normalizedAttackerAbility === "blaze" && moveType === "fire") || (normalizedAttackerAbility === "torrent" && moveType === "water") || (normalizedAttackerAbility === "overgrow" && moveType === "grass") || (normalizedAttackerAbility === "swarm" && moveType === "bug"))) modifier *= 1.5;
  // Check this rule and enter the block only when it is true.
  if (attackerScenario.active && ["analytic", "stakeout"].includes(normalizedAttackerAbility)) modifier *= normalizedAttackerAbility === "stakeout" ? 2 : 1.3;

  // Check this rule and enter the block only when it is true.
  if (!ignoresDefenderAbility) {
    // Check this rule and enter the block only when it is true.
    if (["filter", "prism armor", "solid rock"].includes(normalizedDefenderAbility) && effectiveness > 1) modifier *= 0.75;
    // Check this rule and enter the block only when it is true.
    if (["multiscale", "shadow shield"].includes(normalizedDefenderAbility) && targetFullHp) firstHitModifier *= 0.5;
    // Check this rule and enter the block only when it is true.
    if (normalizedDefenderAbility === "thick fat" && ["fire", "ice"].includes(moveType)) modifier *= 0.5;
    // Check this rule and enter the block only when it is true.
    if (normalizedDefenderAbility === "heatproof" && moveType === "fire") modifier *= 0.5;
    // Check this rule and enter the block only when it is true.
    if (normalizedDefenderAbility === "dry skin" && moveType === "fire") modifier *= 1.25;
    // Check this rule and enter the block only when it is true.
    if (normalizedDefenderAbility === "water bubble" && moveType === "fire") modifier *= 0.5;
    // Check this rule and enter the block only when it is true.
    if (normalizedDefenderAbility === "purifying salt" && moveType === "ghost") modifier *= 0.5;
    // Check this rule and enter the block only when it is true.
    if (normalizedDefenderAbility === "punk rock" && moveGroupIncludes("sound", move.name)) modifier *= 0.5;
  }

  // Check this rule and enter the block only when it is true.
  if (attacker.item === "Life Orb") modifier *= 1.3;
  // Check this rule and enter the block only when it is true.
  if (attacker.item === "Expert Belt" && effectiveness > 1) modifier *= 1.2;
  // Check this rule and enter the block only when it is true.
  if (attacker.item === "Muscle Band" && physical) modifier *= 1.1;
  // Check this rule and enter the block only when it is true.
  if (attacker.item === "Wise Glasses" && !physical) modifier *= 1.1;
  // Check this rule and enter the block only when it is true.
  if (attacker.item === "Punching Glove" && moveGroupIncludes("punch", move.name)) modifier *= 1.1;
  // Check this rule and enter the block only when it is true.
  if (TYPE_BOOST_ITEMS[moveType]?.includes(attacker.item ?? "")) modifier *= 1.2;
  // Check this rule and enter the block only when it is true.
  if ((defender.item === "Chilan Berry" && moveType === "normal") || (RESIST_BERRIES[moveType] === defender.item && effectiveness > 1)) firstHitModifier *= 0.5;

  const matchingScreen = screens === "aurora-veil" || (physical && screens === "reflect") || (!physical && screens === "light-screen") || screens === "both";
  // Check this rule and enter the block only when it is true.
  if (matchingScreen && !critical) { modifier *= 2 / 3; notes.push("Doubles screen ×0.67"); }

  // Round the calculated number down to the nearest whole number.
  const baseDamage = Math.floor(Math.floor(Math.floor((22 * power * attack) / defense) / 50) + 2);
  // Round the calculated number down to the nearest whole number.
  // Count independent rolls, retaining duplicate totals with their true frequency.
  const hitCount = Math.min(5, Math.max(1, Math.trunc(hits) || 1));
  let distribution = new Map([[0, 1]]);
  for (let hit = 0; hit < hitCount; hit++) {
    const next = new Map<number, number>();
    for (const [total, count] of distribution) {
      for (let roll = 85; roll <= 100; roll++) {
        const damage = effectiveness === 0 ? 0 : Math.max(1, Math.floor(baseDamage * modifier * (hit === 0 ? firstHitModifier : 1) * roll / 100));
        next.set(total + damage, (next.get(total + damage) ?? 0) + count);
      }
    }
    distribution = next;
  }
  const rolls = [...distribution.keys()];
  const maxHp = defenderState.pre?.hp ?? defenderState.effective.hp;
  // Round the calculated number down to the nearest whole number.
  const currentHp = Math.max(1, Math.floor(maxHp * targetHpPercent / 100));
  // Choose the smallest supplied value, often to enforce a maximum.
  const min = Math.min(...rolls);
  // Choose the largest supplied value, often to enforce a minimum.
  const max = Math.max(...rolls);
  // Keep only array entries for which this callback returns true.
  const survivalEffect = targetFullHp && hitCount === 1 && (defender.item === "Focus Sash" || (!ignoresDefenderAbility && normalizedDefenderAbility === "sturdy"));
  // Sash and Sturdy prevent every one-hit KO roll at full HP, even when only
  // the high damage rolls are lethal. They do not reduce the raw damage range.
  const knockoutRolls = survivalEffect ? 0 : [...distribution].reduce((sum, [damage, count]) => sum + (damage >= currentHp ? count : 0), 0);
  const koText = max === 0
    ? "Immune (0 damage)"
    : survivalEffect && max >= currentHp
      ? `Survives with ${defender.item === "Focus Sash" ? "Focus Sash" : "Sturdy"}`
    : min >= currentHp
      ? "Guaranteed KO"
    : max >= currentHp
      ? `${formatChance(knockoutRolls / 16 ** hitCount)} KO chance`
      : `${Math.ceil(currentHp / max)}-${Math.ceil(currentHp / Math.max(1, min))} uses to KO`;
  // Finish this function and give this value to its caller.
  return { attack, defense, moveType, power, effectiveness, min, max, minPercent: min / maxHp * 100, maxPercent: max / maxHp * 100, maxHp, currentHp, koText, notes, attackerEffects: attackerState.effects, defenderEffects: defenderState.effects };

}

// ============================================================================
// HELPER FUNCTIONS: support the main functions above
// ============================================================================

// Handles normal type-chart multiplication plus Freeze-Dry and Scrappy-style exceptions.
// A possible but very rare knockout should never be displayed as 0% or 100%.
function formatChance(fraction: number) {
  const percent = fraction * 100;
  return percent < 0.01 ? "<0.01%" : percent > 99.99 ? ">99.99%" : `${Number(percent.toFixed(2))}%`;
}

function damageTypeMultiplier(pokemon: BattlePokemon, attackingType: PokemonType, form: MegaForm | null, attackerAbility: string, moveName: string) {
  // Transform each array entry and collect the transformed entries in a new array.
  const defendingTypes = (form?.types ?? pokemon.types).map((type) => type.toLowerCase() as PokemonType);
  const bypassGhost = ["scrappy", "mind's eye"].includes(attackerAbility.toLowerCase());
  // Finish this function and give this value to its caller.
  return defendingTypes.reduce((multiplier, type) => {
    // Check this rule and enter the block only when it is true.
    if (type === "ghost" && bypassGhost && ["normal", "fighting"].includes(attackingType)) return multiplier;
    // Check this rule and enter the block only when it is true.
    if (moveName === "Freeze-Dry" && type === "water") return multiplier * 2;
    // Finish this function and give this value to its caller.
    return multiplier * (TYPE_CHART[attackingType][type] ?? 1);
  }, 1);
}

// Supplies move groups for abilities such as Strong Jaw, Iron Fist, and Mega Launcher.
function moveGroupIncludes(group: "bite" | "punch" | "sound" | "slice" | "pulse", moveName: string) {
  const groups = {
    bite: ["Bite", "Crunch", "Fire Fang", "Fishious Rend", "Hyper Fang", "Ice Fang", "Jaw Lock", "Poison Fang", "Psychic Fangs", "Thunder Fang"],
    punch: ["Bullet Punch", "Drain Punch", "Dynamic Punch", "Fire Punch", "Focus Punch", "Hammer Arm", "Ice Hammer", "Ice Punch", "Jet Punch", "Mach Punch", "Mega Punch", "Meteor Mash", "Plasma Fists", "Power-Up Punch", "Shadow Punch", "Sky Uppercut", "Thunder Punch"],
    sound: ["Alluring Voice", "Boomburst", "Bug Buzz", "Clanging Scales", "Disarming Voice", "Echoed Voice", "Hyper Voice", "Metal Sound", "Overdrive", "Psychic Noise", "Relic Song", "Round", "Snarl", "Sparkling Aria", "Torch Song", "Uproar"],
    slice: ["Aerial Ace", "Air Cutter", "Air Slash", "Aqua Cutter", "Bitter Blade", "Ceaseless Edge", "Cross Poison", "Cut", "Fury Cutter", "Kowtow Cleave", "Leaf Blade", "Night Slash", "Psyblade", "Psycho Cut", "Razor Leaf", "Razor Shell", "Sacred Sword", "Slash", "Solar Blade", "Stone Axe", "X-Scissor"],
    pulse: ["Aura Sphere", "Dark Pulse", "Dragon Pulse", "Heal Pulse", "Origin Pulse", "Terrain Pulse", "Water Pulse"],
  } as const;
  // Finish this function and give this value to its caller.
  return (groups[group] as readonly string[]).includes(moveName);
}
