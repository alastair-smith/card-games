# Testing Strategy

Every pull request runs static checks, and one that changes the app also runs four kinds of test, from fastest to slowest. Each catches a different kind of mistake, so a change is checked from its types up to a full game in a real browser.

## Overview

| Check             | Tooling                                                                                                                      | What it checks                                             | CI job                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------- |
| Static checks     | [Biome](https://biomejs.dev), [TypeScript](https://www.npmjs.com/package/typescript)                                         | Lint, formatting and types across the repo                 | Lint                                                |
| Unit tests        | [Vitest](https://www.npmjs.com/package/vitest), [jsdom](https://www.npmjs.com/package/jsdom)                                 | Functions and components on their own                      | Test                                                |
| Story tests       | [Storybook](https://www.npmjs.com/package/@storybook/addon-vitest), [Vitest browser mode](https://vitest.dev/guide/browser/) | Each story renders and its `play` function passes          | Story Tests                                         |
| Integration tests | [Vitest](https://www.npmjs.com/package/vitest), [Redis](https://redis.io)                                                    | The data layer against a real Redis                        | Integration Tests                                   |
| E2E tests         | [Playwright](https://www.npmjs.com/package/@playwright/test)                                                                 | A full game of each game in real browsers, against a build | E2E Tests (4 setups), Shithead E2E Tests (2 setups) |

The test jobs only run when a pull request changes the app: `apps/web/`, `packages/`, the root package, workspace and `turbo.json` files, or the CI workflows and actions. The build and E2E jobs also skip changes only to Storybook's config in `apps/web/.storybook/` or to story files, as neither is part of the built app. The Lint, Docs and PR Title jobs always run.

## Static checks

**Tooling:** [Biome](https://biomejs.dev) for linting and formatting, including the Markdown and YAML files, and [TypeScript](https://www.npmjs.com/package/typescript) for type checking each package.

**Run locally** from the repo root:

```bash
pnpm format:fix   # fix lint and formatting
pnpm typecheck    # check types in every package
pnpm lint         # both checks, without fixing, as CI runs them
```

**CI job:** Lint, which runs `pnpm lint`.

Two more checks run on every pull request:

- **Docs** builds the diagrams and the docs site, which fails on a diagram that doesn't compile or a broken link. See [Documentation](./documentation.md)
- **PR Title** checks the title starts with one of the emoji in CLAUDE.md's commit conventions

## Unit tests

**Purpose:** check individual functions and components on their own. These are the fastest tests.

**Tooling:** [Vitest](https://www.npmjs.com/package/vitest) in [jsdom](https://www.npmjs.com/package/jsdom), with [Testing Library](https://www.npmjs.com/package/@testing-library/react) and [jest-dom](https://www.npmjs.com/package/@testing-library/jest-dom) for components.

**Scope:** any `*.test.ts` or `*.test.tsx` file in `apps/web`, apart from the integration tests, such as:

- Game state functions, such as playing cards, picking up and calling Yaniv
- Components, such as the hand, turn actions and round summary
- Utilities, such as scoring and sorting cards

**What they don't cover:** layout and styles, which jsdom doesn't render, Redis, or a game across several requests.

**Run locally:**

```bash
pnpm --filter @repo/web test src/path/to/file.test.tsx   # one file
pnpm test                                                # every unit test
```

**CI job:** Test.

## Story tests

**Purpose:** check each component renders in a real browser, in every state its stories show. A story with a `play` function also clicks or types through it and checks the result.

**Tooling:** [Storybook's Vitest addon](https://www.npmjs.com/package/@storybook/addon-vitest) turns each story into a test, run in Chromium through [Vitest browser mode](https://www.npmjs.com/package/@vitest/browser-playwright). The [accessibility addon](https://www.npmjs.com/package/@storybook/addon-a11y) checks each story too, but reports problems as warnings rather than failing the test.

**What they don't cover:** the server, or components wired together beyond what a story renders.

**Run locally:**

```bash
pnpm --filter @repo/web test:stories src/path/to/file.stories.tsx   # one story file
pnpm --filter @repo/web test:stories                                # every story
```

**CI job:** Story Tests.

**Hosted:** `main`'s stories are at [stories.playcards.games](https://stories.playcards.games), and each pull request that changes the app gets a preview. A comment on the PR shows whether it's building, ready, updating or failed, and links to it. Both are Cloudflare Worker deploys from the [Deploy Stories](https://github.com/alastair-smith/card-games/blob/main/.github/workflows/deploy-stories.yml) workflow, set up in [`wrangler.jsonc`](https://github.com/alastair-smith/card-games/blob/main/apps/web/wrangler.jsonc). Previews use Cloudflare's [Worker Previews](https://developers.cloudflare.com/workers/previews/), named `pr-<number>` and deleted when the PR closes. Pull requests from forks or Dependabot get no preview, as GitHub doesn't give their runs the Cloudflare secrets.

The production deploy reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the `stories` GitHub environment, which only `main` can deploy to. Previews read their own token from the `stories-preview` environment, which any branch in this repo can use.

## Integration tests

**Purpose:** check the data layer against a real Redis, where a mock would hide how Redis orders and stores values.

**Tooling:** [Vitest](https://www.npmjs.com/package/vitest) with [ioredis](https://www.npmjs.com/package/ioredis), against [Redis](https://redis.io).

**Scope:** `*.integration.test.ts` files, which cover the deck and discard pile, such as the deck drawing cards in the order it was created. Each test generates its own game code, so tests don't share state.

**What they don't cover:** the tRPC procedures, the game state functions built on the data layer, or the UI.

**Run locally** from the repo root, which starts Redis in Docker first:

```bash
pnpm test:integration
```

**CI job:** Integration Tests, with Redis as a service container.

## E2E tests

**Purpose:** check a complete game works in real browsers, against a production build with Redis.

**Tooling:** [Playwright](https://www.npmjs.com/package/@playwright/test).

**Scope:** one test per game, each playing a full game from creating the lobby to the game-over screen. Each player has their own browser context.

- **Yaniv** (`e2e/yaniv-simulation.spec.ts`): 3 players. Player 1 picks the best move each turn and the others the worst, so the game reaches an end
- **Shithead** (`e2e/shithead-simulation.spec.ts`): 2 players, who each swap a card and confirm. The host plays every card of its lowest rank, saving magic cards, so it gets through its cards quickly. The guest helps it, playing one card a turn: a 10 to burn the pile, or its lowest card for the host to play on. It picks up the pile whenever it can't beat the host's cards. The test fails unless the game had a pick-up, a burn, and plays from face-up and face-down cards

The Playwright projects are four browser setups: `chromium-desktop`, `chromium-mobile`, `firefox-desktop` and `firefox-mobile`.

**Run locally** in the background, as a run takes a few minutes. Playwright reuses the dev server on port 3000 if it's running. Name a spec file to run one game:

```bash
pnpm --filter @repo/web test:e2e --project=chromium-desktop
pnpm --filter @repo/web test:e2e --project=chromium-desktop e2e/shithead-simulation.spec.ts
```

**CI jobs:** one job per game and browser setup, each against the build from the Build job. E2E Tests runs Yaniv in all four setups, and Shithead E2E Tests runs Shithead in `chromium-desktop` and `chromium-mobile`. A failing run uploads its Playwright trace.
