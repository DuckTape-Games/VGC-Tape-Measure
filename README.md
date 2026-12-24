# VGC Tape Measure

VGC Tape Measure is a Pokémon Champions Regulation M-D assistant. It includes a
team builder, legality checks, team analysis, speed order, a damage calculator,
Showdown import/export, usage suggestions, and move learnset search.

## Start here

If you are learning this codebase, read these files in order:

1. [`docs/react-and-typescript-for-absolute-beginners.md`](docs/react-and-typescript-for-absolute-beginners.md)
   explains the syntax, React concepts, and exact order in which to study files.
2. [`docs/logic-paths.md`](docs/logic-paths.md) explains the folders, common
   terms, and the complete path for every feature.
3. [`app/page.tsx`](app/page.tsx) is the small framework entry point.
4. [`app/_components/main.tsx`](app/_components/main.tsx)
   is the composition root. It connects feature public APIs without containing
   their business rules.
5. Pick one folder under `features/`. Start at its `index.ts` public API, then
   follow its `components`, `hooks`, `services`, `server`, and `model` folders.

## Folder rules

The project uses a vertical, feature-first structure. Code stays with the user
feature it supports instead of being grouped into broad technical folders.
The source is intentionally commented at near line-by-line teaching density so
a reader can learn JavaScript, TypeScript, React, and the project at the same
time. This is much denser than comments in a normal production repository.
CSS selectors, controller state, and the main rules now include inline reading
notes. Start at the explanatory comment above a section, then follow its
individual statements. JSON data, the dependency lockfile, and vendored CSS
cannot contain normal source comments; generated UI primitives are annotated
at their component boundaries without changing how their library works.

```text
app/                  Framework routes and the application composition root
data/                 Checked-in Showdown Champions Regulation M-D snapshot
docs/                 Beginner documentation and logic-path maps
features/             Complete product slices grouped by user capability
  <feature>/index.ts     Browser-safe public API for other layers
  <feature>/server.ts    Optional server-only public API
  <feature>/components/  React UI for that feature
  <feature>/hooks/       Stateful React controllers and request lifecycles
  <feature>/model/       Pure types, rules, parsing, and calculations
  <feature>/services/    Browser-side data loading or orchestration
  <feature>/server/      Server-only data access and external API calls
shared/               Reusable code with no dependency on product features
  battle/               Shared battle math and field controls
  lib/                  Small framework-independent helpers
  pokemon/              Shared Pokémon contracts and display UI
  ui/                    Reusable controls and generated UI primitives
scripts/              Build, install, and snapshot maintenance tools
tests/                Tests against the production build and pure feature logic
worker/               Cloudflare request entry point
```

The dependency direction is `app -> feature public API -> shared`. A feature
can use another feature only through its `index.ts`, `server.ts`, or explicit
test entry point. Shared code cannot import a feature. `npm run architecture`
checks these rules, and `npm run lint` runs that check automatically.

Framework conventions are the only exception. Next-style HTTP handlers must be
named `route.ts`, so those files remain under `app/api/`. They should validate
HTTP input and call feature code, not contain the business rules themselves.

## Main data sources

- Legal Pokémon, items, abilities, moves, learnsets, Mega forms, and format
  rules come from the checked-in Pokémon Showdown Champions snapshot.
- Team checks use the same pinned snapshot and the implemented Regulation M-D
  constraints. This is not a claim of full live Showdown validator parity;
  matching fixture evidence would be required for that claim.
- Roster, options, and validation exchange the snapshot commit as a revision.
  Species identity and revision must match before options or results are used.
- Battle-identical cosmetic forms share one canonical entry. Their alternate
  names remain accepted when restoring saved teams or importing Showdown text.
- Artwork uses PokéAPI first and Pokémon Showdown sprites as a fallback.
- Current usage suggestions use the Champions Battle Data API. Failure of that
  optional API does not block team building.

Refresh the snapshot from a built Pokémon Showdown checkout with:

```bash
node scripts/generate-champions-snapshot.mjs /absolute/path/to/pokemon-showdown
```

## Commands

```bash
npm run install:ci   # Install the exact dependency versions in package-lock.json
npm run dev          # Start the local development server
npm run architecture # Check feature boundaries and public entry points
npm run lint         # Check TypeScript and React code quality
npm run typecheck    # Check every TypeScript type without writing output
npm run test:unit    # Test calculations, imports, team updates, and request races
npm run test:integration # Build and test the deployed Worker routes
npm run test:e2e     # Test browser workflows, keyboard use, and phone layouts
npm test             # Run unit, integration, and browser tests
npm run build        # Create the deployable production output
```

Browser tests use an installed Chromium browser. If Chromium is not already on
the machine, run `npx playwright install chromium` once before `npm run test:e2e`.

The build scripts target Linux because the published Sites environment uses
Linux tools such as `flock` and GNU `timeout`.

## Naming conventions

Keep code in its feature's existing folders. Framework entry points keep
their required names, including `page.tsx`, `layout.tsx`, and `route.ts`.
`app/page.tsx` delegates to `app/_components/main.tsx`, the application's
main composition component. Hooks that coordinate state, persistence, or
requests are controllers: `team-controller.ts`,
`champions-roster-controller.ts`, `team-validation-controller.ts`, and
`opponent-team-controller.ts`. Their exported functions begin with `use` so
React recognizes them as hooks, for example `useTeamController`.
Interactive screens that coordinate inputs and render results also use
`-controller.tsx` and a matching `Controller` component name. Small controls
that only display data or forward user actions keep their component names.
`AbortController` is a browser API for cancelling requests, not a project file.

When a file has both a primary operation and supporting functions, look for
the large **MAIN FUNCTIONS** and **HELPER FUNCTIONS** banners. Start with
the main section and jump to a helper when the main function calls it.
Components with local helpers may also mark the JSX with a **RENDER** banner.

- Folders and filenames use `kebab-case`.
- React components and exported types use `PascalCase`.
- Functions and variables use `camelCase`.
- Boolean names describe a yes/no state, such as `teamReady` or `tailwind`.
- Comments explain intent, data flow, and non-obvious rules. They do not repeat
  obvious syntax such as “set the variable.”

## Data safety choices

- The user's team is stored in a cookie as compact editable choices only.
- A rejected cookie write shows a warning and a retry button; the current team
  remains editable until the page closes, but unsaved edits may be lost then.
- Opponent comparison data is stored in session storage and disappears when the
  browser session ends.
- Saved Pokémon are reloaded from the current catalog, so stale moves or forms
  are not trusted after a data update.
- Import validation completes before replacing either team. A failed import
  cannot leave half of a team applied.
- Validation results are tagged to the current team. Aborted or delayed replies
  from an older team cannot replace the current pending, error, or success state.

## Final demonstration workflows

Use these three complete workflows when demonstrating the project:

1. **Build and validate:** add six Pokémon, configure their sets and SP, then
   explain the pending, success, and error states in the validation panel.
2. **Analyze a matchup:** import or build an opponent team, set field effects,
   and compare weaknesses, battle-effective stats, and speed order.
3. **Measure damage:** select a saved attacker and legal opponent, choose a move,
   then change weather, screens, stages, abilities, and other modifiers to see
   the damage range and knockout estimate update.

Showdown import/export and move search support these workflows without replacing
them. Roster and validation errors include retry controls, and optional usage
data clearly reports loading, unavailable, empty, and populated states.
