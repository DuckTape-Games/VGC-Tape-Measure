/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/move-search/components/move-search-controller.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
// This directive allows this file to use React hooks, events, and browser APIs.
"use client";

/** Load the learnset index once, then filter locally as move slots change. */

// This imports a component, hook, icon, type, or helper used in this file.
import { useEffect, useState } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { BookOpen, Search } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Badge } from "@/shared/ui/primitives/badge";
// This imports a component, hook, icon, type, or helper used in this file.
import { TypeList } from "@/shared/pokemon/components/type-list";
// This imports a component, hook, icon, type, or helper used in this file.
import { SearchSelect } from "@/shared/ui/search-select";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { MoveSearchResponse } from "@/features/move-search/model/types";
import { commonLearners } from "../model/common-learners";

export function MoveSearchController() {
  // Remember the current data while this screen is open; setData updates it and redraws the screen.
  const [data, setData] = useState<MoveSearchResponse | null>(null);
  // Each slot can be changed or cleared without moving the other selections.
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null, null]);
  const [abilityName, setAbilityName] = useState<string | null>(null);
  // Remember the current error to explain a failed or completed action to the user; setError updates it and redraws the screen.
  const [error, setError] = useState("");

  // Start a React effect for network, storage, timer, or other synchronization work.
  useEffect(() => {
    // Abort the request if this screen unmounts before the response finishes.
    const controller = new AbortController();
    async function loadMoves() {
      try {
        // Wait for this Promise to settle before continuing the async event handler.
        const response = await fetch("/api/move-search", { signal: controller.signal, cache: "no-store" });
        // Check this condition and take the following branch only when it is true.
        if (!response.ok) throw new Error("Move lookup failed");
        // Wait for this Promise to settle before continuing the async event handler.
        setData(await response.json() as MoveSearchResponse);
      } catch (requestError) {
        // Check this condition and take the following branch only when it is true.
        if ((requestError as Error).name !== "AbortError") setError("The legal move index could not be loaded. Try refreshing the page.");
      }
    }
    void loadMoves();
    // Return the JSX below. React converts this description into the visible interface.
    return () => controller.abort();
  }, []);

  const selectedMoves = slots.flatMap((name) => data?.moves.find((move) => move.name === name) ?? []);
  const ability = data?.abilities?.find((entry) => entry.name === abilityName);
  const filters = ability ? [...selectedMoves, ability] : selectedMoves;
  const matches = commonLearners(selectedMoves, ability);

  return (
    <section className="move-search-page">
      {/* Start a semantic section that groups one related part of the feature. */}
      <section className="page-heading">
        {/* Group the enclosed elements for layout and styling. */}
        <div><p className="eyebrow">Regulation M-D learnsets</p><h1>Move and Ability Search</h1><p>Choose up to four moves and an optional ability. Each Pokémon must match every filter. Press Enter to select an exact name or the only remaining match.</p></div>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="team-readout"><span className="readout-value">{data?.moves.length ?? "..."}</span><span>legal moves</span></div>
      </section>

      {/* Start a semantic section that groups one related part of the feature. */}
      <section className="move-search-panel">
        {/* Group the enclosed elements for layout and styling. */}
        <div className="move-search-control">
          {/* Render a small inline text value or icon wrapper. */}
          <span className="picker-icon" aria-hidden="true"><Search /></span>
          {/* Group the enclosed elements for layout and styling. */}
          <div><p className="eyebrow">Search filters</p><h2>Which Pokémon match?</h2></div>
          {/* Render a searchable selection control for this editable value. */}
          <div className="move-filter-slots">{slots.map((name, index) => <SearchSelect
            key={index}
            selectMatchOnEnter
            label={`Move ${index + 1}`}
            value={name}
            options={data?.moves.map((move) => move.name).filter((choice) => choice === name || !slots.includes(choice)) ?? []}
            placeholder={data ? "Search legal moves" : "Loading moves..."}
            emptyText="No legal moves found"
            disabled={!data || Boolean(error)}
            onChange={(next) => setSlots((current) => current.map((move, i) => i === index ? next : move))}
          />)}
          <SearchSelect label="Ability" selectMatchOnEnter value={abilityName}
            options={data?.abilities?.map((entry) => entry.name) ?? []}
            placeholder="Search legal abilities" emptyText="No matching abilities"
            disabled={!data || Boolean(error)} onChange={setAbilityName} />
          </div>
        </div>
        {error ? <p className="picker-error" role="alert">{error}</p> : null}
      </section>

      {filters.length > 0 ? (
        <>
          {/* Start a semantic section that groups one related part of the feature. */}
          {selectedMoves.map((selectedMove) => <section key={selectedMove.id} className="move-summary-card">
            {/* Group the enclosed elements for layout and styling. */}
            <div>
              {/* Render explanatory text in a paragraph. */}
              <p className="eyebrow">Selected move</p>
              {/* Render a heading for this section. */}
              <h2>{selectedMove.name}</h2>
              {/* Group the enclosed elements for layout and styling. */}
              <div className="move-summary-tags">
                {/* Render a small inline text value or icon wrapper. */}
                <span className={`type-pill type-${selectedMove.type.toLowerCase()}`}>{selectedMove.type}</span>
                {/* Render a small status label. */}
                <Badge variant="outline">{selectedMove.category}</Badge>
              </div>
            </div>
            {/* Render the dl component and pass the listed values through props. */}
            <dl>
              {/* Group the enclosed elements for layout and styling. */}
              <div><dt>Power</dt><dd>{selectedMove.power || "Status"}</dd></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div><dt>Accuracy</dt><dd>{selectedMove.accuracy === null ? "Always hits" : `${selectedMove.accuracy}%`}</dd></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div><dt>PP</dt><dd>{selectedMove.pp}</dd></div>
              {/* Group the enclosed elements for layout and styling. */}
              <div><dt>Users</dt><dd>{selectedMove.pokemon.length}</dd></div>
            </dl>
            {selectedMove.description ? <p>{selectedMove.description}</p> : null}
          </section>)}

          {/* Start a semantic section that groups one related part of the feature. */}
          <section className="move-results" aria-live="polite">
            {/* Group the enclosed elements for layout and styling. */}
            <div className="move-results-heading"><div><p className="eyebrow">Legal users</p><h2>{matches.length} Pokémon match {filters.map((entry) => entry.name).join(" + ")}</h2></div><Badge>{data?.format ?? "Regulation M-D"}</Badge></div>
            {matches.length === 0 && <p>No Pokémon match this combination. Clear a filter to broaden your search.</p>}
            {/* Group the enclosed elements for layout and styling. */}
            <div className="move-pokemon-grid">
              {matches.map((pokemon) => (
                <article className="move-pokemon-card" key={pokemon.showdownId}>
                  {/* Render a small inline text value or icon wrapper. */}
                  <span>#{String(pokemon.dexNumber).padStart(3, "0")}</span>
                  {/* Render a heading for this card or result. */}
                  <h3>{pokemon.name}</h3>
                  {/* Render this Pokémon's type badges. */}
                  <TypeList types={pokemon.types} />
                </article>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section className="empty-panel move-search-empty">
          {/* Render a small inline text value or icon wrapper. */}
          <span className="panel-icon" aria-hidden="true"><BookOpen /></span>
          {/* Group the enclosed elements for layout and styling. */}
          <div><h2>Choose a move or ability</h2><p>The results use the same Showdown Champions snapshot as the team builder and validator.</p></div>
        </section>
      )}
    </section>
  );
}
