/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-builder/hooks/team-controller.ts
 *
 * This is a custom React hook. It groups state and side effects for one workflow.
 * useState remembers values. useEffect runs synchronization work after rendering.
 * The returned object gives a component both current data and actions it can call.
 */
// This tells the framework that hooks and browser APIs in this file run on the client.
"use client";

/** Owns user-team restoration, persistence, and every team mutation. */
// This imports behavior or data defined in another module.
import { useCallback, useEffect, useRef, useState } from "react";
// This imports only TypeScript descriptions, so it adds no browser code.
import type { LegalPokemon, SavedTeamPokemon } from "@/shared/pokemon/model/types";
// This imports behavior or data defined in another module.
import { createPendingPokemon, hydratePokemon } from "@/features/champions-data";
// This imports behavior or data defined in another module.
import { readSavedTeam, saveTeamCookie } from "@/features/team-builder/model/team-storage";
// This imports behavior or data defined in another module.
import {
  createEmptyTeam,
  canApplyRestore,
  updateTeamState,
  // Declare a TypeScript shape or restricted set of values.
  type TeamAction,
  type TeamEdits,
  // Declare a TypeScript shape or restricted set of values.
  type TeamSlots,
} from "@/features/team-builder/model/team-state";

export function useTeamController(roster: LegalPokemon[], catalogReady: boolean) {
  // TeamSlots is always a six-entry array. Passing a function to useState means
  // React calls createEmptyTeam only for the first render, not every render.
  const [team, setTeam] = useState<TeamSlots>(() => createEmptyTeam());
  // Remember the current ready while this screen is open; setReady updates it and redraws the screen.
  const [ready, setReady] = useState(false);
  // A save failure does not remove the current team. It stays editable in memory.
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveAttempt, setSaveAttempt] = useState(0);
  // Restoring is read-only. Only an intentional edit/import increments this.
  const [editRevision, setEditRevision] = useState(0);
  const [unresolvedSlots, setUnresolvedSlots] = useState<number[]>([]);
  const savedDraft = useRef<Array<SavedTeamPokemon | null> | null>(null);

  // A blocked cookie read can be retried without writing an empty draft.
  const [restoreError, setRestoreError] = useState("");
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  // State is best for values shown by the UI. Refs are best for current values
  // needed inside delayed async work. Updating a ref does not trigger a render.
  const teamRef = useRef(team);
  // Keep the latest ready ref across renders without triggering an extra render.
  const readyRef = useRef(false);

  // Each slot gets a version number. If a request started at version 2 but the
  // slot is version 3 when it finishes, that response is old and must be ignored.
  const slotVersions = useRef(Array.from({ length: 6 }, () => 0));
  const slotLoadTokens = useRef(Array.from({ length: 6 }, () => 0));
  const generation = useRef(0);

  // All callers use this function, so imports and delayed hydration cannot
  // bypass the same slot-version checks used by normal edits.
  const applyAction = useCallback((action: TeamAction, changedSlots: number[], intentional = true) => {
    // `for...of` visits every number in changedSlots. `.current` is the value
    // stored by a ref. `+= 1` adds one and stores the result back.
    // A whole-team import can supersede a restore. A single-slot action cannot erase unseen slots.
    if (intentional && action.type !== "replace" && !readyRef.current) return teamRef.current;
    for (const index of changedSlots) {
      // Check this rule and enter the block only when it is true.
      if (index >= 0 && index < slotVersions.current.length) slotVersions.current[index] += 1;
      if (intentional && action.type !== "edit-slot" && index >= 0 && index < 6) slotLoadTokens.current[index] += 1;
    }
    const nextTeam = updateTeamState(teamRef.current, action);
    // Keep the non-rendering ref and rendering state synchronized.
    teamRef.current = nextTeam;
    setTeam(nextTeam);
    setUnresolvedSlots(nextTeam.flatMap((entry, index) => entry?.optionsError ? [index] : []));
    if (intentional) {
      generation.current += 1;
      setRestoreError("");
      readyRef.current = true;
      setReady(true);
      setEditRevision((revision) => revision + 1);
    }
    // Finish this function and give this value to its caller.
    return nextTeam;
  }, []);

  // Memoize this callback until one of its listed dependencies changes.
  const replaceTeam = useCallback((nextTeam: TeamSlots) => {
    applyAction({ type: "replace", team: nextTeam }, [0, 1, 2, 3, 4, 5]);
  }, [applyAction]);

  // Restore only after the roster exists. A later roster retry cannot replace
  // a team the user has already restored or edited.
  useEffect(() => {
    // A bare `return` ends the effect early. `||` means "or."
    if (!catalogReady || readyRef.current) return;

    // The cleanup function below changes active to false when this effect is no
    // longer current. Delayed work checks it before changing React state.
    let active = true;
    const startedAt = generation.current;

    async function restore() {
      setRestoreError("");
      const savedTeam = savedDraft.current ?? readSavedTeam();
      savedDraft.current = savedTeam;
      // Check this rule and enter the block only when it is true.
      if (savedTeam) {
        // Promise.all waits until all six async slot restorations finish. map-like
        // Array.from creates one Promise for every slot index.
        const restored = await Promise.all(Array.from({ length: 6 }, async (_, index) => {
          const saved = savedTeam[index];
          // Check this rule and enter the block only when it is true.
          if (!saved) return null;
          // Select the first array entry that satisfies this callback.
          const pokemon = roster.find((option) => (
            // `?.` safely checks aliases when the optional array exists.
            option.dexNumber === saved.d && (option.name === saved.n || option.aliases?.includes(saved.n))
          ));
          // This ternary hydrates a match or stores null when the saved entry is stale.
          // Keep an unmatched entry visible and its cookie untouched. A later
          // catalog retry may resolve it, or the user can replace/remove it.
          if (!pokemon) {
            return { ...createPendingPokemon({ showdownId: saved.n.toLowerCase().replace(/[^a-z0-9]/g, ""), name: saved.n, dexNumber: saved.d, types: [], form: "Base", abilities: {}, championsVerified: false }, saved), optionsLoading: false, spriteLoading: false, usageLoading: false, optionsError: "This saved Pokémon was not found in the current catalog. Keep this draft or replace it." };
          }
          return hydratePokemon(pokemon, saved).catch(() => ({ ...createPendingPokemon(pokemon, saved), optionsLoading: false, spriteLoading: false, usageLoading: false, optionsError: "Could not load this saved set. Retry the roster or replace it." }));
        }));
        // Check this rule and enter the block only when it is true.
        if (canApplyRestore(startedAt, generation.current, active, readyRef.current)) {
          applyAction({ type: "replace", team: restored }, [0, 1, 2, 3, 4, 5], false);
          setUnresolvedSlots(restored.flatMap((entry, index) => entry?.optionsError ? [index] : []));
        }
      }

      // Check this rule and enter the block only when it is true.
      if (canApplyRestore(startedAt, generation.current, active, readyRef.current)) {
        readyRef.current = true;
        setReady(true);
      }
    }

    // `void` says we intentionally do not await this Promise inside the effect.
    // catch handles failure so one damaged cookie does not break the application.
    void restore().catch(() => {
      // Check this rule and enter the block only when it is true.
      if (!canApplyRestore(startedAt, generation.current, active, readyRef.current)) return;
      setRestoreError("Your saved team could not be read. Retry or import a replacement team.");
    });

    // React calls this cleanup before rerunning the effect or removing the component.
    return () => { active = false; };
  }, [catalogReady, applyAction, roster, restoreAttempt]);

  // Do not let the empty initial render erase the saved cookie.
  useEffect(() => {
    // Each edit or manual retry makes a fresh attempt with the current team.
    if (!ready || (editRevision === 0 && saveAttempt === 0)) return;
    let active = true;
    // Schedule the external browser write after render. Cleanup stops an older
    // team's scheduled write from running after a newer edit or import.
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        saveTeamCookie(teamRef.current);
        setSaveError(null);
      } catch {
        setSaveError("Your team could not be saved. It is still available on this page, but could be lost if you leave. Check that cookies are enabled, then retry.");
      }
    });
    return () => { active = false; };
  }, [ready, editRevision, saveAttempt]);

  const retrySave = useCallback(() => {
    setSaveAttempt((attempt) => attempt + 1);
  }, []);

  const retryUnresolved = useCallback(async () => {
    for (const index of unresolvedSlots) {
      const current = teamRef.current[index];
      if (!current) continue;
      const option = roster.find((candidate) => candidate.dexNumber === current.dexNumber && (candidate.name === current.name || candidate.aliases?.includes(current.name)));
      if (!option) continue;
      const version = slotVersions.current[index];
      const saved = { d: current.dexNumber, n: current.name, a: current.ability, i: current.item, m: current.moves, s: current.sp, l: current.alignment };
      try {
        const loaded = await hydratePokemon(option, saved);
        if (slotVersions.current[index] !== version || loaded.optionsError) continue;
        applyAction({ type: "set-slot", index, pokemon: loaded }, [index], false);
        setUnresolvedSlots((slots) => slots.filter((slot) => slot !== index));
      } catch { /* Keep the readable draft and its saved cookie. */ }
    }
  }, [applyAction, roster, unresolvedSlots]);

  // Memoize this callback until one of its listed dependencies changes.
  const addPokemon = useCallback(async (pokemon: LegalPokemon) => {
    if (!readyRef.current) return;
    const current = teamRef.current;

    // findIndex returns the position of the first match, or -1 when none exists.
    const emptyIndex = current.findIndex((entry) => entry === null);

    // some returns true as soon as one existing slot has the same Pokédex number.
    const duplicate = current.some((entry) => entry?.dexNumber === pokemon.dexNumber);
    // Check this rule and enter the block only when it is true.
    if (emptyIndex === -1 || duplicate) return;

    // Show a temporary loading card immediately instead of leaving the slot blank
    // while artwork, moves, stats, and usage data load.
    applyAction(
      { type: "set-slot", index: emptyIndex, pokemon: createPendingPokemon(pokemon) },
      [emptyIndex],
    );
    const requestToken = slotLoadTokens.current[emptyIndex];

    try {
      // Pause this async function until the Promise settles.
      const loaded = await hydratePokemon(pokemon, undefined, (optionsReady) => {
        if (slotLoadTokens.current[emptyIndex] !== requestToken) return;
        const edited = teamRef.current[emptyIndex];
        applyAction({ type: "set-slot", index: emptyIndex, pokemon: edited ? { ...optionsReady, ability: edited.ability, item: edited.item, moves: edited.moves, sp: edited.sp, alignment: edited.alignment } : optionsReady }, [emptyIndex], false);
      });

      // The user may have removed or replaced this slot while the request ran.
      // Ignore the old response when its recorded version no longer matches.
      if (slotLoadTokens.current[emptyIndex] !== requestToken) return;
      const edited = teamRef.current[emptyIndex];
      applyAction({ type: "set-slot", index: emptyIndex, pokemon: edited ? { ...loaded, ability: edited.ability, item: edited.item, moves: edited.moves, sp: edited.sp, alignment: edited.alignment } : loaded }, [emptyIndex], false);
    } catch {
      // catch runs if hydratePokemon throws. The slot stays editable, but its
      // loading flags end and the UI receives useful error messages.
      if (slotLoadTokens.current[emptyIndex] !== requestToken) return;
      const current = teamRef.current[emptyIndex];
      if (current) applyAction({ type: "set-slot", index: emptyIndex, pokemon: { ...current, spriteLoading: false, optionsLoading: false, usageLoading: false, optionsError: "Moves, abilities, and items could not be loaded.", usageError: "Usage data could not be loaded." } }, [emptyIndex], false);
    }
  }, [applyAction]);

  // Memoize this callback until one of its listed dependencies changes.
  const removePokemon = useCallback((index: number) => {
    applyAction({ type: "remove-slot", index }, [index]);
  }, [applyAction]);

  // Memoize this callback until one of its listed dependencies changes.
  const updatePokemon = useCallback((index: number, updates: TeamEdits) => {
    applyAction({ type: "edit-slot", index, updates }, [index]);
  }, [applyAction]);

  // Object shorthand means `team` is the same as `team: team`. Components that
  // call this hook receive both data and the only approved mutation functions.
  return { team, ready, restoreError, retryRestore: () => setRestoreAttempt((attempt) => attempt + 1), unresolvedSlots, retryUnresolved, saveError, retrySave, addPokemon, removePokemon, updatePokemon, replaceTeam };
}
