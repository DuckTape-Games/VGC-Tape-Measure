# React and TypeScript in This Project

This guide assumes you have never used React or TypeScript. Read it before
opening the larger feature components.

## What runs the project

- **TypeScript** is JavaScript with type checking. Types help the editor catch
  mistakes before the application runs.
- **React** turns current data into visible interface elements.
- **JSX** is the HTML-like syntax returned by React components.
- **Next-style routes** connect URLs to page components and API functions.
- **Vinext and Vite** build that source code for the browser and server.

## How to read a file

Read each file in this order:

1. The beginner comment explains the file's responsibility.
2. `import` lines show which values the file receives from other modules.
3. `type` declarations explain the shapes accepted by the file.
4. Functions contain the actual behavior.
5. `export` marks values that other files may use.

The source is intentionally commented far more heavily than normal production
code. Most executable statements have a nearby explanation. In React markup,
comments use `{/* ... */}` because ordinary `//` comments cannot safely appear
between visible JSX elements. Closing brackets and repeated styling strings are
the main lines left uncommented because their meaning belongs to the opening
statement immediately above them.

## Basic syntax

`const` creates a variable that cannot be assigned a different value. The
object or array stored inside it may still be used to create updated copies.

`let` creates a variable that may be assigned a different value later.

An object groups named properties. An array stores an ordered list. Array
positions start at zero, so the first entry is at index `0`.

An arrow function uses the form `(input) => result`. When braces follow the
arrow, the function may contain several statements and usually uses `return`.

The syntax `condition ? first : second` is a ternary. It chooses `first` when
the condition is true and `second` when it is false.

Optional chaining, such as `pokemon?.item`, safely stops when `pokemon` is
`null` or `undefined`. Nullish fallback, such as `value ?? defaultValue`, uses
the fallback only when the first value is null or undefined.

Object spread, such as `{ ...oldValue, item: newItem }`, creates a copy and
replaces the listed properties. React state should use new objects and arrays
instead of changing existing ones directly.

## TypeScript syntax

A colon introduces a type. `name: string` means name must contain text.

`string[]` and `Array<string>` both mean an array of text values.

`string | null` is a union. The value may contain text or no value.

`property?: string` makes an object property optional.

`Partial<TeamPokemon>` means an object may contain any subset of TeamPokemon's
properties. The team editor uses it to send only fields that changed.

Generic angle brackets give a reusable function a specific type. For example,
`useState<TeamPokemon[]>([])` says the state contains an array of TeamPokemon.

Types and interfaces do not become browser instructions. They exist to check
the source code while it is being developed and built.

## React components and JSX

A React component is a function whose name begins with a capital letter and
returns JSX. Lowercase JSX tags represent browser elements. Capitalized tags
represent other React components.

Props are component inputs. A parent passes props through JSX attributes. The
child receives them in its function parameters. A child reports user actions
by calling callback props supplied by its parent.

Text or JavaScript expressions appear inside JSX braces. JSX comments use the
form `{/* comment */}` because ordinary HTML comment syntax does not work there.

The `map` array method commonly converts data into JSX. React requires a stable
`key` prop so it can match each rendered item with its earlier version.

## React state and hooks

`useState` returns the current value and a setter. Calling the setter schedules
a new render. Do not assign directly to a state variable.

`useEffect` synchronizes React with something outside rendering, such as a
network request, browser cookie, timer, or session storage. Its cleanup function
runs before the effect repeats or the component disappears.

`useMemo` remembers a calculated value until one of its dependencies changes.

`useCallback` remembers a function until one of its dependencies changes.

`useRef` remembers a mutable value without causing a render. It is used for DOM
elements and for values that delayed asynchronous work must check.

Custom hooks begin with `use` and combine these built-in hooks into one workflow.
They return data and actions but do not return visible JSX.

## Asynchronous syntax

An `async` function always returns a Promise. A Promise represents a result that
will arrive later.

`await` pauses only the current async function until a Promise settles. It does
not freeze the browser.

`try` and `catch` handle failures from awaited work. Promise chains use `then`
for success and `catch` for failure.

An `AbortController` asks a fetch request to stop. A request token or version
check is still needed because some delayed work may finish despite cancellation.

## Best reading order

1. `app/page.tsx`
2. `features/team-builder/components/pokemon-picker.tsx`
3. `features/team-builder/model/team-state.ts`
4. `features/team-builder/hooks/team-controller.ts`
5. `features/team-builder/components/team-slot.tsx`
6. `app/_components/main.tsx`
7. `features/team-validation/hooks/team-validation-controller.ts`

Do not begin with `shared/ui/primitives`. Those files are generated wrappers
around third-party controls. They are useful infrastructure but are not good
files for learning the project's data flow.
