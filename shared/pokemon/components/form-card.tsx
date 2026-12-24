/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/pokemon/components/form-card.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** Displays one base or Mega form with its types, ability, and calculated stats. */
// This imports a component, hook, icon, type, or helper used in this file.
import { StatLine } from "@/shared/pokemon/components/stat-line";
// This imports a component, hook, icon, type, or helper used in this file.
import { TypeList } from "@/shared/pokemon/components/type-list";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { SpSpread, StatAlignment, Stats } from "@/shared/pokemon/model/types";

export function FormCard({ name, label, types, ability, stats, spread, alignment, spriteUrl, loading }: {
  name: string;
  label: string;
  types: string[];
  ability: string | null;
  stats: Stats | null;
  spread: SpSpread;
  alignment: StatAlignment;
  spriteUrl: string | null;
  loading?: boolean;
}) {
  // Return the JSX below. React converts this description into the visible interface.
  return (
    <section className="form-card">
      {/* Group the enclosed elements for layout and styling. */}
      <div className="form-heading">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="pokemon-art">
          {loading ? <span className="art-loading" aria-label="Loading Pokémon artwork" /> : spriteUrl ? <img src={spriteUrl} alt={`${name} official artwork`} /> : <span className="art-fallback">?</span>}
        </div>
        {/* Group the enclosed elements for layout and styling. */}
        <div><small>{label}</small><strong>{name}</strong><TypeList types={types} /></div>
      </div>
      {ability ? <p className="form-ability"><span>Ability</span>{ability}</p> : null}
      {stats ? <p className="stat-caption"><span>Level 50 stats</span><small>Max IVs</small></p> : null}
      {/* Render the StatLine component and pass the listed values through props. */}
      <StatLine stats={stats} spread={spread} alignment={alignment} />
    </section>
  );
}

