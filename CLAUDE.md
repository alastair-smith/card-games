# Claude

## Stack

Next.js (App Router), tRPC, TypeScript, Redis (game state), Tailwind.
Multiplayer card game — server actions transmit state to clients.

Production Redis is Render Key Value, which runs Valkey 8, or Redis 6.2.14 on
instances created before 12 February 2025, so Redis commands must work on
Redis 6.2.

## Commands

### Running commands

- Don't `cd` first; the shell already starts in the repo root
- Use the skills' scripts for GitHub lookups rather than `gh api`
- To read an issue, use the `--json` form in the `manage-issue` skill;
  `--comments` alone prints nothing for an issue without comments
- Run one plain command per call, exactly as documented here or in a skill.
  Read-only commands (`git status`, `git log`, `gh issue view`, `grep`, …) and
  the commands in `.claude/settings.json` run without a permission prompt, but
  extra shell around them can make them prompt: `cd … &&`, `2>&1`, `$?` and
  other variables, unquoted globs, loops and inline `python3`. For several
  independent commands, make parallel calls instead
- Before a run of several edits or commands, say in one line what you're
  about to do, and again when the plan changes

### Formatting

Fix all lint and formatting issues (run from repo root):

```bash
pnpm format:fix
```

To fix a specific file only:

```bash
pnpm format:fix path/to/file
```

If you really need to run a check without autofix you can use:

```bash
pnpm format:check
```

Or for a specific file

```bash
pnpm format:check /path/to/file
```

### Type checking

Check types across all packages (run from repo root):

```bash
pnpm typecheck
```

Or just the web app, or just the skill scripts:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/skills typecheck
```

Pass `tsc` flags through the script, e.g. `--pretty false` for one line per error:

```bash
pnpm --filter @repo/web typecheck --pretty false
```

### Tests

Always run a specific unit test file first rather than the full suite — it's faster and produces less output:

```bash
pnpm --filter @repo/web test src/path/to/file.test.tsx
```

Do not put `--` before the path — that stops the path being treated as a filter and runs the whole suite.

Use `--reporter=dot` when you only need a pass/fail summary:

```bash
pnpm --filter @repo/web test --reporter=dot src/path/to/file.test.tsx
```

Run the full suite only when needed:

```bash
pnpm test
```

Integration tests run the deck and discard stores (`~/server/data/deck.ts` and
`~/server/data/discard.ts`) against a real Redis, which they start first with
`docker compose up -d`. Run them after changing either store:

```bash
pnpm test:integration
```

Story tests run each story's `play` function in a browser. Run one story file
the same way:

```bash
pnpm --filter @repo/web test:stories --reporter=dot src/path/to/file.stories.tsx
```

E2E tests play a full game of each game in Playwright, one browser setup per
project. CI runs them on every PR, so once the unit and story tests pass, push and let CI
run them rather than waiting on them locally. Run them locally first only
when a change reworks the game flow, where the E2E tests themselves will
likely need changes.

They reuse the dev server on port 3000, so start it first if it isn't running
(see the `dev-servers` skill), and they test whichever branch is checked out. Run them in
the background, as a project takes a few minutes:

```bash
pnpm --filter @repo/web test:e2e --project=chromium-desktop
```

To play one game only, name its spec file:

```bash
pnpm --filter @repo/web test:e2e --project=chromium-desktop e2e/shithead-simulation.spec.ts
```

The projects are `chromium-desktop`, `chromium-mobile`, `firefox-desktop`
and `firefox-mobile`. CI runs only the Chromium ones, and skips a game's
E2E jobs when a PR changes only the other game's files. Firefox may not be
installed locally, so use the Chromium ones unless asked.

Yaniv plays with the default 5-card hand. To play a Yaniv game where the
winner of each hand chooses the next hand size, run the opt-in project after
changing that flow. It only runs when named with `--project`, so a plain run
and CI skip it:

```bash
pnpm --filter @repo/web test:e2e --project=chromium-desktop-winner-chooses
```

To check a change to how tests or tools run, such as Playwright's config,
use a real run that reaches the part you changed, and keep it short: stop
once it gets there rather than playing a whole E2E game.

### Dev servers

Use the `dev-servers` skill to start, wait for and stop the app (port 3000),
Storybook (port 6006) or the docs site (port 5173).

When linking the user to a story, use the `link-stories` skill, not
Storybook's reviews (`/ui-review`), which a PR can't link to.

### CI logs

Find the run for a branch:

```bash
gh run list --branch i-123/short-description
```

Logs are only available once the whole run has finished, even for jobs that
finished earlier. Wait for the run in the background, then read the failures:

```bash
gh run watch 456 --compact --exit-status
gh run view 456 --log-failed
```

## Branches

All work that changes files happens on a branch for an issue. Before starting:

1. If the prompt doesn't reference an issue, search for an existing issue
   that covers the work, and file one with the `manage-issue` skill if there
   isn't one. This applies on another issue's branch too: work outside that
   issue gets its own issue and branch, unless the current PR needs it to
   pass CI, or the PR's own change is what makes it needed, such as a
   CLAUDE.md rule the change makes unclear or out of date
2. Create a branch for it with the `manage-branch` skill — unless the issue
   already has an open PR, in which case work on that PR's branch
3. Before changing anything, refine the issue, unless it was filed in this
   session after the same checks:
   - Confirm the problem in the code or the app, so you understand its cause,
     not just its symptoms
   - Check any fix it suggests is still right, including that a dependency it
     names is maintained and meant for the versions we use
   - Raise anything that's changed with the user before going ahead

When an issue marks part of the work as optional, or says it "could be its
own PR", look into it first: try it to see how big the change is and how well
it fits. Then recommend including or splitting it, with the reason, before
raising the PR. Don't leave it out without looking.

Only state how the game or app behaves, in issues, commits, PRs, docs,
diagrams or replies, once you've checked it in the code or the running app. Give a change's reason
as what the user asked for or what was measured, not a reason you've inferred.

## Skill scripts

Scripts that skills run live in `.claude/skills/<skill>/scripts/`, written in
TypeScript and run directly by Node. They're allowlisted, so each one must:

- Parse arguments with `parseArguments` from
  `.claude/skills/lib/script-helpers.ts`, which rejects any option the script
  doesn't declare, and validate every value
- Read bodies and comments from stdin, never from arguments, and only when a
  flag such as `--body` says one is piped in, so a script never has to guess
  what stdin is
- Run commands with zx's `$`, which quotes each value as a single argument
- Read JSON output with `fetchJson` and a Zod schema, then work with it in
  TypeScript rather than with jq
- Hard-code the repo or project each `gh` command acts on, e.g.
  `--repo ${REPO}`, so no argument can point it elsewhere
- Never push to `main` or force-push

Start each script with `#!/usr/bin/env node`, make it executable and add it
to the allowlist in `.claude/settings.json`. The exception is a script for
something rare enough that each run should ask for approval, such as
`create-milestone.ts`. Node only strips types, so use
erasable syntax only: no enums or parameter properties.

## Commits

Start the subject with one of these emoji, which PR titles use too:

- 🚀 features, and any change to game rules or user-visible behaviour
- 🔧 chores, maintenance, refactoring, tests, tooling
- 📚 documentation only
- 🐛 fixing something genuinely broken — not an intentional behaviour change

Don't add `Claude-Session:` trailers or any other Claude attribution lines.

## Pull requests

Use the `raise-pr` skill when opening a PR or updating its title or description.

Once the work for an issue is done and the tests, type check and formatting
pass, commit it and raise the PR without asking first. Ask first only when
part of the scope is still undecided.

## Docs

Docs live in `apps/docs`: how the app is built under `technical/`, how each
game works under `games/`. Link each new doc from `index.md`, and add it to
the sidebar in `apps/docs/.vitepress/config.ts`.

Diagrams are D2 files in `apps/docs/diagrams/`, each built to a `.light.svg`
and a `.dark.svg` when the docs site builds or starts. The SVGs aren't
committed. Link to the light one from a doc; the site swaps in the dark one.
To check a diagram compiles without starting the site:

```bash
pnpm --filter @repo/docs build:diagrams
```

When a change alters a flow or structure a diagram shows, update the diagram
in the same PR.

## Code conventions

### Progressive enhancement

Build each piece in layers, starting from the least the player might have:

1. Semantic HTML, ARIA and keyboard navigation, so it works without seeing
   the screen
2. Mobile layout, as the unprefixed classes
3. Larger screens, with `sm:`, `lg:` and so on, rather than `max-*` variants
4. Extras for players who haven't asked for less: `motion-safe:` for
   animations and transitions, and the same for translucency once there's a
   variant for it. Motion driven from JavaScript checks
   `matchMedia('(prefers-reduced-motion: no-preference)')`

Handle screen sizes with breakpoint classes, not JavaScript that reads the
screen size. Use JavaScript only for what CSS can't do, such as setting an
attribute, and then reuse a value a library already tracks rather than
matching the media query again.

When building a screen from an existing one, or redesigning one, list what the
existing screen does and keep each behaviour. Raise any you'd leave out with
the user before building.

While building a layout change, check every state it affects at smaller and
larger screen sizes. Look for layout shift between states (measure where key
elements sit in each), overlap, and content cut off at the worst case: the
most players, the longest names, every optional element showing, such as
a Yaniv sticker on every tag, and every message or state the element can show,
not just one example. Measure sizes in the running page or story rather than
adding them up from the classes, comparing states and checking what scrolls
with the `take-screenshots` skill's `measure-stories.ts`.

### Naming

Use full, descriptive names — no single-character variables or abbreviations,
including arrow function parameters and loop variables:

```ts
players.map((player) => player.name);
```

Name a new field, prop or variable with the terms the code around it already
uses for the same idea, e.g. `drawnFrom` beside `drawnCard`, not
`pickupSource`.

### Comments

Keep comments to a minimum and let names carry the meaning
(`useWaitForServerValue`, `DEFAULT_HAND_SIZE`).

- Do comment _why_ when a decision isn't obvious from the code, such as one
  that relies on browser behaviour, but not for ordinary layout choices like
  element order or spacing
- When a step needs a comment, put the `//` on that line, inside the function.
  When the whole function needs one, use a `/** */` doc comment above it
- Explain _how_ only in code that is rarely touched but important, such as auth
- Don't record history — no `// added to fix the issue in i-123`; that belongs
  in the PR description
- Keep a comment to the reason in a few words. Leave out anything a class
  name, prop or component name already says, including doc comments on props
  and schema fields that restate their name
- Say smaller and larger screens, not phones or desktop: layouts change with
  screen width, not device

### Imports

Use the `~` alias for all imports from `src/`:

```ts
import { Button } from '~/components/ui/button';
import { cn } from '~/utils/cn';
```

Import React's hooks, functions and types by name
(`import { useEffect, type ReactNode } from 'react'`), not through a `React`
namespace.

### Quotes

Single quotes throughout (enforced by Biome).

### Classnames

Use `cn()` (clsx + tailwind-merge) for all `className` composition:

```ts
import { cn } from '~/utils/cn';
<div className={cn('base-class', condition && 'conditional-class', className)} />
```

Write classes, and other values used once in JSX such as a media query string,
inline where they're used, not in constants such as `LINK_CLASS_NAME`. Keep
constants for values that are shared, are domain rules such as `MAX_PLAYERS`,
or drive logic such as a lookup table.

### Branded types

Primitive IDs and constrained strings use branded types — avoid using plain `string`:

```ts
// types defined in ~/types/entities.ts
userId: UserId;
name: PlayerName;
code: GameCode;
```

Cast raw strings when constructing test data or initial values: `'abc' as UserId`.

### Type assertions

Avoid `as` casts — they silence the compiler rather than prove the types line
up. Casting a raw value to a branded type and `as const` are fine. Elsewhere,
give values their type with an annotation or `satisfies`:

```ts
const roundScores: RoundScore[] = [];

const PLAYER_COLORS = {
  plum: { name: 'Plum', value: 'hsl(295 55% 50%)' },
} as const satisfies Record<string, { name: string; value: string }>;
```

Use `satisfies` when an annotation would widen the type and lose detail you
need, such as an object's exact keys.

### Types and schemas

Pair a Zod schema with each new type for data the server parses: what the
data stores hold, tRPC route inputs, and event inputs and outputs. Client
views built on the server, such as `toClientGameState`, don't need one. Put
the schema in the same file as the type:

```ts
export const fooSchema = z.object({ ... });
export type Foo = z.infer<typeof fooSchema>;
```

When a new schema covers values the code already lists elsewhere, such as an
API input's `z.enum(['deck', 'discard'])`, switch those copies to the new
schema in the same change.

### Stored state

Game and lobby state lives in Redis and is short-lived, so schema changes do not
need to be backwards compatible — games already in progress can break. Add new
fields as required, not optional or defaulted, and don't add fallbacks for
records written before the change.

### State operations

Every exported function in `server/state/**` that updates an existing store in
Redis wraps its whole body in `withLock` from `~/server/state/lib/locks`, so
concurrent requests can't overwrite each other:

```ts
withLock('yaniv', code, async () => { ... });
```

Creating a new store doesn't need a lock on that store — nothing else can be
using it yet.

### Component prop naming

Action callbacks: prop is `on<Action>`, the handler passed in is `handle<Noun><Action>`:

```ts
// prop definition
onCardClick: (card: Card) => void
// passed in by parent
<Hand onCardClick={handleCardClick} />
<Hand onCardClick={handleDiscardCardClick} />
```

Boolean props: `is<Noun><State>`:

```ts
isYanivCalled: boolean;
isHighlighted: boolean;
isFiftyScoreHalved: boolean;
```

### Component files

Components live in kebab-case directories with an `index.tsx` entry point:

```bash
components/my-component/index.tsx
```

Before adding a prop, component or function, look for one that already does
the job, in the same file and in `~/components/ui`, and reuse or extend it.

Give new UI elements their own component rather than adding JSX inline to an
existing component. A simple component that only its parent uses can live in
the parent's file while that file is still small. Give a bigger one its own
file in the parent's folder, and its own directory once anything else uses
it.

`~/components/ui/` holds the base components: buttons, links, inputs, cards
and so on. Build standard elements from these rather than styling raw
elements or `next/link` directly. When one needs more behaviour that other
games could use, add it to that component as a prop or part, rather than
wrapping it in a game-specific component or adding a second version beside it.

When a second game needs something another game already has, such as a screen
or a lobby section, extract the shared part into `~/components` with each
game's own parts passed in as children or props, rather than copying it. Don't
build the shared version before a second game needs it.

## Testing

### Test naming

- Describe behavior in plain language — never reference prop or parameter names in test titles
- ✓ "shows Yaniv called marquee when Yaniv has been called"
- ✗ "shows marquee when isYanivCalled is true"
- ✓ "shows halved indicator for 50 when fifty score has been halved"
- ✗ "shows halved indicator for 50 when isFiftyScoreHalved is true"
- ✓ "calls the Yaniv handler when Yaniv is called"
- ✗ "calls the Yaniv handler when Yaniv! is clicked"

### Assertions

- Use `@testing-library/jest-dom` for DOM assertions — it's the RTL-recommended companion library
- `toBeInTheDocument()` for presence, `not.toBeInTheDocument()` for absence
- `toHaveBeenCalledOnce()` for callback assertions (Vitest spy matcher)
- Prefer accessible queries (`getByRole`, `getByText`, `getByLabelText`) over `getByTestId` — test IDs are a last resort for when no semantic query applies

### Structure

- Group related tests in nested `describe` blocks by feature/stage, not by prop
- Fresh `vi.fn()` instances per test when asserting a handler was called
- Shared `vi.fn()` (e.g. `noop`) is fine for handlers that are not under test
- Freeze the clock with `vi.useFakeTimers({ toFake: ['Date'] })` in tests
  that compare timestamps, so two clock reads can't land either side of a
  second
- Test only what the unit adds — don't re-test its dependencies or third-party libraries
- Share test helpers from `~/test-utils/` rather than copying them between files

### Test data

- Reuse the test data builders in `~/test-utils/` (e.g. `buildPlayer`, `buildInProgressState`) instead of writing full object literals, passing only the fields the test cares about
- If a test needs a shape no builder covers, add or extend a builder there
- When a new field is added, give the builder a default value for it rather than updating every test
- Keep test data within the game's limits, such as `MAX_PLAYERS`, so tests and stories only show states a real game can reach

### Stories

- Give each new component its own stories, even when a parent's stories already render it
- Stories don't set a viewport or come in per-size copies; the viewport toolbar picks the size
- A `play` function can't rely on an element that only exists at one size, as story tests render at one size

### Mocking

- Mock complex sub-components to test parent logic in isolation
- Use `data-testid="card-{suit}-{rank}"` on mocked card components for reliable selection
- Mock layout wrappers (e.g. `GameLayout`) with a simple children passthrough
- Mock unrelated interactive sub-components (e.g. `EmojiReactions`, `HowToDialog`) with stubs
