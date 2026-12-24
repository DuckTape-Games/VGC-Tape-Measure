# Beginner Guide to the Logic Paths

This guide answers two questions:

1. Where should I look for a feature?
2. How does an action move through the code?

## Terms used in this project

- **Component:** A React function that renders part of the screen. A component
  receives values through props and may store values that change as state.
- **State:** Data React remembers between renders, such as the current team or
  selected weather.
- **Prop:** A value passed from a parent component to a child component.
- **Model:** Plain data types and rules. Model code should not need a browser.
- **Service:** Code that coordinates browser work or loads data for a feature.
- **Server function:** Code that may call an external API or read server data.
- **API route:** A small HTTP entry point under `app/api/`. The browser calls a
  URL, and the route passes the request to the correct feature code.
- **Hydration:** In this project, hydration means expanding a small roster entry
  into a complete team member with artwork, stats, legal moves, forms, and usage.
  This is separate from React's use of the same word for starting client code.

## The overall page path

```text
app/page.tsx
  -> app/_components/main.tsx (composition root)
     -> team-builder
     -> team-overview
     -> damage-calculator
     -> move-search
     -> team-transfer dialog
```

`app/page.tsx` only starts the application. The composition root imports each
slice through its public `index.ts`, connects shared state, and passes data to
the feature screens. It does not reach into a feature's internal folders.

## Architecture boundaries

The code follows one dependency direction:

```text
app routes and composition
  -> feature public APIs
     -> shared battle, Pokémon, UI, and helper code
```

Each folder directly under `features/` represents a full user capability, not
a technical layer. For example, `team-validation` owns its hook, request
service, validator, and server entry point. Reusable building blocks live under
`shared/` because they do not own a complete user workflow.

Feature internals can freely work together inside their own slice. Code outside
that slice must use `index.ts`, `server.ts`, or `testing.ts`. The
`scripts/check-architecture.mjs` check rejects deep cross-feature imports and
rejects any dependency from `shared/` back into `features/`.

## Initial catalog and saved-team path

```text
Main mounts
  -> useChampionsRosterController()
  -> loadChampionsRoster()
  -> GET /api/champions-roster
  -> getChampionsRoster()
  -> data/champions-reg-mc.json
  -> useTeamController()
  -> readSavedTeam()
  -> hydratePokemon() for each saved slot
  -> React displays the restored team
```

Relevant files:

- `features/champions-data/services/hydrate-pokemon.ts`
- `features/champions-data/hooks/champions-roster-controller.ts`
- `app/api/champions-roster/route.ts`
- `features/champions-data/server/get-champions-roster.ts`
- `features/champions-data/model/champions-data.ts`
- `features/team-builder/model/team-storage.ts`
- `features/team-builder/hooks/team-controller.ts`

The first roster request is small. Full details are loaded only for selected or
saved Pokémon. This lowers the initial network and browser work. Roster,
artwork, legal options, cosmetic aliases, and usage live in the same
`champions-data` slice because they share one data source and one purpose.

When the user edits or imports a team, `useTeamController` tries to save the
current six slots through `team-storage.ts`. The storage function reads the
cookie back because browsers can silently reject a write. If saving fails, the
team stays in React memory, a warning appears in the builder, and Retry saving
tries the latest team again. Closing the page before a successful save could
still lose those unsaved edits. This simple cookie approach avoids a database,
but it depends on the browser allowing cookies and has a small storage limit.

Before the roster is returned, `champions-data.ts` groups forms whose complete
battle data is identical. One base entry is displayed for cosmetic patterns
such as Vivillon and Alcremie. Alias maps still accept those pattern names from
older cookies, opponent sessions, API requests, and Showdown imports. Forms
with different types, abilities, stats, moves, or Mega behavior remain separate.

## Adding a Pokémon

```text
PokemonPicker calls onSelect
  -> useTeamController.addPokemon()
  -> updateTeamState() changes one slot
  -> createPendingPokemon() shows a loading card immediately
  -> hydratePokemon() requests art, options, and usage independently
  -> legal options and stats can appear before optional artwork and usage
  -> the loading card receives optional data when those requests finish
```

`TeamPokemon` is the main data shape used by the builder, overview, speed order,
and damage calculator. Its definition is in `shared/pokemon/model/types.ts`.
It is in `shared/` because several independent feature slices use the contract.

## Team validation

```text
The user's team changes
  -> useTeamValidationController clears the visible old result
  -> hook waits 250 ms
  -> POST /api/team-validation
  -> validateTeam()
  -> only the latest request may update the builder sidebar
```

Relevant files:

- `app/api/team-validation/route.ts` handles JSON input and output.
- `features/team-validation/model/validate-team.ts` contains the actual rules.
- `features/team-validation/hooks/team-validation-controller.ts` owns pending, error,
  retry, cancellation, and stale-response state.
- `features/team-validation/services/request-team-validation.ts` owns the HTTP
  request and conversion from editor records to validator input.

The short delay prevents a new request for every rapid slider or select change.
The server rejects malformed nested sets before applying rules and sends issue
codes with slot numbers. The badge names only the snapshot checks implemented
here. Imports allow incomplete drafts; a finished six-set team does not.

## Showdown import and export

Import path:

```text
TeamTransferController sends pasted text
  -> importShowdownTeam()
  -> parseShowdownTeam()
  -> each species is hydrated and checked
  -> all sets pass
  -> useTeamController.replaceTeam() replaces the selected user side
```

Export path:

```text
TeamTransferController asks for one side
  -> Main selects user or opponent team
  -> exportShowdownTeam()
  -> formatted text appears in the dialog
```

Relevant files:

- `features/team-transfer/components/team-transfer-controller.tsx`
- `features/team-transfer/services/import-showdown-team.ts`
- `features/team-transfer/model/showdown-team-text.ts`

## Team overview and speed order

The overview receives the already hydrated user team. It also restores opponent
sets from session storage. Controls update field state, ability scenarios, form
selections, or opponent settings. The component then calls pure functions from
`shared/battle/model/battle-calculations.ts` and sorts the resulting Speed
values. Trick Room reverses that final sort.

Follow this order:

1. `features/team-overview/components/team-overview-controller.tsx`
2. `features/opponent-team/hooks/opponent-team-controller.ts`
3. `shared/battle/model/battle-calculations.ts`
4. `shared/pokemon/model/types.ts`

## Damage calculator

The calculator owns an attacker, defender, move, field, and battle modifiers.
It uses the same hydration service and battle model as the rest of the app. This
shared path prevents the overview and calculator from using different stat math.

Follow this order:

1. `features/damage-calculator/components/damage-calculator-controller.tsx`
2. `shared/battle/model/battle-calculations.ts`
3. `shared/pokemon/services/hydrate-pokemon.ts`

## Move search

```text
MoveSearchController mounts
  -> GET /api/move-search
  -> buildMoveIndex()
  -> Pokémon-first learnsets become a move-first list
  -> selected move displays every matching legal Pokémon
```

Relevant files:

- `features/move-search/components/move-search-controller.tsx`
- `app/api/move-search/route.ts`
- `features/move-search/model/build-move-index.ts`

## Artwork and usage fallbacks

Artwork path:

```text
hydratePokemon()
  -> GET /api/pokemon-art
  -> getPokemonArt()
  -> PokéAPI official art
  -> PokéAPI HOME/front sprite
  -> Showdown sprite for Champions-only forms
```

Usage path:

```text
hydratePokemon()
  -> GET /api/champions-usage
  -> getPokemonUsage()
  -> Champions Battle Data API
  -> explicit loaded, empty, or unavailable state in the team slot
```

## Request state and race protection

Roster and validation hooks use both `AbortController` and a latest-request
token from `shared/lib/latest-request.ts`. Abort stops work when the
browser supports it. The token handles the harder case where an older promise
finishes anyway. A result is applied only when its token is still current.

The validation hook also associates each response with a serialized team key.
As soon as the team changes, the hook exposes a pending state with no result,
even before the debounced request begins. This prevents an earlier success from
appearing to describe the new team.

## Tests

- `tests/unit/core-workflows.spec.ts` covers damage calculations, importing,
  centralized team edits, failed requests, and request ordering.
- `tests/e2e/team-workflows.spec.ts` covers roster retry, a team edit during a
  delayed validation request, failed validation, keyboard use, and phone width.
- The existing `tests/*.test.mjs` files exercise the built Worker and its API
  routes, including malformed validation input and rendered HTML.

## Deployment path

`vite.config.ts` joins Vinext and the Cloudflare build plugin. The deployed
request first enters `worker/index.ts`. Image requests use Cloudflare Images;
all page and API requests continue into the Vinext router. The small plugin in
`build/sites-vite-plugin.ts` copies the Sites metadata into the final build.

## How to trace an unfamiliar value

1. Search for the exact variable or type with `rg`, such as `rg "TeamPokemon"`.
2. Find where the value is created, not only where it is displayed.
3. If it comes from `fetch`, open the matching `app/api/.../route.ts`.
4. Follow that route's feature public API into `model`, `service`, or `server`.
5. Read the shared type in `shared/pokemon/model/types.ts` when a field is
   unclear.

This path works for nearly every value in the application.

### Submission notes: restore and calculator boundaries

- The player controller blocks individual slot writes until restoration has finished. Importing an entire team is an intentional replacement and invalidates the old restore.
- Both owners decode stored choices through `shared/pokemon/model/saved-set.ts`. Saved names are kept even when unavailable in the current snapshot. Session writes and cookie writes have separate retry controls.
- Optional artwork and usage share a short deadline; they can be unavailable even when legal moves and stats are available.
- Calculator form choices belong to a team slot and held item, rather than to the attacker or defender role. Current HP percentage drives full-HP effects.
- Multi-hit KO estimates count independent rolls for a fixed hit count. They are not a full battle simulation: variable hit counts, move-specific power changes between hits, healing between uses and all Showdown rounding boundaries are not modeled.
