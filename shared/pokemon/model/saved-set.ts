import { STAT_ALIGNMENTS, type SavedTeamPokemon, type SpSpread } from "./types";

// Both storage formats contain user choices, not trusted catalog records.
// Preserve unknown move/item names; only the catalog can tell if they are legal.
export function decodeSavedSet(raw: unknown): SavedTeamPokemon | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const d = row.d ?? row.dexNumber;
  const n = row.n ?? row.name;
  if (typeof d !== "number" || !Number.isSafeInteger(d) || d < 1 || typeof n !== "string" || !n.trim()) return null;
  const nameOrNull = (value: unknown) => typeof value === "string" && value.trim() ? value : null;
  const moves = row.m ?? row.moves;
  const points = row.s ?? row.sp;
  const spread: SpSpread = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  for (const key of Object.keys(spread) as (keyof SpSpread)[]) {
    // Older opponent sessions stored just a single Speed SP number.
    const value = points && typeof points === "object" ? (points as Record<string, unknown>)[key] : key === "spe" ? points : 0;
    if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 32) spread[key] = value;
  }
  return { d, n, a: nameOrNull(row.a ?? row.ability), i: nameOrNull(row.i ?? row.item),
    m: Array.from({ length: 4 }, (_, i) => nameOrNull(Array.isArray(moves) ? moves[i] : null)),
    s: spread, l: STAT_ALIGNMENTS.find((entry) => entry.name === (row.l ?? row.alignment))?.name ?? "Serious" };
}
