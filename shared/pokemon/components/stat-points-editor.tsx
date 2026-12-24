/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/pokemon/components/stat-points-editor.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** Six-stat SP editor that enforces 32 per stat and 66 total. */
// This imports a component, hook, icon, type, or helper used in this file.
import { Slider } from "@/shared/ui/primitives/slider";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { SpSpread, StatKey } from "@/shared/pokemon/model/types";

export function StatPointsEditor({ spread, onChange }: { spread: SpSpread; onChange: (spread: SpSpread) => void }) {
  const fields: Array<[StatKey, string]> = [["hp", "HP"], ["atk", "Attack"], ["def", "Defense"], ["spa", "Sp. Atk"], ["spd", "Sp. Def"], ["spe", "Speed"]];
  // Use reduce to combine all entries into one result.
  const total = Object.values(spread).reduce((sum, value) => sum + value, 0);
  const remaining = 66 - total;

  // Clamp by both the 32-point stat cap and the Pokémon's remaining SP budget.
  function setStat(stat: StatKey, requested: number) {
    const allowedMaximum = Math.min(32, spread[stat] + remaining);
    const value = Math.max(0, Math.min(allowedMaximum, Math.round(requested)));
    onChange({ ...spread, [stat]: value });
  }

  // Return the JSX below. React converts this description into the visible interface.
  return (
    <section className="sp-editor">
      {/* Group the enclosed elements for layout and styling. */}
      <div className="sp-heading">
        {/* Group the enclosed elements for layout and styling. */}
        <div><span>Stat Points</span><small>32 max per stat</small></div>
        {/* Render the strong component and pass the listed values through props. */}
        <strong>{total} / 66 SP</strong>
      </div>
      {/* Group the enclosed elements for layout and styling. */}
      <div className="sp-grid">
        {fields.map(([stat, label]) => {
          const max = Math.min(32, spread[stat] + remaining);
          return (
            <label className="sp-field" key={stat}>
              {/* Render a small inline text value or icon wrapper. */}
              <span><strong>{label}</strong><input type="number" min={0} max={max} value={spread[stat]} aria-label={`${label} SP`} onChange={(event) => setStat(stat, Number(event.target.value))} /></span>
              {/* Render a draggable numeric slider. */}
              <Slider min={0} max={max} step={1} value={[spread[stat]]} onValueChange={(value) => setStat(stat, value[0])} aria-label={`${label} SP`} />
            </label>
          );
        })}
      </div>
      {/* Render explanatory text in a paragraph. */}
      <p className={remaining ? "sp-remaining" : "sp-remaining sp-complete"}>{remaining} SP remaining</p>
    </section>
  );
}

