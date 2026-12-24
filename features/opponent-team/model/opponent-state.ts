import type { SpeedOpponent } from "../hooks/opponent-team-controller";

/** A delayed add must not append to a replacement, full team, or duplicate. */
export function appendOpponentIfCurrent(current: SpeedOpponent[], entry: SpeedOpponent, startedAt: number, generation: number): SpeedOpponent[] {
  if (startedAt !== generation || current.length >= 6 || current.some((existing) => existing.pokemon.dexNumber === entry.pokemon.dexNumber)) return current;
  return [...current, entry];
}
