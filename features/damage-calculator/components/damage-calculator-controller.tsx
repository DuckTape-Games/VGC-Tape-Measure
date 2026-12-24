/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/damage-calculator/components/damage-calculator-controller.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
// This directive allows this file to use React hooks, events, and browser APIs.
"use client";

/**
 * Interactive doubles damage calculator screen.
 *
 * The component stores the selected attacker, defender, moves, field, and
 * ability scenarios. It sends those values to the pure damage model in
 * `features/damage-calculator/model/calculate-damage.ts`, then renders results.
 */

// This imports a component, hook, icon, type, or helper used in this file.
import { useEffect, useState } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Gauge } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Badge } from "@/shared/ui/primitives/badge";
// This imports a component, hook, icon, type, or helper used in this file.
import { Slider } from "@/shared/ui/primitives/slider";
// This imports a component, hook, icon, type, or helper used in this file.
import { Switch } from "@/shared/ui/primitives/switch";
// This imports a component, hook, icon, type, or helper used in this file.
import { FieldSelect } from "@/shared/battle/components/field-select";
// This imports a component, hook, icon, type, or helper used in this file.
import {
  abilityCondition,
  activeMegaForm,
  alignmentLabel,
  selectedMegaForm,
} from "@/shared/battle/model/battle-calculations";
// This imports a component, hook, icon, type, or helper used in this file.
import { calculateDamage } from "@/features/damage-calculator/model/calculate-damage";
// This imports a component, hook, icon, type, or helper used in this file.
import { TypeList } from "@/shared/pokemon/components/type-list";
// This imports a component, hook, icon, type, or helper used in this file.
import {
  STAT_ALIGNMENTS,
  type AbilityScenario,
  type ItemOption,
  type LegalPokemon,
  type Screens,
  type TeamPokemon,
  type Terrain,
  type Weather,
} from "@/shared/pokemon/model/types";
// This imports a component, hook, icon, type, or helper used in this file.
import { SearchSelect } from "@/shared/ui/search-select";
// This imports a component, hook, icon, type, or helper used in this file.
import { StatPointsEditor } from "@/shared/pokemon/components/stat-points-editor";

// ============================================================================
// MAIN FUNCTION: start here
// ============================================================================


// Full matchup surface. A saved team set and a configurable legal opponent can swap attacking and defending roles.
export function DamageCalculatorController({ team, roster, items, enemies }: {
  team: Array<TeamPokemon | null>;
  roster: LegalPokemon[];
  items: ItemOption[];
  enemies: Pick<ReturnType<typeof import("@/features/opponent-team").useOpponentTeamController>, "opponents" | "opponentsReady" | "addOpponent" | "addingOpponent" | "updateOpponent" | "opponentError">;
}) {
  const teamChoices = team.flatMap((pokemon, index) => pokemon ? [{ label: `0${index + 1} · ${pokemon.name}`, pokemon }] : []);
  // Remember the current attacker choice while this screen is open; setAttackerChoice updates it and redraws the screen.
  const [attackerChoice, setAttackerChoice] = useState<string | null>(null);
  // Remember the current team defender choice while this screen is open; setTeamDefenderChoice updates it and redraws the screen.
  const [teamDefenderChoice, setTeamDefenderChoice] = useState<string | null>(null);
  // Remember the current your team attacking while this screen is open; setYourTeamAttacking updates it and redraws the screen.
  const [yourTeamAttacking, setYourTeamAttacking] = useState(true);
  // Keep form overrides with their team slot, not with the temporary attacker role.
  const [formChoices, setFormChoices] = useState<Record<string, string>>({});
  // These temporary overrides belong to the matchup, never the saved teams.
  const [abilityOverrides, setAbilityOverrides] = useState<Record<string, string>>({});
  const [abilityNames, setAbilityNames] = useState<string[]>([]);
  const [abilityLoadError, setAbilityLoadError] = useState(false);
  const [abilityRetry, setAbilityRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/move-search", { signal: controller.signal, cache: "no-store" })
      .then((response) => { if (!response.ok) throw new Error("Ability catalog unavailable"); return response.json(); })
      .then((data) => { if (!Array.isArray(data.abilities)) throw new Error("Invalid ability catalog"); setAbilityNames(data.abilities.map((ability: { name: string }) => ability.name).filter((name: unknown): name is string => typeof name === "string")); setAbilityLoadError(false); })
      .catch(() => { if (!controller.signal.aborted) setAbilityLoadError(true); });
    return () => controller.abort();
  }, [abilityRetry]);
  // Remember the current move name while this screen is open; setMoveName updates it and redraws the screen.
  const [moveName, setMoveName] = useState<string | null>(null);
  // Remember the current move power override while this screen is open; setMovePowerOverride updates it and redraws the screen.
  const [movePowerOverride, setMovePowerOverride] = useState<{ moveName: string; power: number } | null>(null);
  // Remember only the selected slot. The Pokémon itself always comes from the shared team.
  const [enemyId, selectEnemy] = useState<number | null>(null);
  const entry = enemies.opponents.find((member) => member.id === enemyId) ?? enemies.opponents[0];
  const opponent = entry?.pokemon;
  const setOpponent = (pokemon: TeamPokemon) => { if (entry) enemies.updateOpponent(entry.id, { pokemon }); };
  // Remember the current weather while this screen is open; setWeather updates it and redraws the screen.
  const [weather, setWeather] = useState<Weather>("none");
  // Remember the current terrain while this screen is open; setTerrain updates it and redraws the screen.
  const [terrain, setTerrain] = useState<Terrain>("none");
  // Remember the current screens while this screen is open; setScreens updates it and redraws the screen.
  const [screens, setScreens] = useState<Screens>("none");
  // Remember the current attack stage while this screen is open; setAttackStage updates it and redraws the screen.
  const [attackStage, setAttackStage] = useState(0);
  // Remember the current defense stage while this screen is open; setDefenseStage updates it and redraws the screen.
  const [defenseStage, setDefenseStage] = useState(0);
  // Remember the current attacker scenario while this screen is open; setAttackerScenario updates it and redraws the screen.
  const [attackerScenario, setAttackerScenario] = useState<AbilityScenario>({ active: false, count: 0 });
  // Remember the current defender scenario while this screen is open; setDefenderScenario updates it and redraws the screen.
  const [defenderScenario, setDefenderScenario] = useState<AbilityScenario>({ active: false, count: 0 });
  // Remember the current burned while this screen is open; setBurned updates it and redraws the screen.
  const [burned, setBurned] = useState(false);
  // Remember the current target statused while this screen is open; setTargetStatused updates it and redraws the screen.
  const [targetStatus, setTargetStatus] = useState("none");
  const [attackerSpeedStage, setAttackerSpeedStage] = useState(0);
  const [defenderSpeedStage, setDefenderSpeedStage] = useState(0);
  const [attackerTailwind, setAttackerTailwind] = useState(false);
  const [defenderTailwind, setDefenderTailwind] = useState(false);
  const [attackerParalyzed, setAttackerParalyzed] = useState(false);
  const [defenderParalyzed, setDefenderParalyzed] = useState(false);
  const [attackerStatused, setAttackerStatused] = useState(false);
  // Remember the current target hp percent while this screen is open; setTargetHpPercent updates it and redraws the screen.
  const [targetHpPercent, setTargetHpPercent] = useState(100);
  // Remember the current critical while this screen is open; setCritical updates it and redraws the screen.
  const [critical, setCritical] = useState(false);
  // Remember the current spread move while this screen is open; setSpreadMove updates it and redraws the screen.
  const [spreadMove, setSpreadMove] = useState(false);
  // Remember the current helping hand while this screen is open; setHelpingHand updates it and redraws the screen.
  const [helpingHand, setHelpingHand] = useState(false);
  // Remember the current hits while this screen is open; setHits updates it and redraws the screen.
  const [hits, setHits] = useState(1);


  const resolvedAttackerChoice = teamChoices.some((entry) => entry.label === attackerChoice)
    ? attackerChoice
    : teamChoices[0]?.label ?? null;
  const resolvedDefenderChoice = teamChoices.some((entry) => entry.label === teamDefenderChoice)
    ? teamDefenderChoice
    : null;
  // Use find to select the first matching entry.
  const teamAttacker = teamChoices.find((entry) => entry.label === resolvedAttackerChoice)?.pokemon ?? null;
  // Use find to select the first matching entry.
  const teamDefender = teamChoices.find((entry) => entry.label === resolvedDefenderChoice)?.pokemon ?? null;
  const attacker = yourTeamAttacking ? teamAttacker : opponent;
  const defender = yourTeamAttacking ? opponent : teamDefender;
  const enemyKey = `enemy:${entry?.id}:${opponent?.item}`;
  const attackerKey = yourTeamAttacking ? `player:${resolvedAttackerChoice}:${attacker?.item}` : enemyKey;
  const defenderKey = yourTeamAttacking ? enemyKey : `player:${resolvedDefenderChoice}:${defender?.item}`;
  const resolvedAttackerFormChoice = formChoices[attackerKey] ?? (attacker && activeMegaForm(attacker)?.name) ?? "Base";
  const defenderFormChoice = formChoices[defenderKey] ?? (defender && activeMegaForm(defender)?.name) ?? "Base";
  const setAttackerFormChoice = (name: string) => setFormChoices((old) => ({ ...old, [attackerKey]: name }));
  const setDefenderFormChoice = (name: string) => setFormChoices((old) => ({ ...old, [defenderKey]: name }));
  const attackerForm = attacker ? selectedMegaForm(attacker, resolvedAttackerFormChoice) : null;
  const defenderForm = defender ? selectedMegaForm(defender, defenderFormChoice) : null;
  const moveOptions = attacker ? [...attacker.availableMoves].sort((first, second) => Number(attacker.moves.includes(second.name)) - Number(attacker.moves.includes(first.name)) || first.name.localeCompare(second.name)) : [];
  // Use find to select the first matching entry.
  const defaultMove = moveOptions.find((option) => attacker?.moves.includes(option.name) && option.power > 0)
    // Use find to select the first matching entry.
    ?? moveOptions.find((option) => option.power > 0)
    ?? moveOptions[0]
    ?? null;
  const resolvedMoveName = moveOptions.some((option) => option.name === moveName) ? moveName : defaultMove?.name ?? null;
  // Use find to select the first matching entry.
  const move = moveOptions.find((option) => option.name === resolvedMoveName) ?? null;
  const movePower = movePowerOverride && movePowerOverride.moveName === move?.name
    ? movePowerOverride.power
    : move?.power ?? 0;
  const attackerAbilityKey = `${attackerKey}:${attackerForm?.name ?? "Base"}`;
  const defenderAbilityKey = `${defenderKey}:${defenderForm?.name ?? "Base"}`;
  const attackerAbility = abilityOverrides[attackerAbilityKey] ?? attackerForm?.abilities[0] ?? attacker?.ability ?? "";
  const defenderAbility = abilityOverrides[defenderAbilityKey] ?? defenderForm?.abilities[0] ?? defender?.ability ?? "";
  const attackerCondition = abilityCondition(attackerAbility);
  const defenderCondition = abilityCondition(defenderAbility);

  // ============================================================================
  // HELPER FUNCTIONS: actions called by this component
  // ============================================================================


  // Selects one of the saved team sets as the defending side without changing the builder.
  function chooseTeamDefender(choice: string | null) {
    // Check this condition and take the following branch only when it is true.
    if (!choice) {
      setTeamDefenderChoice(null);
      return;
    }
    // Use find to select the first matching entry.
    const selected = teamChoices.find((entry) => entry.label === choice)?.pokemon;
    // Check this condition and take the following branch only when it is true.
    if (!selected) return;
    setTeamDefenderChoice(choice);
    setDefenseStage(0);
    setDefenderScenario({ active: false, count: 0 });
    setTargetHpPercent(100);
  }

  // Each saved slot has its own ID, even when two slots contain the same species.
  function chooseOpponent(id: number) {
    selectEnemy(id);
    if (yourTeamAttacking) {
      setDefenseStage(0); setDefenderScenario({ active: false, count: 0 });
    } else {
      setAttackStage(0); setAttackerScenario({ active: false, count: 0 });
    }
    setTargetHpPercent(100);
  }

  // The UI supplies inputs; the model owns every damage rule and random roll.
  // ============================================================================
  // DERIVED DATA: calculate damage from the current selections
  // ============================================================================

  const result = calculateDamage({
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
    targetStatused: targetStatus !== "none",
    targetPoisoned: targetStatus === "poison",
    attackerSpeedStage, defenderSpeedStage, attackerTailwind, defenderTailwind,
    attackerParalyzed, defenderParalyzed, attackerStatused,
    targetHpPercent,
    critical,
    spreadMove,
    helpingHand,
    hits,
  });

  const opponentStones = new Set(opponent?.megaForms.flatMap((form) => form.stones) ?? []);
  // Use filter to keep only entries that pass this test.
  const opponentItems = items.filter((item) => !item.isMegaStone || opponentStones.has(item.name)).sort((first, second) => Number(opponentStones.has(second.name)) - Number(opponentStones.has(first.name)) || first.name.localeCompare(second.name));
  const stageOptions = Array.from({ length: 13 }, (_, index) => ({ value: String(index - 6), label: index === 6 ? "0 (neutral)" : `${index > 6 ? "+" : ""}${index - 6}` }));
  function renderAbilityOverride(asAttacker: boolean) {
    const key = asAttacker ? attackerAbilityKey : defenderAbilityKey;
    const selected = abilityOverrides[key];
    return <div>
      <SearchSelect label={asAttacker ? "Attacker battle ability override" : "Defender battle ability override"}
        value={selected || null} options={abilityNames} placeholder={selected === "" ? "Ability suppressed" : "Use Pokémon's normal ability"}
        emptyText={abilityLoadError ? "Ability list unavailable" : "No matching abilities"}
        disabled={abilityNames.length === 0} onChange={(ability) => {
          setAbilityOverrides((current) => { const next = { ...current }; if (ability === null) delete next[key]; else next[key] = ability; return next; });
          (asAttacker ? setAttackerScenario : setDefenderScenario)({ active: false, count: 0 });
        }} />
      <button type="button" onClick={() => { setAbilityOverrides((current) => ({ ...current, [key]: "" })); (asAttacker ? setAttackerScenario : setDefenderScenario)({ active: false, count: 0 }); }}>Suppress ability</button>
      {selected !== undefined && <button type="button" onClick={() => { setAbilityOverrides((current) => { const next = { ...current }; delete next[key]; return next; }); (asAttacker ? setAttackerScenario : setDefenderScenario)({ active: false, count: 0 }); }}>Restore normal ability</button>}
      {abilityLoadError && <p role="alert">Ability list unavailable. <button type="button" onClick={() => setAbilityRetry((n) => n + 1)}>Retry</button></p>}
      <small>Only affects this calculation, not the saved team.</small>
    </div>;
  }

  // ============================================================================
  // RENDER HELPER: show the opponent's editable battle settings
  // ============================================================================

  // Reuses the editable legal-opponent set on either side of the matchup.
  function renderOpponentControls(asAttacker: boolean) {
    const form = asAttacker ? attackerForm : defenderForm;
    const ability = asAttacker ? attackerAbility : defenderAbility;
    const condition = asAttacker ? attackerCondition : defenderCondition;
    const scenario = asAttacker ? attackerScenario : defenderScenario;
    const setScenario = asAttacker ? setAttackerScenario : setDefenderScenario;
    const setForm = asAttacker ? setAttackerFormChoice : setDefenderFormChoice;
    const picker = <>
      {entry && <FieldSelect label="Opposing Pokémon" value={String(entry.id)} options={enemies.opponents.map((member, index) => ({value: String(member.id), label: `${index + 1}. ${member.pokemon.name}`}))} onChange={(id) => chooseOpponent(Number(id))} />}
      {enemies.opponents.length < 6 && <SearchSelect label="Add to opponent team" value={null} options={roster.map((pokemon) => pokemon.name)} placeholder={enemies.addingOpponent ? "Loading opponent..." : "Search legal Pokémon"} emptyText="No Pokémon found" disabled={!enemies.opponentsReady || enemies.addingOpponent || !roster.length} onChange={async (name) => {
        const option = roster.find((pokemon) => pokemon.name === name);
        if (!option) return;
        const id = await enemies.addOpponent(option);
        if (id !== undefined) chooseOpponent(id);
      }} />}
      {enemies.opponentError && <p role="alert">{enemies.opponentError}</p>}
    </>;
    if (!opponent) return picker;
    return <>
      {picker}
      <div className="damage-pokemon-heading"><div className="overview-pokemon-art">{(form?.spriteUrl ?? opponent.spriteUrl) ? <img src={(form?.spriteUrl ?? opponent.spriteUrl)!} alt="" /> : <span>?</span>}</div><div><h3>{form?.name ?? opponent.name}</h3><TypeList types={form?.types ?? opponent.types} /><small>{ability || "No ability"} · {opponent.item ?? "No item"}</small></div></div>
      {/* map converts the available Mega forms into form-selector options. */}
      {opponent.megaForms.length ? <FieldSelect label="Form" value={asAttacker ? resolvedAttackerFormChoice : defenderFormChoice} options={[{ value: "Base", label: opponent.name }, ...opponent.megaForms.map((option) => ({ value: option.name, label: option.name }))]} onChange={setForm} /> : null}
      {renderAbilityOverride(asAttacker)}
      {!form ? <SearchSelect label="Ability" value={opponent.ability} options={opponent.availableAbilities} placeholder="Choose ability" emptyText="No abilities" onChange={(nextAbility) => { setOpponent({ ...opponent, ability: nextAbility }); setScenario({ active: false, count: 0 }); }} /> : null}
      {/* map converts legal held items into the text options shown by SearchSelect. */}
      <SearchSelect label="Held item" value={opponent.item} options={opponentItems.map((item) => item.name)} placeholder="No item" emptyText="No items found" onChange={(item) => { setOpponent({ ...opponent, item }); }} />
      {/* map converts every stat alignment object into its visible name. */}
      <SearchSelect label="Stat alignment" value={opponent.alignment} options={STAT_ALIGNMENTS.map((alignment) => alignment.name)} placeholder="Choose alignment" emptyText="No alignments" formatOption={alignmentLabel} onChange={(alignment) => setOpponent({ ...opponent, alignment: STAT_ALIGNMENTS.find((option) => option.name === alignment)?.name ?? "Serious" })} />
      <StatPointsEditor spread={opponent.sp} onChange={(sp) => setOpponent({ ...opponent, sp })} />
      {asAttacker ? <>
        {/* map converts the attacker's legal move objects into move-name options. */}
        <SearchSelect label="Move" value={resolvedMoveName} options={moveOptions.map((option) => option.name)} placeholder="Choose move" emptyText="No legal moves" onChange={setMoveName} />
        {move ? <div className="damage-move-summary"><span className={`type-pill type-${move.type.toLowerCase()}`}>{move.type}</span><strong>{move.category}</strong><span>{move.power ? `${move.power} power` : "Status"}</span><p>{move.description}</p></div> : null}
        <label className="calc-number-field"><span>Move power</span><input type="number" min={0} max={999} value={movePower} onChange={(event) => move && setMovePowerOverride({ moveName: move.name, power: Math.max(0, Math.min(999, Number(event.target.value) || 0)) })} /></label>
        <FieldSelect label="Attack stat stage" value={String(attackStage)} options={stageOptions} onChange={(stage) => setAttackStage(Number(stage))} />
      </> : <FieldSelect label="Defense stat stage" value={String(defenseStage)} options={stageOptions} onChange={(stage) => setDefenseStage(Number(stage))} />}
      {condition ? condition.kind === "toggle" ? <label className="ability-condition"><span><strong>{condition.label}</strong><small>{condition.detail}</small></span><Switch checked={scenario.active} onCheckedChange={(active) => setScenario({ ...scenario, active })} /></label> : <FieldSelect label={condition.label} value={String(scenario.count)} options={Array.from({ length: condition.max + 1 }, (_, count) => ({ value: String(count), label: String(count) }))} onChange={(count) => setScenario({ ...scenario, count: Number(count) })} /> : null}
    </>;
  }

  // A team Pokémon is always needed because one side of every calculation uses the saved team.
  if (!teamChoices.length) return <section className="empty-panel"><span className="panel-icon" aria-hidden="true"><Gauge /></span><div><h2>Damage calculator</h2><p>Add at least one Pokémon to your team to start a matchup.</p></div></section>;

  // ============================================================================
  // RENDER: JSX returned by the main component
  // ============================================================================


  // Return the JSX below. React converts this description into the visible interface.
  return (
    <section className="damage-page">
      {/* Group the enclosed elements for layout and styling. */}
      <div className="overview-heading"><div><p className="eyebrow">Level 50 matchup</p><h1>Damage Calculator</h1><p>Choose the attacking side, move, and target. The result uses max IVs and the SP spreads shown below.</p></div>{result ? <Badge className="overview-live-badge">{result.koText}</Badge> : null}</div>
      {/* Associate readable label text with a form control. */}
      <label className="damage-role-toggle"><span><strong>{yourTeamAttacking ? "Your team attacks" : "Your team defends"}</strong><small>{yourTeamAttacking ? "Choose an opposing defender" : "Choose an opposing attacker"}</small></span><Switch checked={yourTeamAttacking} onCheckedChange={(attacking) => {
        setYourTeamAttacking(attacking);
        setAttackStage(0);
        setDefenseStage(0);
        setAttackerScenario({ active: false, count: 0 });
        setDefenderScenario({ active: false, count: 0 });
        if (!attacking) {
          const nextDefender = teamDefender ?? teamAttacker ?? teamChoices[0]?.pokemon ?? null;
          const nextChoice = teamChoices.find((entry) => entry.pokemon === nextDefender)?.label ?? null;
          setTeamDefenderChoice(nextChoice);
        }
      }} /></label>
      {/* Group the enclosed elements for layout and styling. */}
      <div className="damage-workspace">
        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="damage-side-card attacker-card">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="damage-card-heading"><span>01</span><div><p className="eyebrow">{yourTeamAttacking ? "Your side" : "Opposing side"}</p><h2>Attacker</h2></div></div>
          {yourTeamAttacking ? <>
            {/* Render a searchable selection control for this editable value. */}
            <SearchSelect label="Your team attacker" value={resolvedAttackerChoice} options={teamChoices.map((entry) => entry.label)} placeholder="Choose attacker" emptyText="No team Pokémon" onChange={(choice) => { setAttackerChoice(choice); setAttackerScenario({ active: false, count: 0 }); }} />
            {attacker ? <>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="damage-pokemon-heading"><div className="overview-pokemon-art">{(attackerForm?.spriteUrl ?? attacker.spriteUrl) ? <img src={(attackerForm?.spriteUrl ?? attacker.spriteUrl)!} alt="" /> : <span>?</span>}</div><div><h3>{attackerForm?.name ?? attacker.name}</h3><TypeList types={attackerForm?.types ?? attacker.types} /><small>{attackerAbility || "No ability"} · {attacker.item ?? "No item"}</small></div></div>
            {attacker.megaForms.length ? <FieldSelect label="Form" value={resolvedAttackerFormChoice} options={[{ value: "Base", label: attacker.name }, ...attacker.megaForms.map((form) => ({ value: form.name, label: form.name }))]} onChange={setAttackerFormChoice} /> : null}
            {renderAbilityOverride(true)}
            <SearchSelect label="Move" value={resolvedMoveName} options={moveOptions.map((option) => option.name)} placeholder="Choose move" emptyText="No legal moves" onChange={setMoveName} />
            {move ? <div className="damage-move-summary"><span className={`type-pill type-${move.type.toLowerCase()}`}>{move.type}</span><strong>{move.category}</strong><span>{move.power ? `${move.power} power` : "Status"}</span><p>{move.description}</p></div> : null}
            {/* Associate readable label text with a form control. */}
            <label className="calc-number-field"><span>Move power</span><input type="number" min={0} max={999} value={movePower} onChange={(event) => move && setMovePowerOverride({ moveName: move.name, power: Math.max(0, Math.min(999, Number(event.target.value) || 0)) })} /></label>
            {/* Render the controls for weather, terrain, screens, and speed effects. */}
            <FieldSelect label="Attack stat stage" value={String(attackStage)} options={stageOptions} onChange={(stage) => setAttackStage(Number(stage))} />
            {attackerCondition ? attackerCondition.kind === "toggle" ? <label className="ability-condition"><span><strong>{attackerCondition.label}</strong><small>{attackerCondition.detail}</small></span><Switch checked={attackerScenario.active} onCheckedChange={(active) => setAttackerScenario({ ...attackerScenario, active })} /></label> : <FieldSelect label={attackerCondition.label} value={String(attackerScenario.count)} options={Array.from({ length: attackerCondition.max + 1 }, (_, count) => ({ value: String(count), label: String(count) }))} onChange={(count) => setAttackerScenario({ ...attackerScenario, count: Number(count) })} /> : null}
            </> : null}
          </> : renderOpponentControls(true)}
        </section>

        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="damage-result-card" aria-live="polite">
          {/* Render explanatory text in a paragraph. */}
          <p className="eyebrow">Damage result</p>
          {result && attacker && defender && move ? <>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="damage-result-names"><strong>{attackerForm?.name ?? attacker.name}</strong><span>uses</span><strong>{move.name}</strong><span>into</span><strong>{defenderForm?.name ?? defender.name}</strong></div>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="damage-range"><strong>{result.min}-{result.max}</strong><span>HP damage</span></div>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="damage-percent"><strong>{result.minPercent.toFixed(1)}%-{result.maxPercent.toFixed(1)}%</strong><span>of {result.maxHp} max HP</span></div>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="damage-hp-track"><span style={{ width: `${Math.max(0, 100 - Math.min(100, result.maxPercent))}%` }} /></div>
            {/* Render a small status label. */}
            <Badge className="damage-ko-badge">{result.koText}</Badge>
            {/* Render the dl component and pass the listed values through props. */}
            <dl className="damage-breakdown"><div><dt>Power</dt><dd>{result.power}</dd></div><div><dt>Attack</dt><dd>{result.attack}</dd></div><div><dt>Defense</dt><dd>{result.defense}</dd></div><div><dt>Typing</dt><dd>×{result.effectiveness}</dd></div></dl>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="applied-effects">{[...result.notes, ...result.attackerEffects, ...result.defenderEffects].filter((effect, index, all) => all.indexOf(effect) === index).map((effect) => <span key={effect}>{effect}</span>)}</div>
          </> : <p className="overview-empty-note">Choose a damaging move and a defender to calculate the matchup.</p>}
        </section>

        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="damage-side-card defender-card">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="damage-card-heading"><span>02</span><div><p className="eyebrow">{yourTeamAttacking ? "Opposing side" : "Your side"}</p><h2>Defender</h2></div></div>
          {yourTeamAttacking ? renderOpponentControls(false) : <>
            {/* Render a searchable selection control for this editable value. */}
            <SearchSelect label="Your team defender" value={resolvedDefenderChoice} options={teamChoices.map((entry) => entry.label)} placeholder="Choose defender" emptyText="No team Pokémon" onChange={chooseTeamDefender} />
            {defender ? <>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="damage-pokemon-heading"><div className="overview-pokemon-art">{(defenderForm?.spriteUrl ?? defender.spriteUrl) ? <img src={(defenderForm?.spriteUrl ?? defender.spriteUrl)!} alt="" /> : <span>?</span>}</div><div><h3>{defenderForm?.name ?? defender.name}</h3><TypeList types={defenderForm?.types ?? defender.types} /><small>{defenderAbility || "No ability"} · {defender.item ?? "No item"}</small></div></div>
            {defender.megaForms.length ? <FieldSelect label="Form" value={defenderFormChoice} options={[{ value: "Base", label: defender.name }, ...defender.megaForms.map((form) => ({ value: form.name, label: form.name }))]} onChange={setDefenderFormChoice} /> : null}
            {renderAbilityOverride(false)}
            <FieldSelect label="Defense stat stage" value={String(defenseStage)} options={stageOptions} onChange={(stage) => setDefenseStage(Number(stage))} />
            {defenderCondition ? defenderCondition.kind === "toggle" ? <label className="ability-condition"><span><strong>{defenderCondition.label}</strong><small>{defenderCondition.detail}</small></span><Switch checked={defenderScenario.active} onCheckedChange={(active) => setDefenderScenario({ ...defenderScenario, active })} /></label> : <FieldSelect label={defenderCondition.label} value={String(defenderScenario.count)} options={Array.from({ length: defenderCondition.max + 1 }, (_, count) => ({ value: String(count), label: String(count) }))} onChange={(count) => setDefenderScenario({ ...defenderScenario, count: Number(count) })} /> : null}
            </> : null}
          </>}
        </section>
      </div>

      {/* Start a semantic section that groups one related part of the feature. */}
      <section className="damage-conditions">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="damage-card-heading"><span>03</span><div><p className="eyebrow">Battle state</p><h2>Conditions</h2></div></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="damage-condition-selects">
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect label="Weather" value={weather} options={[{ value: "none", label: "Clear" }, { value: "sun", label: "Harsh sunlight" }, { value: "rain", label: "Rain" }, { value: "sand", label: "Sandstorm" }, { value: "snow", label: "Snow" }]} onChange={(value) => setWeather(value as Weather)} />
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect label="Terrain" value={terrain} options={[{ value: "none", label: "No terrain" }, { value: "electric", label: "Electric Terrain" }, { value: "grassy", label: "Grassy Terrain" }, { value: "psychic", label: "Psychic Terrain" }, { value: "misty", label: "Misty Terrain" }]} onChange={(value) => setTerrain(value as Terrain)} />
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect label="Defender screen" value={screens} options={[{ value: "none", label: "No screen" }, { value: "reflect", label: "Reflect" }, { value: "light-screen", label: "Light Screen" }, { value: "both", label: "Reflect + Light Screen" }, { value: "aurora-veil", label: "Aurora Veil" }]} onChange={(value) => setScreens(value as Screens)} />
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect label="Hits" value={String(hits)} options={Array.from({ length: 5 }, (_, index) => ({ value: String(index + 1), label: `${index + 1} hit${index ? "s" : ""}` }))} onChange={(value) => setHits(Number(value))} />
        </div>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="damage-switch-grid">
          {/* Associate readable label text with a form control. */}
          <label><span><strong>Critical hit</strong><small>Ignores harmful attack and helpful defense stages</small></span><Switch checked={critical} onCheckedChange={setCritical} /></label>
          {/* Associate readable label text with a form control. */}
          <label><span><strong>Spread move</strong><small>Applies the doubles spread modifier</small></span><Switch checked={spreadMove} onCheckedChange={setSpreadMove} /></label>
          {/* Associate readable label text with a form control. */}
          <label><span><strong>Helping Hand</strong><small>Boosts the attacker’s move</small></span><Switch checked={helpingHand} onCheckedChange={setHelpingHand} /></label>
          {/* Associate readable label text with a form control. */}
          <label><span><strong>Attacker burned</strong><small>Halves most physical attacks</small></span><Switch checked={burned} onCheckedChange={setBurned} /></label>
          {/* Associate readable label text with a form control. */}
          <FieldSelect label="Target status" value={targetStatus} options={[{ value: "none", label: "None" }, { value: "poison", label: "Poisoned" }, { value: "other", label: "Other status" }]} onChange={setTargetStatus} />
          {/* Associate readable label text with a form control. */}
          <label><span><strong>Target at full HP</strong><small>Applies Multiscale and Shadow Shield</small></span><Switch checked={targetHpPercent === 100} onCheckedChange={(full) => setTargetHpPercent(full ? 100 : 99)} /></label>
        </div>
        {/* Associate readable label text with a form control. */}
        <label className="target-hp-slider"><span><strong>Target current HP</strong><b>{targetHpPercent}%</b></span><Slider min={1} max={100} step={1} value={[targetHpPercent]} onValueChange={([value]) => { setTargetHpPercent(value); }} /></label>
        {/* Render explanatory text in a paragraph. */}
        {move?.name === "Electro Ball" && <>
          <FieldSelect label="Attacker Speed stage" value={String(attackerSpeedStage)} options={Array.from({ length: 13 }, (_, i) => ({ value: String(i - 6), label: String(i - 6) }))} onChange={(value) => setAttackerSpeedStage(Number(value))} />
          <FieldSelect label="Defender Speed stage" value={String(defenderSpeedStage)} options={Array.from({ length: 13 }, (_, i) => ({ value: String(i - 6), label: String(i - 6) }))} onChange={(value) => setDefenderSpeedStage(Number(value))} />
          <label><span>Attacker Tailwind</span><Switch checked={attackerTailwind} onCheckedChange={setAttackerTailwind} /></label>
          <label><span>Defender Tailwind</span><Switch checked={defenderTailwind} onCheckedChange={setDefenderTailwind} /></label>
          <label><span>Attacker paralyzed</span><Switch checked={attackerParalyzed} onCheckedChange={setAttackerParalyzed} /></label>
          <label><span>Defender paralyzed</span><Switch checked={defenderParalyzed} onCheckedChange={setDefenderParalyzed} /></label>
        </>}
        {move?.name === "Facade" && <label><span>Attacker poisoned or paralyzed</span><Switch checked={attackerStatused} onCheckedChange={setAttackerStatused} /></label>}
        <p className="field-control-note">Electro Ball uses effective Speed and the selected Speed conditions when Move power is 0. Enter a power value to override it. Other unsupported variable-power moves require a manual value.</p>
      </section>
    </section>
  );
}
