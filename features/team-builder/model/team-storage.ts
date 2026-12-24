/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-builder/model/team-storage.ts
 *
 * This is pure model logic. It changes or checks data without drawing UI or using
 * browser storage. TypeScript types describe allowed shapes and disappear at build
 * time. Pure functions are easier to test because the same input gives the same output.
 */
/**
 * Browser storage for the user's six team slots.
 *
 * Only the choices the user can edit are saved. Large catalog data such as
 * stats and learnsets is loaded again from the current Champions snapshot.
 * This keeps the cookie small and prevents old legality data from surviving a
 * future catalog update.
 */
// This type-only import gives TypeScript names for checking, but adds no runtime code.
import type { SavedTeamPokemon, TeamPokemon } from "@/shared/pokemon/model/types";

import { decodeSavedSet } from "@/shared/pokemon/model/saved-set";

const TEAM_COOKIE_NAME = "vgc_tape_measure_team_v1";
// Multiplication is evaluated immediately: seconds × minutes × hours × days.
const TEAM_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function readSavedTeam(): Array<SavedTeamPokemon | null> | null {
  // Browser cookies are one string. Find this app's entry before decoding it.
  // A template literal uses backticks and inserts a value inside ${...}.
  const cookie = document.cookie.split("; ").find((entry) => entry.startsWith(`${TEAM_COOKIE_NAME}=`));
  // Check this condition and run the following block only when it is true.
  if (!cookie) return null;

  // Try work that may fail so the catch block can handle the failure safely.
  try {
    // A broken or manually edited cookie should act like no saved team.
    // decodeURIComponent reverses cookie-safe escaping. JSON.parse changes the
    // saved text back into arrays and objects.
    const parsed = JSON.parse(decodeURIComponent(cookie.slice(TEAM_COOKIE_NAME.length + 1)));
    // Return this value to the function that called the current function.
    // Older exports wrapped the slots in a team property. Both compact cookie
    // entries and expanded TeamPokemon-style entries remain readable.
    const slots = Array.isArray(parsed) ? parsed : parsed?.team;
    if (!Array.isArray(slots)) throw new Error("Invalid saved team");
    return slots.slice(0, 6).map(decodeSavedSet);
  } catch {
    // JSON.parse throws when the cookie is damaged. Returning null tells the app
    // to start with a clean team instead of crashing.
    return null;
  }
}

export function saveTeamCookie(team: Array<TeamPokemon | null>) {
  // Short property names keep six complete sets within normal cookie limits.
  // The return type after the arrow's parentheses documents what each map call
  // produces. The ternary converts an empty slot to null.
  const saved = team.map((pokemon): SavedTeamPokemon | null => pokemon ? ({
    d: pokemon.dexNumber,
    n: pokemon.name,
    a: pokemon.ability,
    i: pokemon.item,
    m: pokemon.moves,
    s: pokemon.sp,
    l: pokemon.alignment,
  }) : null);

  // JSON.stringify changes arrays and objects into text. encodeURIComponent makes
  // that text safe inside the single cookie string understood by the browser.
  const encoded = encodeURIComponent(JSON.stringify(saved));
  // Assigning document.cookie can fail silently when cookies are blocked or the
  // browser rejects a large value. Read this cookie back before saying it saved.
  document.cookie = `${TEAM_COOKIE_NAME}=${encoded}; Max-Age=${TEAM_COOKIE_MAX_AGE}; Path=/; SameSite=Lax; Secure`;
  const stored = document.cookie.split("; ").find((entry) => entry.startsWith(`${TEAM_COOKIE_NAME}=`));
  if (stored !== `${TEAM_COOKIE_NAME}=${encoded}`) {
    throw new Error("Your team could not be saved in this browser. Check that cookies are enabled, then retry.");
  }
}
