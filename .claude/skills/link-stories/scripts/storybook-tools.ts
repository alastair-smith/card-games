import type { z } from 'zod';
import { $capture, fetchJson } from '../../lib/script-helpers.ts';

export const STORYBOOK_ORIGIN = 'http://localhost:6006';

export const STORY_ID = /^[a-z0-9-]+--[a-z0-9-]+$/;

/**
 * Runs one of Storybook's `storybook tools` commands with `input` as its
 * arguments and returns its JSON result checked against `schema`. Most run
 * from the Storybook config alone; `stories preview` needs Storybook running.
 */
export async function runStorybookTool<Schema extends z.ZodType>(
  command: [toolset: string, tool: string],
  input: Record<string, unknown>,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const [toolset, tool] = command;
  return fetchJson(
    schema,
    $capture`pnpm --silent --filter @repo/web exec storybook tools ${toolset} ${tool} --json --input ${JSON.stringify(input)}`,
  );
}

/**
 * A PR's Storybook preview. Deploy Stories deploys it as preview `pr-<number>`
 * of the `card-games-stories` worker, so its URL follows from the PR number.
 */
export function getPreviewOrigin(prNumber: string): string {
  return `https://pr-${prNumber}-card-games-stories.al-smith-dev.workers.dev`;
}

/**
 * The story in Storybook's UI, where the toolbar can change the viewport.
 * `args` is the `args` parameter as Storybook encodes it, e.g.
 * `user.name:Roz;user.isReady:!true`.
 */
export function getStoryUrl(
  storyId: string,
  args?: string,
  origin: string = STORYBOOK_ORIGIN,
): string {
  const url = `${origin}/?path=/story/${storyId}`;
  return args ? `${url}&args=${args}` : url;
}
