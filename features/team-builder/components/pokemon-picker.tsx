/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-builder/components/pokemon-picker.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** Search control that adds one currently available Pokémon to the next empty slot. */
// This imports a component, hook, icon, type, or helper used in this file.
import { useRef, useState } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Plus, RotateCcw } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Button } from "@/shared/ui/primitives/button";
// This imports a component, hook, icon, type, or helper used in this file.
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/shared/ui/primitives/combobox";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { LegalPokemon } from "@/shared/pokemon/model/types";

// The first object destructures the props by name. The second object after `:`
// is the TypeScript type that documents what the parent must provide.
export function PokemonPicker({ options, loading, error, disabled, onRetry, onSelect }: {
  options: LegalPokemon[];
  loading: boolean;
  error: string | null;
  disabled: boolean;
  // `() => void` means a function with no arguments and no returned value.
  onRetry: () => void;
  // This callback requires one LegalPokemon argument.
  onSelect: (pokemon: LegalPokemon) => void;
}) {
  // Remember the current value while this screen is open; setValue updates it and redraws the screen.
  const [value, setValue] = useState<LegalPokemon | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);

  // Return the JSX below. React converts this description into the visible interface.
  return (
    <section className="pokemon-picker" ref={anchorRef}>
      {/* Group the enclosed elements for layout and styling. */}
      <div className="picker-copy">
        {/* Render a small inline text value or icon wrapper. */}
        <span className="picker-icon" aria-hidden="true"><Plus /></span>
        {/* Group the enclosed elements for layout and styling. */}
        <div><p className="eyebrow">Add a team member</p><h2>Find a legal Pokémon</h2></div>
      </div>

      {/* JSX attributes such as items, value, and disabled are props passed into
          the Combobox component. Boolean(error) changes null to false and an
          error message to true. */}
      {/* Render the searchable combobox container. */}
      <Combobox
        items={options}
        value={value}
        disabled={disabled || loading || Boolean(error)}
        itemToStringLabel={(pokemon: LegalPokemon) => `#${String(pokemon.dexNumber).padStart(4, "0")} ${pokemon.name}`}
        onValueChange={(pokemon) => {
          // This arrow function is not run while rendering. Combobox saves it and
          // calls it later when the selection changes.
          if (!pokemon) return;
          setValue(null);
          onSelect(pokemon);
        }}
      >
        {/* Render the text field used to search combobox options. */}
        <ComboboxInput
          className="pokemon-search"
          placeholder={loading ? "Loading legal roster..." : disabled ? "Team is full" : "Search by name or Pokédex number..."}
          aria-label="Search legal Pokémon"
          showClear
        />
        {/* Render the popup containing matching options. */}
        <ComboboxContent anchor={anchorRef} className="pokemon-menu">
          {/* Render the ComboboxEmpty component and pass the listed values through props. */}
          <ComboboxEmpty>No legal Pokémon found.</ComboboxEmpty>
          {/* Render the list of matching combobox choices. */}
          <ComboboxList>
            {/* ComboboxList uses a render function. It calls this function for
                each option and displays the JSX returned below. */}
            {(pokemon: LegalPokemon) => (
              <ComboboxItem key={`${pokemon.dexNumber}-${pokemon.name}`} value={pokemon} className="pokemon-option">
                {/* Render a small inline text value or icon wrapper. */}
                <span className="option-dex">#{String(pokemon.dexNumber).padStart(4, "0")}</span>
                {/* Render a small inline text value or icon wrapper. */}
                <span className="option-name">{pokemon.name}</span>
                {/* Render a small inline text value or icon wrapper. */}
                <span className="option-types">{pokemon.types.join(" / ")}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      {/* Group the enclosed elements for layout and styling. */}
      <div className="picker-meta" aria-live="polite">
        {/* A ternary chooses one of two visible branches. This branch shows the
            retry control when error contains text. */}
        {error ? (
          <span className="picker-error">
            {error}
            {/* Render the shared Button component and pass its action through props. */}
            <Button type="button" variant="outline" size="sm" onClick={onRetry}><RotateCcw /> Retry roster</Button>
          </span>
        ) : <span>{loading ? "Checking the current Champions roster" : `${options.length} legal options available in Pokédex order`}</span>}
        {/* Render a small inline text value or icon wrapper. */}
        <span>Species Clause enforced</span>
      </div>
    </section>
  );
}

