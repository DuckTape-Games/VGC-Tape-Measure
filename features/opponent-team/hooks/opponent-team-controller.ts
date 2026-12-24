/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/opponent-team/hooks/opponent-team-controller.ts
 *
 * This is a custom React hook. It groups state and side effects for one workflow.
 * useState remembers values. useEffect runs synchronization work after rendering.
 * The returned object gives a component both current data and actions it can call.
 */
// This tells the framework that hooks and browser APIs in this file run on the client.
"use client";

/**
 * Owns the opponent side used by speed comparison and Showdown export.
 *
 * The overview component only renders controls. This hook handles the harder
 * state path: restore session data, revalidate it against the current catalog,
 * apply imported sets, save later edits, and expose the current team upstream.
 */
// This imports behavior or data defined in another module.
import { useEffect, useRef, useState } from "react";
import { createPendingPokemon } from "@/features/champions-data";
import { appendOpponentIfCurrent } from "@/features/opponent-team/model/opponent-state";
// This imports behavior or data defined in another module.
import { decodeSavedSet } from "@/shared/pokemon/model/saved-set";
// This imports only TypeScript descriptions, so it adds no browser code.
import type {
  AbilityScenario,
  ItemOption,
  LegalPokemon,
  SpSpread,
  StatAlignment,
  SavedTeamPokemon,
  TeamPokemon,
} from "@/shared/pokemon/model/types";

// Declare a TypeScript shape or restricted set of values.
export type SpeedOpponent = {
  id: number;
  pokemon: TeamPokemon;
  stage: number;
  scenario: AbilityScenario;
};

// Declare a TypeScript shape or restricted set of values.
type SavedSpeedOpponent = {
  d: number;
  n: string;
  a: string | null;
  i: string | null;
  s: number | SpSpread;
  m?: Array<string | null>;
  l: StatAlignment;
  g: number;
  c: AbilityScenario;
};

// Declare a TypeScript shape or restricted set of values.
type SavedOpponentSession = { opponents: SavedSpeedOpponent[]; tailwind: boolean };

const OPPONENT_SESSION_KEY = "vgc_tape_measure_opponents_v1";

// Declare a TypeScript shape or restricted set of values.
type UseOpponentTeamOptions = {
  roster: LegalPokemon[];
  items: ItemOption[];
  hydrate: (pokemon: LegalPokemon, saved?: SavedTeamPokemon) => Promise<TeamPokemon>;
};

export function useOpponentTeamController({
  roster,
  items,
  hydrate,
}: UseOpponentTeamOptions) {
  // Remember the current opponents while this screen is open; setOpponents updates it and redraws the screen.
  const [opponents, setOpponents] = useState<SpeedOpponent[]>([]);
  // Remember the current opponent tailwind while this screen is open; setOpponentTailwind updates it and redraws the screen.
  const [opponentTailwind, setOpponentTailwind] = useState(false);
  // Remember the current opponents ready while this screen is open; setOpponentsReady updates it and redraws the screen.
  const [opponentsReady, setOpponentsReady] = useState(false);
  // Remember the current adding opponent while an asynchronous action is in progress; setAddingOpponent updates it and redraws the screen.
  const [addingOpponent, setAddingOpponent] = useState(false);
  // Remember the current opponent error to explain a failed or completed action to the user; setOpponentError updates it and redraws the screen.
  const [opponentError, setOpponentError] = useState("");
  // Create a Set to store unique values and perform fast membership checks.
  const [collapsedOpponents, setCollapsedOpponents] = useState<Set<number>>(new Set());
  // Keep the latest next opponent id across renders without triggering an extra render.
  const nextOpponentId = useRef(0);
  const generation = useRef(0);
  const replacementVersion = useRef(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const [editRevision, setEditRevision] = useState(0);
  const [restoreRetry, setRestoreRetry] = useState(0);

  // Refs keep the newest callbacks available without restarting the one-time
  // restore effect whenever a parent component renders.
  const hydrateRef = useRef(hydrate);
  // Keep the latest imported applied ref across renders without triggering an extra render.

  // Run this synchronization effect after React commits a render.
  useEffect(() => { hydrateRef.current = hydrate; }, [hydrate]);
  // Run this synchronization effect after React commits a render.

  // Restore happens once after the catalog is ready. An active import wins over
  // older session data, and ready state prevents a later import clear from
  // accidentally restoring the old session again.
  useEffect(() => {
    // Check this rule and enter the block only when it is true.
    if (!roster.length || opponentsReady) return;
    let cancelled = false;
    const restoreGeneration = generation.current;

    async function restoreOpponents() {
      let readable = true;
      try {
        const stored = sessionStorage.getItem(OPPONENT_SESSION_KEY);
        // Check this rule and enter the block only when it is true.
        if (!stored) return;
        const saved = JSON.parse(stored) as SavedOpponentSession | SavedSpeedOpponent[];
        // Check this rule and enter the block only when it is true.
        const rows = Array.isArray(saved) ? saved : saved?.opponents;
        if (!Array.isArray(rows)) throw new Error("Unreadable opponent session");

        // Transform each array entry and collect the transformed entries in a new array.
        const restored = (await Promise.all(rows.slice(0, 6).map(async (raw) => {
          // Legacy sessions sometimes stored the expanded Pokémon inside each row.
          if (!raw || typeof raw !== "object") return null;
          const expanded = raw as SavedSpeedOpponent & { pokemon?: TeamPokemon; stage?: number; scenario?: AbilityScenario };
          const entry = decodeSavedSet(expanded.pokemon ?? expanded);
          if (!entry) return null;
          const stage = Math.max(-6, Math.min(6, Math.trunc(Number(expanded.g ?? expanded.stage) || 0)));
          const setting = expanded.c ?? expanded.scenario;
          const scenario = { active: setting?.active === true, count: Math.max(0, Math.min(6, Math.trunc(Number(setting?.count) || 0))) };
          const option = roster.find((pokemon) => (
            pokemon.dexNumber === entry.d && (pokemon.name === entry.n || pokemon.aliases?.includes(entry.n))
          ));
          // Check this rule and enter the block only when it is true.
          const savedChoices = entry;
          if (!option) return {
            id: 0,
            pokemon: { ...createPendingPokemon({ showdownId: entry.n.toLowerCase().replace(/[^a-z0-9]/g, ""), name: entry.n, dexNumber: entry.d, types: [], form: "Base", abilities: {}, championsVerified: false }, savedChoices), optionsLoading: false, spriteLoading: false, usageLoading: false, optionsError: "Saved opponent could not be found. Retry or replace it." },
            stage, scenario,
          } satisfies SpeedOpponent;

          try {
            // Pause this async function until the Promise settles.
            const pokemon = await hydrateRef.current(option, savedChoices);
            // Keep the submitted item even if it has disappeared from the catalog.
            const validItem = !entry.i || items.some((item) => item.name === entry.i && (!item.isMegaStone || pokemon.megaForms.some((form) => form.stones.includes(item.name))));
            return { id: 0, stage, scenario, pokemon: { ...pokemon, optionsError: pokemon.optionsError ?? (validItem ? null : "Saved item unavailable in this snapshot.") } } satisfies SpeedOpponent;
          } catch {
            // One stale set should not prevent the other saved opponents loading.
            return { id: 0, pokemon: { ...createPendingPokemon(option, savedChoices), optionsLoading: false, spriteLoading: false, usageLoading: false, optionsError: "Saved opponent could not be loaded. Retry or replace it." }, stage, scenario } satisfies SpeedOpponent;
          }
        }))).filter((entry): entry is SpeedOpponent => Boolean(entry));

        // Check this rule and enter the block only when it is true.
        if (!cancelled && generation.current === restoreGeneration) {
          restored.forEach((entry) => { entry.id = ++nextOpponentId.current; });
          setOpponents(restored);
          setOpponentTailwind(Boolean(!Array.isArray(saved) && saved.tailwind));
          if (restored.some((entry) => entry.pokemon.optionsError)) setOpponentError("Some saved opponents could not be resolved. Their choices remain in this session.");
        }
      } catch {
        readable = false;
        // Leave unreadable sessions in storage so a transient error cannot erase them.
        if (!cancelled && generation.current === restoreGeneration) setOpponentError("Saved opponents could not be read. Retry restoration or replace the team.");
      } finally {
        // Check this rule and enter the block only when it is true.
        if (!cancelled && generation.current === restoreGeneration && readable) setOpponentsReady(true);
      }
    }

    void restoreOpponents();
    // Finish this function and give this value to its caller.
    return () => { cancelled = true; };
  }, [items, opponentsReady, roster, restoreRetry]);

  // Save editable choices only. Full catalog data is refreshed on restoration.
  useEffect(() => {
    // Check this rule and enter the block only when it is true.
    if (!opponentsReady || editRevision === 0) return;
    const saved: SavedOpponentSession = {
      tailwind: opponentTailwind,
      // Transform each array entry and collect the transformed entries in a new array.
      opponents: opponents.map((entry) => ({
        d: entry.pokemon.dexNumber,
        n: entry.pokemon.name,
        a: entry.pokemon.ability,
        i: entry.pokemon.item,
        s: entry.pokemon.sp,
        m: entry.pokemon.moves,
        l: entry.pokemon.alignment,
        g: entry.stage,
        c: entry.scenario,
      })),
    };
    // If another render supersedes this one, only write the newest session.
    let current = true;
    queueMicrotask(() => {
      if (!current) return;
      try {
        sessionStorage.setItem(OPPONENT_SESSION_KEY, JSON.stringify(saved));
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    });
    return () => { current = false; };
  }, [opponentTailwind, opponents, opponentsReady, editRevision]);

  // Replacement immediately invalidates both restore and any pending add.
  function replaceTeam(importedTeam: TeamPokemon[]) {
    replacementVersion.current += 1;
    generation.current += 1;
    const next = importedTeam.slice(0, 6).map((pokemon) => ({
      id: ++nextOpponentId.current,
      pokemon,
      stage: 0,
      scenario: { active: false, count: 0 },
    }));
    setOpponents(next);
    setOpponentError("");
    // Create a Set to store unique values and perform fast membership checks.
    setCollapsedOpponents(new Set());
    setOpponentsReady(true);
    setEditRevision((revision) => revision + 1);
  }

  function retryRestore() {
    if (saveFailed) return;
    replacementVersion.current += 1;
    setOpponentsReady(false);
    setOpponentError("");
    setRestoreRetry((retry) => retry + 1);
  }

  async function addOpponent(option: LegalPokemon) {
    // Check this rule and enter the block only when it is true.
    if (!opponentsReady || addingOpponent || opponents.length >= 6 || opponents.some((entry) => entry.pokemon.dexNumber === option.dexNumber)) return;
    const addGeneration = replacementVersion.current;
    setAddingOpponent(true);
    setOpponentError("");
    try {
      // Pause this async function until the Promise settles.
      const pokemon = await hydrateRef.current(option);
      // Check this rule and enter the block only when it is true.
      if (!pokemon.stats || pokemon.optionsError) throw new Error("Options unavailable");
      if (replacementVersion.current !== addGeneration) return;
      const id = ++nextOpponentId.current;
      setOpponents((current) => appendOpponentIfCurrent(current, { id, pokemon, stage: 0, scenario: { active: false, count: 0 } }, addGeneration, replacementVersion.current));
      setEditRevision((revision) => revision + 1);
      return id;
    } catch {
      if (replacementVersion.current === addGeneration) setOpponentError("Could not load this opponent. Please select it again to retry.");
    } finally {
      setAddingOpponent(false);
    }
  }

  function updateOpponent(id: number, updates: Partial<Omit<SpeedOpponent, "id">>) {
    generation.current += 1;
    setOpponentsReady(true);
    // Transform each array entry and collect the transformed entries in a new array.
    setOpponents((current) => current.map((entry) => entry.id === id ? { ...entry, ...updates } : entry));
    setEditRevision((revision) => revision + 1);
  }

  function removeOpponent(id: number) {
    generation.current += 1;
    setOpponentsReady(true);
    // Keep only array entries for which this callback returns true.
    setOpponents((current) => current.filter((entry) => entry.id !== id));
    setEditRevision((revision) => revision + 1);
  }

  function toggleOpponent(id: number) {
    setCollapsedOpponents((current) => {
      // Create a Set to store unique values and perform fast membership checks.
      const next = new Set(current);
      // Check this rule and enter the block only when it is true.
      if (next.has(id)) next.delete(id);
      else next.add(id);
      // Finish this function and give this value to its caller.
      return next;
    });
  }

  function updateTailwind(value: boolean) {
    if (!opponentsReady) return;
    setOpponentTailwind(value);
    setEditRevision((revision) => revision + 1);
  }

  // Finish this function and give this value to its caller.
  return {
    opponents,
    opponentTailwind,
    setOpponentTailwind: updateTailwind,
    opponentsReady,
    addingOpponent,
    opponentError,
    saveFailed,
    retrySave: () => setEditRevision((revision) => revision + 1),
    collapsedOpponents,
    addOpponent,
    updateOpponent,
    removeOpponent,
    toggleOpponent,
    replaceTeam,
    retryRestore,
  };
}
