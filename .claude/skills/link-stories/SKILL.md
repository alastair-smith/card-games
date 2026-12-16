---

name: link-stories
description: Give the user links to Storybook stories, optionally with args set, e.g. a long player name, and find which stories a branch's changes affect or which render a component. Use whenever linking the user to a story to check a change, or listing changed stories on a PR.
---

# Link to stories

The scripts run Storybook's `storybook tools` CLI. Only `story-url.ts` needs
Storybook running (see the `dev-servers` skill). They print links to the story
in Storybook's UI (`?path=/story/…`). When a change looks different at smaller
and larger screen sizes, tell the user to switch size with the viewport button
in Storybook's toolbar.

Use these links rather than Storybook's reviews (`/ui-review`,
`review create`), which only exist on the local dev server.

## Find the stories a branch changes

```bash
./.claude/skills/link-stories/scripts/changed-stories.ts
```

It lists every story that the branch's commits and uncommitted changes reach,
grouped by story title. `modified` stories are in a changed story file or
import a changed file directly;
`affected` stories reach it through other components, such as the game
screens that use a changed button. It also lists changed files no story
reaches: pass the components that use them to `find-stories.ts`.

## Find the stories for a component

```bash
./.claude/skills/link-stories/scripts/find-stories.ts --component apps/web/src/components/ui/dialog/index.tsx
```

`--component` repeats. For each component it lists the stories that render
it, with a link to each. The number before each story is how many imports
separate it from the component: 1 imports it directly, 2 or more reach it
through other components. A component no story renders says so; don't guess
an ID for it.

## Link to one story

```bash
./.claude/skills/link-stories/scripts/story-url.ts --story lobby-players--min-players-not-met
```

It checks the story exists, then prints its title and link. Prefer a story
that already shows the case. When none does, pass `--props` and pipe the args
to set as JSON, in a quoted heredoc:

```bash
./.claude/skills/link-stories/scripts/story-url.ts --story lobby-players--min-players-not-met --props <<'EOF'
{"user": {"isReady": true, "name": "A very long player name", "nameError": ""}}
EOF
```

Storybook only reads arg values made of letters, numbers, spaces, underscores
and dashes from a link, and drops anything else. For other values, or args
such as JSX, give the user written steps instead.

## Hosted stories

`main`'s stories are at `https://design.playcards.games`, and each PR that
changes the app gets a preview. When the branch has a PR, pass `--pr` with its
number to any script, and it prints each story's link on that preview too,
built from the PR number:

```bash
./.claude/skills/link-stories/scripts/find-stories.ts --component apps/web/src/components/ui/dialog/index.tsx --pr 489
```

Give those links straight away, without waiting for the preview. It updates a
few minutes after each push, and the Deploy Stories workflow's comment on the
PR shows whether the latest push has deployed. PRs from forks or Dependabot
have no preview.
