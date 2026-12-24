/** Rules shared by full-team validation and draft Showdown imports. */
export type ValidationIssue = { code: string; slot: number | null; message: string };
export type SetChoices = { name: string; ability: string | null; item: string | null; moves: Array<string | null>; sp: Record<string, number> };
export const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;

export function checkSetChoices(set: SetChoices, legal: { abilities: string[]; moves: string[]; items: string[] }, slot: number, requireComplete: boolean): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (code: string, message: string) => issues.push({ code, slot, message: `${set.name}: ${message}` });
  if ((set.ability && !legal.abilities.includes(set.ability)) || (requireComplete && !set.ability)) add("ability", "needs a legal ability.");
  if ((set.item && !legal.items.includes(set.item)) || (requireComplete && !set.item)) add("item", "needs a legal held item.");
  const moves = set.moves.filter((move): move is string => Boolean(move));
  if (moves.length > 4 || (requireComplete && moves.length !== 4)) add("move_count", "needs 4 moves.");
  if (new Set(moves).size !== moves.length) add("duplicate_move", "has a duplicate move.");
  for (const move of moves) if (!legal.moves.includes(move)) add("illegal_move", `cannot learn ${move} in Champions.`);
  const values = STAT_KEYS.map((key) => set.sp[key]);
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 32)) add("sp_value", "has an invalid SP value (0–32 per stat).");
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total > 66) add("sp_total", `has ${total} SP, above the 66 SP limit.`);
  return issues;
}
