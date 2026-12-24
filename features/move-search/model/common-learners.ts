import type { MoveSearchEntry } from "./types";

// Keep the first move's ordering. Compare by Showdown ID so distinct forms stay distinct.
export function commonLearners(moves: Pick<MoveSearchEntry, "pokemon">[], ability?: Pick<MoveSearchEntry, "pokemon">) {
  // Start with actual ability holders, so a Mega ability never appears on the base form.
  const [first, ...others] = ability ? [ability, ...moves] : moves;
  if (!first) return [];
  const groups = others.map((move) => new Set(move.pokemon.map((mon) => mon.showdownId)));
  return first.pokemon.filter((mon) => groups.every((group) => group.has(mon.learnsetId ?? mon.showdownId)));
}
