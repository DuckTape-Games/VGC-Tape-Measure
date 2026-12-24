/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/pokemon/components/type-list.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** Small reusable list of color-coded Pokémon type labels. */
export function TypeList({ types }: { types: string[] }) {
  // Return this JSX element as the component's visible output.
  return <span className="type-list">{types.map((type) => <span className={`type-pill type-${type.toLowerCase()}`} key={type}>{type}</span>)}</span>;
}

