/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/pokemon/components/stat-line.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** Renders all six level-50 stats after SP and Stat Alignment are applied. */
// This imports a component, hook, icon, type, or helper used in this file.
import { calculatedStat } from "@/shared/battle/model/battle-calculations";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { SpSpread, StatAlignment, StatKey, Stats } from "@/shared/pokemon/model/types";

export function StatLine({ stats, spread, alignment }: { stats: Stats | null; spread: SpSpread; alignment: StatAlignment }) {
  // Check this condition and take the following branch only when it is true.
  if (!stats) return null;
  const entries: Array<[StatKey, string]> = [["hp", "HP"], ["atk", "Atk"], ["def", "Def"], ["spa", "SpA"], ["spd", "SpD"], ["spe", "Spe"]];
  // Return the JSX below. React converts this description into the visible interface.
  return (
    <div className="stat-line" aria-label={`Level 50 stats with ${alignment} alignment`}>
      {entries.map(([stat, label]) => (
        <span key={stat}>
          {/* Render the small component and pass the listed values through props. */}
          <small>{label}</small>
          {/* Render the strong component and pass the listed values through props. */}
          <strong>{calculatedStat(stats, spread, alignment, stat)}</strong>
          {/* Render the em component and pass the listed values through props. */}
          <em>Base {stats[stat]}</em>
        </span>
      ))}
    </div>
  );
}

