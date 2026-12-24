/** Validation against the pinned Showdown Champions snapshot, not the live simulator. */
import { CHAMPIONS_FORMAT, CHAMPIONS_ITEMS, CHAMPIONS_POKEMON_BY_NAME, CHAMPIONS_REVISION } from "@/features/champions-data/server";
import { checkSetChoices, STAT_KEYS, type SetChoices, type ValidationIssue } from "./set-legality";

export type TeamSetInput = SetChoices;
export type TeamValidationResult = { valid: boolean; format: typeof CHAMPIONS_FORMAT; revision: string; errors: string[]; issues: ValidationIssue[] };

/** Reject malformed JSON shapes before any rule is allowed to read nested data. */
export function decodeValidationRequest(input: unknown): { team: TeamSetInput[] | null; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const body = input as { team?: unknown } | null;
  if (!body || typeof body !== "object" || !Array.isArray(body.team)) {
    return { team: null, issues: [{ code: "request_shape", slot: null, message: "Invalid team array." }] };
  }
  const team: TeamSetInput[] = [];
  for (const [slot, raw] of body.team.entries()) {
    const set = raw as Partial<TeamSetInput> | null;
    if (!set || typeof set !== "object" || Array.isArray(set) || typeof set.name !== "string" || !(typeof set.ability === "string" || set.ability === null) || !(typeof set.item === "string" || set.item === null) || !Array.isArray(set.moves) || set.moves.length > 4 || set.moves.some((move) => !(typeof move === "string" || move === null)) || !set.sp || typeof set.sp !== "object" || Array.isArray(set.sp) || Object.keys(set.sp).length !== 6 || Object.keys(set.sp).some((key) => !STAT_KEYS.includes(key as typeof STAT_KEYS[number])) || STAT_KEYS.some((key) => !Number.isInteger(set.sp![key]))) {
      issues.push({ code: "set_shape", slot, message: `Slot ${slot + 1} has malformed choices, moves, or SP values.` });
    } else team.push(set as TeamSetInput);
  }
  return { team: issues.length ? null : team, issues };
}

/** A complete team requires six sets; imports explicitly allow partial drafts. */
export function validateTeam(team: TeamSetInput[]): TeamValidationResult {
  const issues: ValidationIssue[] = [];
  if (team.length !== 6) issues.push({ code: "team_size", slot: null, message: `Regulation M-D requires 6 Pokémon; this team has ${team.length}.` });
  const speciesSeen = new Set<string>();
  const itemsSeen = new Set<string>();
  for (const [slot, set] of team.entries()) {
    const pokemon = CHAMPIONS_POKEMON_BY_NAME.get(set.name);
    if (!pokemon) {
      issues.push({ code: "species", slot, message: `${set.name || `Slot ${slot + 1}`} is not legal in ${CHAMPIONS_FORMAT.name}.` });
      continue;
    }
    if (speciesSeen.has(pokemon.baseSpecies)) issues.push({ code: "species_clause", slot, message: `${set.name} breaks Species Clause.` });
    speciesSeen.add(pokemon.baseSpecies);
    if (set.item && itemsSeen.has(set.item)) issues.push({ code: "item_clause", slot, message: `${set.item} is duplicated and breaks Item Clause.` });
    if (set.item) itemsSeen.add(set.item);
    issues.push(...checkSetChoices(set, {
      abilities: Object.values(pokemon.abilities),
      moves: pokemon.moves.map((move) => move.name),
      items: CHAMPIONS_ITEMS.filter((item) => !item.isMegaStone || Boolean((item.megaStone as Record<string, string> | null)?.[pokemon.name])).map((item) => item.name),
    }, slot, true));
  }
  return { valid: issues.length === 0, format: CHAMPIONS_FORMAT, revision: CHAMPIONS_REVISION, issues, errors: issues.map((issue) => issue.message) };
}
