/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/_components/main.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
// This directive allows this file to use React hooks, events, and browser APIs.
"use client";

/**
 * Application composition root.
 *
 * This component owns data shared by multiple tabs: the legal catalog, the
 * user's team, the opponent team, validation status, and transfer dialogs.
 * Feature-specific screens remain in their own vertical slices and are
 * imported only through their public index files. This file wires them
 * together but does not own their calculations, requests, or persistence.
 */

// This imports a component, hook, icon, type, or helper used in this file.
import { useCallback, useMemo, useRef, useState } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { BarChart3, Download, Gauge, RotateCcw, Ruler, Search, ShieldCheck, Upload } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Badge } from "@/shared/ui/primitives/badge";
// This imports a component, hook, icon, type, or helper used in this file.
import { Button } from "@/shared/ui/primitives/button";
// This imports a component, hook, icon, type, or helper used in this file.
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/primitives/tabs";
// This imports a component, hook, icon, type, or helper used in this file.
import { hydratePokemon, useChampionsRosterController } from "@/features/champions-data";
// This imports a component, hook, icon, type, or helper used in this file.
import { DamageCalculatorController } from "@/features/damage-calculator";
// This imports a component, hook, icon, type, or helper used in this file.
import { MoveSearchController } from "@/features/move-search";
// This imports a component, hook, icon, type, or helper used in this file.
import { PokemonPicker, TeamSlot, useTeamController } from "@/features/team-builder";
// This imports a component, hook, icon, type, or helper used in this file.
import { useOpponentTeamController } from "@/features/opponent-team";
import { TeamOverviewController } from "@/features/team-overview";
// This imports a component, hook, icon, type, or helper used in this file.
import { commitShowdownImport, exportShowdownTeam, importShowdownTeam, TeamTransferController } from "@/features/team-transfer";
// This imports a component, hook, icon, type, or helper used in this file.
import { useTeamValidationController } from "@/features/team-validation";
// This imports a component, hook, icon, type, or helper used in this file.
import {
  type TeamPokemon,
  type TeamSide,
  type TransferMode,
} from "@/shared/pokemon/model/types";
// This imports a component, hook, icon, type, or helper used in this file.

// ============================================================================
// MAIN FUNCTION: start here
// ============================================================================


// `export` lets another file import this function. Because its name starts with
// a capital letter and it returns JSX, React treats it as a component.
export function Main() {
  // A custom hook is an ordinary function whose name begins with `use`. The
  // hook owns a workflow and returns the current values that this component needs.
  const rosterState = useChampionsRosterController();

  // Destructuring pulls named properties out of an object. These two lines are
  // equivalent to `const roster = rosterState.roster` and the same for items.
  const { roster, items } = rosterState;
  const {
    team,
    ready: teamReady,
    restoreError, retryRestore,
    saveError,
    retrySave,
    unresolvedSlots,
    retryUnresolved,
    addPokemon,
    removePokemon,
    updatePokemon,
    replaceTeam,
  } = useTeamController(roster, rosterState.ready);
  const validation = useTeamValidationController(team, teamReady && unresolvedSlots.length === 0);
  const opponentsController = useOpponentTeamController({ roster, items, hydrate: hydratePokemon });
  const opponentTeam = opponentsController.opponents.map((entry) => entry.pokemon);

  // useState returns a pair: the current value and the only function that should
  // replace it. The value inside useState(...) is the initial value.
  const [transferOpen, setTransferOpen] = useState(false);
  // Remember the current transfer mode while this screen is open; setTransferMode updates it and redraws the screen.
  const [transferMode, setTransferMode] = useState<TransferMode>("import");

  // The angle brackets give TypeScript the exact type stored in this state.
  // `TeamPokemon[]` means an array of TeamPokemon objects.

  // A ref remembers a value without causing a render. Here React will place the
  // actual picker <div> into `.current`, allowing focusPicker to find its input.
  const pickerRef = useRef<HTMLDivElement>(null);

  // filter keeps array entries that pass a test. Boolean removes null slots.
  const teamCount = team.filter(Boolean).length;

  // useMemo remembers a calculated value until one of its dependencies changes.
  // flatMap builds one list of selected Pokédex numbers, and Set removes duplicates.
  const selectedDexNumbers = useMemo(() => new Set(team.flatMap((pokemon) => pokemon ? [pokemon.dexNumber] : [])), [team]);

  // The arrow function after filter runs once for every roster entry. The `!`
  // means "not," so only Pokémon that are not already selected remain.
  const availablePokemon = useMemo(() => roster.filter((pokemon) => !selectedDexNumbers.has(pokemon.dexNumber)), [roster, selectedDexNumbers]);

  // `pokemon?.item` uses optional chaining. If pokemon is null, JavaScript stops
  // safely and returns undefined instead of trying to read `.item` from null.
  const selectedItems = useMemo(() => new Set(team.flatMap((pokemon) => pokemon?.item ? [pokemon.item] : [])), [team]);

  // every(Boolean) is true only when all four move slots contain a move.
  const configuredCount = team.filter((pokemon) => pokemon && pokemon.ability && pokemon.item && pokemon.moves.every(Boolean)).length;

  // ============================================================================
  // HELPER FUNCTIONS: actions called by this component
  // ============================================================================


  // `async` allows this function to use await. await pauses this function until
  // the Promise from importShowdownTeam finishes, without freezing the page.
  async function importShowdownText(side: TeamSide, text: string, signal: AbortSignal) {
    // Wait for this Promise to settle before continuing the async event handler.
    return commitShowdownImport(importShowdownTeam(text, roster, items, hydratePokemon), signal, (loaded) => {
      if (side === "user") replaceTeam(loaded);
      else opponentsController.replaceTeam(loaded);
    });
  }

  // useCallback remembers this function until team or opponentTeam changes.
  // The `condition ? first : second` syntax is a ternary, a compact if/else.
  const getShowdownExport = useCallback((side: TeamSide) => {
    // Use filter to keep only entries that pass this test.
    const selected = side === "user" ? team.filter((pokemon): pokemon is TeamPokemon => Boolean(pokemon)) : opponentTeam;
    // Return this value to the caller and end the current function.
    return exportShowdownTeam(selected);
  }, [opponentTeam, team]);

  function openTransfer(mode: TransferMode) {
    setTransferMode(mode);
    setTransferOpen(true);
  }

  // Empty slot buttons bring the user back to the roster search instead of duplicating that control.
  function focusPicker() {
    pickerRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    pickerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // ============================================================================
  // RENDER: JSX returned by the main component
  // ============================================================================


  // Return the JSX below. React converts this description into the visible interface.
  return (
    // Everything inside these parentheses is JSX. JSX attributes such as
    // className become properties on browser elements or props on components.
    <main className="app-shell">
      {/* Render the page header and current competitive format. */}
      <header className="site-header">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="brand-lockup"><img src="/vgc-tape-measure-logo.png" alt="VGC Tape Measure, a DuckTape Studios app" /></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="header-status" aria-label="Current competitive format"><span>Current format</span><strong>Champions VGC</strong><Badge className="regulation-badge">Regulation M-D</Badge></div>
      </header>

      {/* Render the tab container that controls the active workflow. */}
      <Tabs defaultValue="builder" className="workspace">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="workspace-bar">
          {/* Render the row of available tab buttons. */}
          <TabsList className="main-tabs" aria-label="Application sections">
            {/* Render one button that activates a tab. */}
            <TabsTrigger value="builder"><Ruler /> Team Builder</TabsTrigger>
            {/* Render one button that activates a tab. */}
            <TabsTrigger value="overview"><BarChart3 /> Overview</TabsTrigger>
            {/* Render one button that activates a tab. */}
            <TabsTrigger value="calculator"><Gauge /> Damage Calculator</TabsTrigger>
            {/* Render one button that activates a tab. */}
            <TabsTrigger value="moves"><Search /> Move and Ability Search</TabsTrigger>
          </TabsList>
          {/* Group the enclosed elements for layout and styling. */}
          <div className="team-actions"><Button variant="outline" onClick={() => openTransfer("import")}><Upload /> Import</Button><Button variant="outline" disabled={teamCount === 0 && opponentTeam.length === 0} onClick={() => openTransfer("export")}><Download /> Export</Button></div>
        </div>

        {/* Render the content for one tab value. */}
        {opponentsController.saveFailed && <div role="alert" className="check-note validation-error">Opponent changes are only in memory. <Button onClick={opponentsController.retrySave}>Retry saving opponents</Button></div>}
        <TabsContent value="builder" className="page-content">
          {/* Start a semantic section that groups one related part of the feature. */}
          <section className="page-heading">
            {/* Group the enclosed elements for layout and styling. */}
            <div><p className="eyebrow">Your current team</p><h1>Build your six</h1><p>Add a legal Pokémon, then choose its ability, held item, and four moves.</p></div>
            {/* Group the enclosed elements for layout and styling. */}
            <div className="team-readout"><span className="readout-value">{teamCount} / 6</span><span>{configuredCount} sets complete</span></div>
          </section>

          {/* Group the enclosed elements for layout and styling. */}
          <div ref={pickerRef}><PokemonPicker options={availablePokemon} loading={rosterState.loading || !teamReady} error={rosterState.error} disabled={teamCount === 6} onRetry={rosterState.retry} onSelect={addPokemon} /></div>

          {/* A blocked cookie must be visible before the user closes the page. */}
          {restoreError && <div role="alert">{restoreError} <Button onClick={retryRestore}>Retry saved team</Button></div>}
          {saveError ? <div role="alert" className="check-note validation-error"><p>{saveError}</p><Button type="button" variant="outline" size="sm" onClick={retrySave}><RotateCcw /> Retry saving</Button></div> : null}
          {unresolvedSlots.length ? <div role="status" className="check-note validation-error">Saved slots {unresolvedSlots.map((index) => index + 1).join(", ")} could not be resolved. Their choices remain in the draft. <Button type="button" variant="outline" size="sm" onClick={() => void retryUnresolved()}>Retry saved slots</Button></div> : null}

          {/* Group the enclosed elements for layout and styling. */}
          <div className="builder-grid">
            {/* Start a semantic section that groups one related part of the feature. */}
            <section className="team-grid" aria-label="Team slots">
              {/* map converts each array entry into one rendered TeamSlot. The
                  key helps React match each slot with its previous render. */}
              {team.map((pokemon, index) => {
                // This calculation runs separately for each slot so the slot's
                // current item stays available while duplicate items stay hidden.
                const availableItems = items.filter((item) => item.name === pokemon?.item || !selectedItems.has(item.name));
                // Props are the named values placed on TeamSlot. Callback props
                // let the child report actions without directly changing team state.
                return <TeamSlot key={index} number={index + 1} pokemon={pokemon} itemOptions={availableItems} onRemove={() => removePokemon(index)} onChoose={focusPicker} onUpdate={(updates) => updatePokemon(index, updates)} />;
              })}
            </section>
            {/* Render supporting information beside the main workflow. */}
            <aside className="team-check" aria-live="polite" aria-busy={validation.status === "pending"}>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="check-title"><span className="check-icon" aria-hidden="true"><ShieldCheck /></span><div><p className="eyebrow">Pinned Champions snapshot check</p><h2>{validation.status === "pending" ? "Checking current team" : validation.status === "error" ? "Validation unavailable" : validation.result?.valid ? "Snapshot checks passed" : teamCount ? "Team needs work" : "Ready to measure"}</h2></div></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="check-row"><span>Snapshot legality checks</span><Badge className={validation.result?.valid ? "pass-badge" : ""} variant="outline">{validation.status === "pending" ? "Checking" : validation.status === "error" ? "Error" : validation.result?.valid ? "Pass" : teamCount ? "Check" : "Waiting"}</Badge></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="check-row"><span>Current VGC roster</span><Badge className={teamCount && validation.status === "success" && !validation.result?.issues.some((issue) => issue.code === "species") ? "pass-badge" : ""} variant="outline">{validation.status === "pending" ? "Checking" : validation.status === "error" || unresolvedSlots.length ? "Unknown" : validation.status === "success" ? "Checked" : "Waiting"}</Badge></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="check-row"><span>Species + Item Clause</span><Badge className={validation.status === "success" && !validation.result?.issues.some((issue) => issue.code === "species_clause" || issue.code === "item_clause") ? "pass-badge" : ""} variant="outline">{validation.status === "pending" ? "Checking" : validation.status !== "success" ? "Waiting" : validation.result?.issues.some((issue) => issue.code === "species_clause" || issue.code === "item_clause") ? "Issue" : "Pass"}</Badge></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="check-row"><span>Complete sets</span><Badge variant="outline">{configuredCount} / {teamCount}</Badge></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="check-row"><span>SP allocation</span><Badge variant="outline">66 max</Badge></div>
              {validation.result?.errors.slice(0, 4).map((error) => <p className="check-note validation-error" key={error}>{error}</p>)}
              {validation.error ? <div className="check-note validation-error"><p>{validation.error}</p><Button type="button" variant="outline" size="sm" onClick={validation.retry}><RotateCcw /> Retry validation</Button></div> : null}
              {/* Render explanatory text in a paragraph. */}
              <p className="check-note">Mega Stones reveal base and Mega forms. This checks team size, roster choices, moves, items, clauses, and SP against the pinned Champions snapshot. It is not a full live Showdown validation.</p>
            </aside>
          </div>
        </TabsContent>

        {/* Render the content for one tab value. */}
        <TabsContent value="overview" className="page-content"><TeamOverviewController team={team} roster={roster} items={items} opponentsController={opponentsController} /></TabsContent>
        {/* Render the content for one tab value. */}
        <TabsContent value="calculator" className="page-content"><DamageCalculatorController team={team} roster={roster} items={items} enemies={opponentsController} /></TabsContent>
        {/* Render the content for one tab value. */}
        <TabsContent value="moves" className="page-content"><MoveSearchController /></TabsContent>
      </Tabs>
      {/* Render the Showdown import and export dialog. */}
      <TeamTransferController open={transferOpen} mode={transferMode} onOpenChange={setTransferOpen} onImport={importShowdownText} getExport={getShowdownExport} />
      {/* Render source credits and supporting links. */}
      <footer><span>VGC Tape Measure · A DuckTape Studios app</span><a href="https://github.com/smogon/pokemon-showdown" target="_blank" rel="noreferrer">Rules and legality: Pokémon Showdown</a><a href="https://championsbattledata.com" target="_blank" rel="noreferrer">Battle data provided by Pokémon Champions Battle Data</a></footer>
    </main>
  );
}
