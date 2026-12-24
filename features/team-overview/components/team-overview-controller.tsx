/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-overview/components/team-overview-controller.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/**
 * Team analysis screen for field effects, forms, weaknesses, coverage, and speed.
 *
 * Opponent state and session persistence live in the opponent-team feature.
 * This file owns field controls, derives analysis rows through pure battle math,
 * and renders them. That split keeps storage logic out of the visual layout.
 */
// This imports a component, hook, icon, type, or helper used in this file.
import { useState } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { ChevronDown, ChevronRight, Trash2 } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Badge } from "@/shared/ui/primitives/badge";
// This imports a component, hook, icon, type, or helper used in this file.
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/primitives/select";
// This imports a component, hook, icon, type, or helper used in this file.
import { Slider } from "@/shared/ui/primitives/slider";
// This imports a component, hook, icon, type, or helper used in this file.
import { Switch } from "@/shared/ui/primitives/switch";
// This imports a component, hook, icon, type, or helper used in this file.
import { FieldSelect } from "@/shared/battle/components/field-select";
// This imports a component, hook, icon, type, or helper used in this file.
import { abilityCondition, activeMegaForm, defensiveMultiplier, displayType, effectiveBattleStats, roleFor, selectedMegaForm } from "@/shared/battle/model/battle-calculations";
// This imports a component, hook, icon, type, or helper used in this file.
import { TypeList } from "@/shared/pokemon/components/type-list";
// This imports a component, hook, icon, type, or helper used in this file.
import {
  TYPE_ORDER,
  type AbilityScenarioMap,
  type BattleField,
  type ItemOption,
  type LegalPokemon,
  type Screens,
  type StatAlignment,
  type StatKey,
  type TeamPokemon,
  type Terrain,
  type Weather,
} from "@/shared/pokemon/model/types";
// This imports a component, hook, icon, type, or helper used in this file.
import { SearchSelect } from "@/shared/ui/search-select";
// This imports a component, hook, icon, type, or helper used in this file.
import type { useOpponentTeamController } from "@/features/opponent-team";

// ============================================================================
// MAIN FUNCTION: start here
// ============================================================================


// Displays team analysis, field effects, and the separately configurable speed matchup list.
export function TeamOverviewController({ team, roster, items, opponentsController }: {
  team: Array<TeamPokemon | null>;
  roster: LegalPokemon[];
  items: ItemOption[];
  opponentsController: ReturnType<typeof useOpponentTeamController>;
}) {
  // Remember the current field while this screen is open; setField updates it and redraws the screen.
  const [field, setField] = useState<BattleField>({
    weather: "none",
    terrain: "none",
    screens: "none",
    tailwind: false,
    trickRoom: false,
    magicRoom: false,
    suppressAbilities: false,
  });
  // Remember the current ability scenarios while this screen is open; setAbilityScenarios updates it and redraws the screen.
  const [abilityScenarios, setAbilityScenarios] = useState<AbilityScenarioMap>({});
  // Remember the current form selections while this screen is open; setFormSelections updates it and redraws the screen.
  const [formSelections, setFormSelections] = useState<Record<string, string>>({});
  // Remember the current opponent menu collapsed while this screen is open; setOpponentMenuCollapsed updates it and redraws the screen.
  const [opponentMenuCollapsed, setOpponentMenuCollapsed] = useState(false);
  const {
    opponents,
    opponentTailwind,
    setOpponentTailwind,
    opponentsReady,
    addingOpponent,
    opponentError,
    retryRestore,
    collapsedOpponents,
    addOpponent,
    updateOpponent,
    removeOpponent,
    toggleOpponent,
  } = opponentsController;

  // Use filter to keep only entries that pass this test.
  const selectedTeam = team.filter((pokemon): pokemon is TeamPokemon => Boolean(pokemon));

  // ============================================================================
  // HELPER FUNCTIONS: look up Pokémon form selections
  // ============================================================================


  // Uses a stable species key for the Overview's form preview choice.
  function formKey(pokemon: TeamPokemon) {
    // Return this value to the caller and end the current function.
    return `${pokemon.dexNumber}-${pokemon.name}`;
  }

  function formChoice(pokemon: TeamPokemon) {
    // Return this value to the caller and end the current function.
    return formSelections[formKey(pokemon)] ?? activeMegaForm(pokemon)?.name ?? "Base";
  }

  function overviewForm(pokemon: TeamPokemon) {
    // Return this value to the caller and end the current function.
    return selectedMegaForm(pokemon, formChoice(pokemon));
  }


  // ============================================================================
  // DERIVED DATA: calculate what the overview will display
  // ============================================================================

  // Derived team metrics power the Overview cards without duplicating state.
  const totalSp = selectedTeam.reduce((total, pokemon) => total + Object.values(pokemon.sp).reduce((sum, value) => sum + value, 0), 0);
  // Use filter to keep only entries that pass this test.
  const selectedMoves = selectedTeam.flatMap((pokemon) => pokemon.availableMoves.filter((move) => pokemon.moves.includes(move.name)));
  // Use filter to keep only entries that pass this test.
  const damagingMoves = selectedMoves.filter((move) => move.power > 0);
  // Use filter to keep only entries that pass this test.
  const coverageTypes = TYPE_ORDER.filter((type) => damagingMoves.some((move) => move.type.toLowerCase() === type));
  const activeFieldEffects = Number(field.weather !== "none") + Number(field.terrain !== "none") + Number(field.screens !== "none") + Number(field.tailwind) + Number(field.trickRoom) + Number(field.magicRoom) + Number(field.suppressAbilities);
  const sharedWeaknesses = TYPE_ORDER
    // Use map to convert each data entry into another value or rendered element.
    .map((type) => ({ type, count: selectedTeam.filter((pokemon) => defensiveMultiplier(pokemon, type, overviewForm(pokemon)) > 1).length }))
    // Use filter to keep only entries that pass this test.
    .filter((entry) => entry.count >= 2)
    .sort((first, second) => second.count - first.count || TYPE_ORDER.indexOf(first.type) - TYPE_ORDER.indexOf(second.type));
  // Use map to convert each data entry into another value or rendered element.
  const battleRows = selectedTeam.map((pokemon, index) => {
      const activeMega = overviewForm(pokemon);
      const ability = activeMega?.abilities[0] ?? pokemon.ability ?? "";
      const scenarioKey = `${index}-${pokemon.dexNumber}-${pokemon.name}-${ability}`;
      const scenario = abilityScenarios[scenarioKey] ?? { active: false, count: 0 };
      const calculated = effectiveBattleStats(pokemon, field, scenario, 0, activeMega);
      // Return this value to the caller and end the current function.
      return {
        pokemon,
        formName: activeMega?.name ?? pokemon.name,
        formChoice: formChoice(pokemon),
        form: activeMega,
        ability,
        scenarioKey,
        scenario,
        condition: abilityCondition(ability),
        ...calculated,
      };
    });
  // Use map to convert each data entry into another value or rendered element.
  const opponentRows = opponents.map((entry) => ({
    ...effectiveBattleStats(entry.pokemon, { ...field, tailwind: opponentTailwind }, entry.scenario, entry.stage),
    pokemon: entry.pokemon,
    formName: activeMegaForm(entry.pokemon)?.name ?? entry.pokemon.name,
    side: "Opponent",
    rowKey: `opponent-${entry.id}`,
  }));
  // Use map to convert each data entry into another value or rendered element.
  const speedOrder = [...battleRows.map((row, index) => ({ ...row, side: "Your team", rowKey: `team-${index}` })), ...opponentRows].sort((first, second) => {
    const firstSpeed = first.effective?.spe ?? -1;
    const secondSpeed = second.effective?.spe ?? -1;
    // Check this condition and take the following branch only when it is true.
    if (firstSpeed < 0) return 1;
    // Check this condition and take the following branch only when it is true.
    if (secondSpeed < 0) return -1;
    // Return this value to the caller and end the current function.
    return field.trickRoom ? firstSpeed - secondSpeed : secondSpeed - firstSpeed;
  });
  const statEntries: Array<[StatKey, string]> = [["hp", "HP"], ["atk", "Atk"], ["def", "Def"], ["spa", "SpA"], ["spd", "SpD"], ["spe", "Spe"]];

  // ============================================================================
  // RENDER: JSX returned by the main component
  // ============================================================================


  // Return the JSX below. React converts this description into the visible interface.
  return (
    <section className="overview-page">
      {/* Group the enclosed elements for layout and styling. */}
      <div className="overview-heading">
        {/* Group the enclosed elements for layout and styling. */}
        <div><p className="eyebrow">Current team</p><h1>Overview</h1><p>Set the field, then compare normal stats with battle-effective stats.</p></div>
        {/* Render a small status label. */}
        <Badge className="overview-live-badge">{selectedTeam.length} / 6 Pokémon</Badge>
      </div>

      {/* Start a semantic section that groups one related part of the feature. */}
      <section className="field-control-panel">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="field-control-heading"><div><p className="eyebrow">Battle state</p><h2>Field conditions</h2></div><button type="button" onClick={() => { setField({ weather: "none", terrain: "none", screens: "none", tailwind: false, trickRoom: false, magicRoom: false, suppressAbilities: false }); setAbilityScenarios({}); }}>Clear field</button></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="field-select-grid">
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect
            label="Weather"
            value={field.weather}
            options={[{ value: "none", label: "Clear" }, { value: "sun", label: "Harsh sunlight" }, { value: "rain", label: "Rain" }, { value: "sand", label: "Sandstorm" }, { value: "snow", label: "Snow" }]}
            onChange={(weather) => setField((current) => ({ ...current, weather: weather as Weather }))}
          />
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect
            label="Terrain"
            value={field.terrain}
            options={[{ value: "none", label: "No terrain" }, { value: "electric", label: "Electric Terrain" }, { value: "grassy", label: "Grassy Terrain" }, { value: "psychic", label: "Psychic Terrain" }, { value: "misty", label: "Misty Terrain" }]}
            onChange={(terrain) => setField((current) => ({ ...current, terrain: terrain as Terrain }))}
          />
          {/* Render the controls for weather, terrain, screens, and speed effects. */}
          <FieldSelect
            label="Your screens"
            value={field.screens}
            options={[{ value: "none", label: "No screens" }, { value: "reflect", label: "Reflect" }, { value: "light-screen", label: "Light Screen" }, { value: "both", label: "Reflect + Light Screen" }, { value: "aurora-veil", label: "Aurora Veil" }]}
            onChange={(screens) => setField((current) => ({ ...current, screens: screens as Screens }))}
          />
        </div>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="field-switch-grid">
          {/* Associate readable label text with a form control. */}
          <label><span><strong>Tailwind</strong><small>Double your team’s Speed</small></span><Switch checked={field.tailwind} onCheckedChange={(tailwind) => setField((current) => ({ ...current, tailwind }))} /></label>
          <label><span><strong>Trick Room</strong><small>Show slower Pokémon first</small></span><Switch checked={field.trickRoom} onCheckedChange={(trickRoom) => setField((current) => ({ ...current, trickRoom }))} /></label>
          <label><span><strong>Magic Room</strong><small>Suppress held-item effects</small></span><Switch checked={field.magicRoom} onCheckedChange={(magicRoom) => setField((current) => ({ ...current, magicRoom }))} /></label>
          <label><span><strong>Neutralizing Gas</strong><small>Suppress ability effects</small></span><Switch checked={field.suppressAbilities} onCheckedChange={(suppressAbilities) => setField((current) => ({ ...current, suppressAbilities }))} /></label>
        </div>
        {/* Render explanatory text in a paragraph. */}
        <p className="field-control-note">Numeric stat and stat-stage effects are applied below. Move power, healing, accuracy, priority, and screen damage reduction do not change the displayed stat number.</p>
      </section>

      {/* Group the enclosed elements for layout and styling. */}
      <div className="overview-metrics" aria-label="Team totals">
        {/* Group the enclosed elements for layout and styling. */}
        <div><span>Stat Points</span><strong>{totalSp}</strong><small>of {selectedTeam.length * 66} available</small></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div><span>Moves selected</span><strong>{selectedMoves.length}</strong><small>of {selectedTeam.length * 4} slots</small></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div><span>Attack types</span><strong>{coverageTypes.length}</strong><small>damaging coverage</small></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div><span>Field effects</span><strong>{activeFieldEffects}</strong><small>currently applied</small></div>
      </div>

      {/* Group the enclosed elements for layout and styling. */}
      <div className="overview-grid">
        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="overview-panel overview-battle-panel">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="overview-panel-heading"><div><p className="eyebrow">Stat comparison</p><h2>Battle-effective stats</h2></div><span>Level 50</span></div>
          {/* Group the enclosed elements for layout and styling. */}
          <div className="battle-stat-list">
            {battleRows.map(({ pokemon, formName, formChoice: selectedFormChoice, form, ability, scenarioKey, scenario, condition, pre, effective, effects }) => (
              <article className="battle-stat-card" key={`${pokemon.dexNumber}-${pokemon.name}`}>
                {/* Group the enclosed elements for layout and styling. */}
                <div className="battle-stat-title"><div><strong>{formName}</strong><small>{ability || "No ability"} · {pokemon.item ?? "No item"}</small></div><TypeList types={form?.types ?? pokemon.types} /></div>
                {pokemon.megaForms.length ? <div className="overview-form-toggle"><FieldSelect label="Battle form" value={selectedFormChoice} options={[{ value: "Base", label: pokemon.name }, ...pokemon.megaForms.map((mega) => ({ value: mega.name, label: mega.name }))]} onChange={(nextForm) => setFormSelections((current) => ({ ...current, [formKey(pokemon)]: nextForm }))} /></div> : null}
                {condition ? (
                  <div className="ability-condition">
                    {/* Render a small inline text value or icon wrapper. */}
                    <span><strong>{condition.label}</strong><small>{condition.detail}</small></span>
                    {condition.kind === "toggle" ? (
                      <Switch
                        checked={scenario.active}
                        onCheckedChange={(active) => setAbilityScenarios((current) => ({ ...current, [scenarioKey]: { ...scenario, active } }))}
                        aria-label={`${ability}: ${condition.label}`}
                      />
                    ) : (
                      <Select
                        value={String(scenario.count)}
                        onValueChange={(value) => setAbilityScenarios((current) => ({ ...current, [scenarioKey]: { ...scenario, count: Number(value) } }))}
                      >
                        {/* Render the SelectTrigger component and pass the listed values through props. */}
                        <SelectTrigger aria-label={`${ability}: ${condition.label}`}><SelectValue /></SelectTrigger>
                        {/* Render the SelectContent component and pass the listed values through props. */}
                        <SelectContent>{Array.from({ length: condition.max + 1 }, (_, count) => <SelectItem value={String(count)} key={count}>{count}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                  </div>
                ) : null}
                {pre && effective ? (
                  <div className="battle-stat-scroll">
                    {/* Group the enclosed elements for layout and styling. */}
                    <div className="battle-stat-table">
                      {/* Group the enclosed elements for layout and styling. */}
                      <div className="battle-stat-row battle-stat-head"><span>Stat set</span>{statEntries.map(([stat, label]) => <b key={stat}>{label}</b>)}</div>
                      {/* Group the enclosed elements for layout and styling. */}
                      <div className="battle-stat-row"><span>Pre ability/item</span>{statEntries.map(([stat]) => <b key={stat}>{pre[stat]}</b>)}</div>
                      {/* Group the enclosed elements for layout and styling. */}
                      <div className="battle-stat-row effective-stat-row"><span>Effective</span>{statEntries.map(([stat]) => <b className={effective[stat] !== pre[stat] ? "changed-stat" : ""} key={stat}>{effective[stat]}</b>)}</div>
                    </div>
                  </div>
                ) : <p className="overview-empty-note">Stats are still loading.</p>}
                {/* Group the enclosed elements for layout and styling. */}
                <div className="applied-effects">{effects.length ? effects.map((effect) => <span key={effect}>{effect}</span>) : <em>No direct stat modifiers active</em>}</div>
              </article>
            ))}
          </div>
        </section>

        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="overview-panel overview-roster-panel">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="overview-panel-heading"><div><p className="eyebrow">Sets at a glance</p><h2>Team roster</h2></div><span>{selectedTeam.length} members</span></div>
          {/* Group the enclosed elements for layout and styling. */}
          <div className="overview-team-cards">
            {selectedTeam.map((pokemon) => {
              const activeMega = overviewForm(pokemon);
              const formName = activeMega?.name ?? pokemon.name;
              const types = activeMega?.types ?? pokemon.types;
              const spriteUrl = activeMega?.spriteUrl ?? pokemon.spriteUrl;
              const moves = pokemon.moves.filter((move): move is string => Boolean(move));
              const usedSp = Object.values(pokemon.sp).reduce((sum, value) => sum + value, 0);
              return (
                <article className="overview-pokemon-card" key={`${pokemon.dexNumber}-${pokemon.name}`}>
                  {/* Group the enclosed elements for layout and styling. */}
                  <div className="overview-pokemon-top">
                    {/* Group the enclosed elements for layout and styling. */}
                    <div className="overview-pokemon-art">{spriteUrl ? <img src={spriteUrl} alt="" /> : <span>?</span>}</div>
                    {/* Group the enclosed elements for layout and styling. */}
                    <div><small>#{String(pokemon.dexNumber).padStart(4, "0")}{activeMega ? " · Mega active" : ""}</small><h3>{formName}</h3><TypeList types={types} /></div>
                  </div>
                  {/* Group the enclosed elements for layout and styling. */}
                  <div className="overview-set-meta"><span>{roleFor(pokemon)}</span><span>{usedSp} / 66 SP</span></div>
                  {/* Render the dl component and pass the listed values through props. */}
                  <dl className="overview-set-details">
                    {/* Group the enclosed elements for layout and styling. */}
                    <div><dt>Ability</dt><dd>{activeMega?.abilities[0] ?? pokemon.ability ?? "Not selected"}</dd></div>
                    {/* Group the enclosed elements for layout and styling. */}
                    <div><dt>Item</dt><dd>{pokemon.item ?? "Not selected"}</dd></div>
                  </dl>
                  {/* Group the enclosed elements for layout and styling. */}
                  <div className="overview-moves">{moves.length ? moves.map((move) => <span key={move}>{move}</span>) : <em>No moves selected</em>}</div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="overview-panel">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="overview-panel-heading"><div><p className="eyebrow">Defense</p><h2>Shared weaknesses</h2></div></div>
          {sharedWeaknesses.length ? (
            <div className="weakness-list">
              {sharedWeaknesses.map(({ type, count }) => (
                <div key={type}><span className={`type-pill type-${type}`}>{displayType(type)}</span><strong>{count}</strong><small>team members weak</small></div>
              ))}
            </div>
          ) : <p className="overview-empty-note">No type is hitting two current team members super effectively.</p>}
          {/* Render explanatory text in a paragraph. */}
          <p className="overview-note">Current Mega forms are used when a matching stone is equipped.</p>
        </section>

        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="overview-panel">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="overview-panel-heading"><div><p className="eyebrow">Offense</p><h2>Move coverage</h2></div><span>{damagingMoves.length} attacks</span></div>
          {coverageTypes.length ? <div className="coverage-list">{coverageTypes.map((type) => <span className={`type-pill type-${type}`} key={type}>{displayType(type)}</span>)}</div> : <p className="overview-empty-note">Select damaging moves to build the coverage map.</p>}
          {/* Render explanatory text in a paragraph. */}
          <p className="overview-note">Status moves are excluded from offensive coverage.</p>
        </section>

        {/* Start a semantic section that groups one related part of the feature. */}
        <section className="overview-panel overview-speed-panel">
          {/* Group the enclosed elements for layout and styling. */}
          <div className="overview-panel-heading"><div><p className="eyebrow">Effective Speed</p><h2>{field.trickRoom ? "Trick Room order" : "Speed order"}</h2></div><span>{field.trickRoom ? "Slower moves first" : "Faster moves first"}</span></div>
          {/* Group the enclosed elements for layout and styling. */}
          <div className={`speed-comparison-layout ${opponentMenuCollapsed ? "opponents-collapsed" : ""}`}>
          {/* Render supporting information beside the main workflow. */}
          <aside className="opponent-controls" aria-label="Opposing Pokémon controls">
            {/* Group the enclosed elements for layout and styling. */}
            <div className="opponent-menu-heading">
              {/* Render a heading for this card or result. */}
              <h3>Opposing Pokémon</h3>
              {/* Render a clickable HTML button and connect its event handler. */}
              <button type="button" aria-expanded={!opponentMenuCollapsed} aria-label={opponentMenuCollapsed ? "Expand opposing Pokémon menu" : "Collapse opposing Pokémon menu"} onClick={() => setOpponentMenuCollapsed((collapsed) => !collapsed)}>
                {opponentMenuCollapsed ? <ChevronRight /> : <ChevronDown />}
              </button>
            </div>
            {!opponentMenuCollapsed ? <>
            {/* Render a searchable selection control for this editable value. */}
            <SearchSelect label="Add opponent" value={null} options={roster.filter((option) => !opponents.some((entry) => entry.pokemon.dexNumber === option.dexNumber)).map((option) => option.name)} placeholder={!opponentsReady ? "Restoring opponents..." : addingOpponent ? "Loading opponent..." : "Search opposing Pokémon"} emptyText="No Pokémon found" disabled={!opponentsReady || addingOpponent || opponents.length >= 6 || !roster.length} onChange={(name) => { const option = roster.find((entry) => entry.name === name); if (option) void addOpponent(option); }} />
            {opponentError ? <p role="alert">{opponentError} <button type="button" onClick={retryRestore}>Retry saved opponents</button></p> : null}
            {/* Associate readable label text with a form control. */}
            <label className="ability-condition"><span>Opposing Tailwind</span><Switch checked={opponentTailwind} onCheckedChange={setOpponentTailwind} /></label>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="opponent-grid">
              {opponents.map((entry) => {
                const pokemon = entry.pokemon;
                const mega = activeMegaForm(pokemon);
                const ability = mega?.abilities[0] ?? pokemon.ability ?? "";
                const condition = abilityCondition(ability);
                const speedAbilities = ["chlorophyll", "swift swim", "sand rush", "slush rush", "surge surfer", "unburden", "quick feet", "speed boost", "motor drive", "steadfast", "weak armor", "battle bond", "protosynthesis", "quark drive"];
                const stones = new Set(pokemon.megaForms.flatMap((form) => form.stones));
                const itemOptions = items.filter((item) => !item.isMegaStone || stones.has(item.name)).sort((a, b) => Number(stones.has(b.name)) - Number(stones.has(a.name)) || a.name.localeCompare(b.name));
                const setPokemon = (updates: Partial<TeamPokemon>) => updateOpponent(entry.id, { pokemon: { ...pokemon, ...updates } });
                const collapsed = collapsedOpponents.has(entry.id);
                return <article className={`opponent-card ${collapsed ? "collapsed-opponent" : ""}`} key={entry.id}>
                  {/* Group the enclosed elements for layout and styling. */}
                  <div className="battle-stat-title">
                    {(mega?.spriteUrl ?? pokemon.spriteUrl) ? <img className="opponent-art" src={(mega?.spriteUrl ?? pokemon.spriteUrl)!} alt="" /> : null}
                    {/* Render the strong component and pass the listed values through props. */}
                    <strong>{mega?.name ?? pokemon.name}</strong>
                    {/* Render a small inline text value or icon wrapper. */}
                    <span className="opponent-card-actions">
                      {/* Render a clickable HTML button and connect its event handler. */}
                      <button type="button" aria-expanded={!collapsed} aria-label={collapsed ? `Expand opposing ${pokemon.name}` : `Collapse opposing ${pokemon.name}`} onClick={() => toggleOpponent(entry.id)}>{collapsed ? <ChevronRight /> : <ChevronDown />}</button>
                      {/* Render a clickable HTML button and connect its event handler. */}
                      <button type="button" aria-label={`Remove opposing ${pokemon.name}`} onClick={() => removeOpponent(entry.id)}><Trash2 /></button>
                    </span>
                  </div>
                  {!collapsed ? <>
                  {/* Render the controls for weather, terrain, screens, and speed effects. */}
                  <FieldSelect label="Speed nature" value={pokemon.alignment} options={[{ value: "Timid", label: "+ Speed (×1.1)" }, { value: "Serious", label: "Normal Speed" }, { value: "Brave", label: "− Speed (×0.9)" }]} onChange={(alignment) => setPokemon({ alignment: alignment as StatAlignment })} />
                  {/* Associate readable label text with a form control. */}
                  <label className="opponent-sp"><span>Speed SP: {pokemon.sp.spe} / 32</span><Slider min={0} max={32} step={1} value={[pokemon.sp.spe]} onValueChange={([spe]) => setPokemon({ sp: { ...pokemon.sp, spe } })} aria-label={`${pokemon.name} Speed SP`} /></label>
                  {/* Render the controls for weather, terrain, screens, and speed effects. */}
                  <FieldSelect label="Speed boosts / drops" value={String(entry.stage)} options={Array.from({ length: 13 }, (_, index) => ({ value: String(index - 6), label: index === 6 ? "0 (neutral)" : `${index > 6 ? "+" : ""}${index - 6}` }))} onChange={(stage) => updateOpponent(entry.id, { stage: Number(stage) })} />
                  {mega ? <p>Ability: {ability}</p> : <SearchSelect label="Ability" value={pokemon.ability} options={pokemon.availableAbilities} placeholder="Choose ability" emptyText="No abilities available" onChange={(next) => updateOpponent(entry.id, { pokemon: { ...pokemon, ability: next }, scenario: { active: false, count: 0 } })} />}
                  {condition && speedAbilities.includes(ability.toLowerCase()) ? condition.kind === "toggle" ? <label className="ability-condition"><span>{condition.label}</span><Switch checked={entry.scenario.active} onCheckedChange={(active) => updateOpponent(entry.id, { scenario: { ...entry.scenario, active } })} /></label> : <FieldSelect label={condition.label} value={String(entry.scenario.count)} options={Array.from({ length: condition.max + 1 }, (_, count) => ({ value: String(count), label: String(count) }))} onChange={(count) => updateOpponent(entry.id, { scenario: { ...entry.scenario, count: Number(count) } })} /> : null}
                  <SearchSelect label="Held item" value={pokemon.item} options={itemOptions.map((item) => item.name)} placeholder="No item" emptyText="No items found" onChange={(item) => updateOpponent(entry.id, { pokemon: { ...pokemon, item }, scenario: { active: false, count: 0 } })} />
                  </> : null}
                </article>;
              })}
            </div>
            </> : null}
          </aside>
          {/* Group the enclosed elements for layout and styling. */}
          <div className="speed-list">
            {speedOrder.map(({ pokemon, formName, effective, side, rowKey, effects }) => (
              <div className={side === "Opponent" ? "opponent-speed-row" : ""} key={rowKey}>
                {/* Render a small inline text value or icon wrapper. */}
                <span className="speed-rank">{speedOrder.findIndex((row) => row.effective?.spe === effective?.spe) + 1}</span>
                {/* Group the enclosed elements for layout and styling. */}
                <div><strong>{formName} · {side}{effective && speedOrder.some((row) => row.rowKey !== rowKey && row.effective?.spe === effective.spe) ? " · Speed tie" : ""}</strong><small>{pokemon.alignment} · {pokemon.sp.spe} Speed SP</small><small>{effects.filter((effect) => /Speed|suppressed|consumed|lost/.test(effect)).join(" · ")}</small></div>
                {/* Render the b component and pass the listed values through props. */}
                <b>{effective?.spe ?? "..."}</b>
              </div>
            ))}
          </div>
          </div>
        </section>
      </div>
    </section>
  );
}

