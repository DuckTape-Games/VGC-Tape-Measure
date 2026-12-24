/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-builder/components/team-slot.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** One of the six team-builder cards, including every editable set field. */
// This imports a component, hook, icon, type, or helper used in this file.
import { ArrowRight, Plus, Trash2, Zap } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Badge } from "@/shared/ui/primitives/badge";
// This imports a component, hook, icon, type, or helper used in this file.
import { alignmentLabel } from "@/shared/battle/model/battle-calculations";
// This imports a component, hook, icon, type, or helper used in this file.
import { FormCard } from "@/shared/pokemon/components/form-card";
// This imports a component, hook, icon, type, or helper used in this file.
import { STAT_ALIGNMENTS } from "@/shared/pokemon/model/types";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { ItemOption, TeamPokemon } from "@/shared/pokemon/model/types";
import type { TeamEdits } from "@/features/team-builder/model/team-state";
// This imports a component, hook, icon, type, or helper used in this file.
import { SearchSelect } from "@/shared/ui/search-select";
// This imports a component, hook, icon, type, or helper used in this file.
import { StatPointsEditor } from "@/shared/pokemon/components/stat-points-editor";

export function TeamSlot({ number, pokemon, itemOptions, onRemove, onChoose, onUpdate }: {
  number: number;
  pokemon: TeamPokemon | null;
  itemOptions: ItemOption[];
  onRemove: () => void;
  onChoose: () => void;
  // Editors can change choices, never the catalog identity or fetched stats.
  onUpdate: (updates: TeamEdits) => void;
}) {
  // This early return handles an empty slot. The rest of the component can then
  // safely treat pokemon as a complete TeamPokemon instead of null.
  if (!pokemon) {
    // Return the JSX below. React converts this description into the visible interface.
    return (
      <button className="team-slot" type="button" aria-label={`Add Pokémon to slot ${number}`} onClick={onChoose}>
        {/* Render a small inline text value or icon wrapper. */}
        <span className="slot-number">0{number}</span>
        {/* Render a small inline text value or icon wrapper. */}
        <span className="slot-plus" aria-hidden="true"><Plus /></span>
        {/* Render a small inline text value or icon wrapper. */}
        <span className="slot-copy"><strong>Add Pokémon</strong><small>Choose from the search menu</small></span>
        {/* Render the ArrowRight component and pass the listed values through props. */}
        <ArrowRight className="slot-arrow" aria-hidden="true" />
      </button>
    );
  }

  // flatMap collects every stone array into one flat list. Set gives fast `has`
  // checks and automatically removes duplicate names.
  const specificMegaStones = new Set(pokemon.megaForms.flatMap((form) => form.stones));
  const visibleItemOptions = itemOptions
    .filter((item) => !item.isMegaStone || specificMegaStones.has(item.name))
    // sort puts this Pokémon's Mega Stones first, then sorts names alphabetically.
    .sort((first, second) => Number(specificMegaStones.has(second.name)) - Number(specificMegaStones.has(first.name)) || first.name.localeCompare(second.name));
  // `?? null` keeps a real match, but converts undefined from find into null.
  const activeMega = pokemon.megaForms.find((form) => pokemon.item && form.stones.includes(pokemon.item)) ?? null;
  const selectedMoveSet = new Set(pokemon.moves.filter((move): move is string => Boolean(move)));
  const selectedItem = visibleItemOptions.find((item) => item.name === pokemon.item);
  const itemDescription = selectedItem?.description || (activeMega ? `${pokemon.item} allows ${pokemon.name} to Mega Evolve into ${activeMega.name}.` : null);

  return (
    // Template literals use backticks and ${...} to insert a calculated value.
    <article className={`team-slot filled-slot ${activeMega ? "mega-slot" : ""}`}>
      {/* Render a small inline text value or icon wrapper. */}
      <span className="slot-number">0{number}</span>
      {/* Group the enclosed elements for layout and styling. */}
      <div className="slot-body">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="slot-toolbar">
          {/* Group the enclosed elements for layout and styling. */}
          <div><small>#{String(pokemon.dexNumber).padStart(4, "0")} · {pokemon.form}</small><h3>{pokemon.name}</h3></div>
          {/* Returning null from a JSX expression displays nothing. */}
          {activeMega ? <Badge className="mega-badge"><Zap /> Mega active</Badge> : null}
          {/* Render a clickable HTML button and connect its event handler. */}
          <button className="remove-pokemon" type="button" aria-label={`Remove ${pokemon.name}`} onClick={onRemove}><Trash2 /></button>
        </div>

        {/* Group the enclosed elements for layout and styling. */}
        <div className={`form-showcase ${activeMega ? "has-mega" : ""}`}>
          {/* Render one base or Mega Pokémon form. */}
          <FormCard name={pokemon.name} label={activeMega ? "Base form" : pokemon.form} types={pokemon.types} ability={pokemon.ability} stats={pokemon.stats} spread={pokemon.sp} alignment={pokemon.alignment} spriteUrl={pokemon.spriteUrl} loading={pokemon.spriteLoading} />
          {activeMega ? <FormCard name={activeMega.name} label="Mega form" types={activeMega.types} ability={activeMega.abilities[0] ?? null} stats={activeMega.stats} spread={pokemon.sp} alignment={pokemon.alignment} spriteUrl={activeMega.spriteUrl} /> : null}
        </div>

        {/* Nested ternaries select exactly one state: loading, error, or editor. */}
        {pokemon.optionsLoading ? <div className="options-loading"><span className="art-loading" /> Loading set options...</div> : pokemon.optionsError ? <p className="options-error">{pokemon.optionsError}</p> : (
          <div className="set-editor">
            {/* Group the enclosed elements for layout and styling. */}
            <div className="set-main-fields">
              {/* Render a searchable selection control for this editable value. */}
              <SearchSelect
                label="Stat alignment"
                value={pokemon.alignment}
                options={STAT_ALIGNMENTS.map((alignment) => alignment.name)}
                placeholder="Choose alignment"
                emptyText="No alignments found"
                formatOption={alignmentLabel}
                onChange={(alignment) => onUpdate({ alignment: STAT_ALIGNMENTS.find((option) => option.name === alignment)?.name ?? "Serious" })}
              />
              {/* Render a searchable selection control for this editable value. */}
              <SearchSelect label="Ability" value={pokemon.ability} options={pokemon.availableAbilities} placeholder="Choose ability" emptyText="No abilities found" onChange={(ability) => onUpdate({ ability })} />
              {/* Render a searchable selection control for this editable value. */}
              <SearchSelect label="Held item" value={pokemon.item} options={visibleItemOptions.map((item) => item.name)} placeholder="Choose item" emptyText="No items found" onChange={(item) => onUpdate({ item })} />
            </div>
            {/* Render explanatory text in a paragraph. */}
            <p className="stat-system-note">Level 50 · max IVs · SP is applied before Stat Alignment and rounded down.</p>
            {itemDescription ? <p className="item-description">{itemDescription}</p> : null}
            {/* Group the enclosed elements for layout and styling. */}
            <div className="usage-summary" aria-live="polite">
              {/* Render the strong component and pass the listed values through props. */}
              <strong>Current Doubles usage</strong>
              {pokemon.usageLoading ? <span>Loading usage suggestions...</span> : pokemon.usageError ? (
                <span>{pokemon.usageError}</span>
              ) : pokemon.usage && (pokemon.usage.abilities[0] || pokemon.usage.items[0] || pokemon.usage.moves[0]) ? (
                <>
                  {/* Render a small inline text value or icon wrapper. */}
                  <span>{pokemon.usage.abilities[0] ? `Ability: ${pokemon.usage.abilities[0].name} ${pokemon.usage.abilities[0].percentage}` : ""}</span>
                  {/* Render a small inline text value or icon wrapper. */}
                  <span>{pokemon.usage.items[0] ? `Item: ${pokemon.usage.items[0].name} ${pokemon.usage.items[0].percentage}` : ""}</span>
                  {/* Render a small inline text value or icon wrapper. */}
                  <span>{pokemon.usage.moves[0] ? `Move: ${pokemon.usage.moves[0].name} ${pokemon.usage.moves[0].percentage}` : ""}</span>
                </>
              ) : <span>No usage suggestions are available for this Pokémon.</span>}
            </div>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="move-grid">
              {/* map converts the four stored move values into four editor rows. */}
              {pokemon.moves.map((move, moveIndex) => {
                const selectedMove = pokemon.availableMoves.find((option) => option.name === move);
                return (
                  <div className="move-field" key={moveIndex}>
                    {/* onChange builds a new moves array. The inner map replaces
                        only this position and keeps every other move unchanged. */}
                    {/* Render a searchable selection control for this editable value. */}
                    <SearchSelect
                      label={`Move ${moveIndex + 1}`}
                      value={move}
                      options={pokemon.availableMoves.filter((option) => option.name === move || !selectedMoveSet.has(option.name)).map((option) => option.name)}
                      placeholder="Choose move"
                      emptyText="No legal moves found"
                      onChange={(nextMove) => onUpdate({ moves: pokemon.moves.map((current, index) => index === moveIndex ? nextMove : current) })}
                    />
                    {selectedMove ? <div className="move-description"><span><b className={`move-type type-${selectedMove.type.toLowerCase()}`}>{selectedMove.type}</b><b>{selectedMove.category}</b><b>{selectedMove.power ? `${selectedMove.power} power` : "Status"}</b><b>{selectedMove.pp} PP</b></span><p>{selectedMove.description}</p></div> : null}
                  </div>
                );
              })}
            </div>
            {/* Render controls for distributing the Pokémon's SP. */}
            <StatPointsEditor spread={pokemon.sp} onChange={(sp) => onUpdate({ sp })} />
          </div>
        )}
      </div>
    </article>
  );
}

