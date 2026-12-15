#!/usr/bin/env node
import { z } from 'zod';
import {
  exitWithError,
  POSITIVE_INTEGER,
  parseArguments,
} from '../../lib/script-helpers.ts';
import {
  getPreviewOrigin,
  getStoryUrl,
  runStorybookTool,
} from './storybook-tools.ts';

const usage = 'Usage: changed-stories.ts [--pr <PR number>]';

const { pr } = parseArguments(usage, {
  options: { pr: { type: 'string' } },
}).values;

if (pr !== undefined && !POSITIVE_INTEGER.test(pr)) {
  exitWithError(`--pr must be a PR number such as 489, not '${pr}'.`);
}

const changedSchema = z.object({
  stories: z.array(
    z.object({
      storyId: z.string(),
      statusValue: z.string(),
      title: z.string(),
      name: z.string(),
    }),
  ),
  unreachableFiles: z.array(z.string()),
  changedConfigFiles: z.array(z.string()),
});

// Since main, so it covers the branch's commits as well as uncommitted changes
const { stories, unreachableFiles, changedConfigFiles } =
  await runStorybookTool(
    ['stories', 'changed'],
    { since: 'main' },
    changedSchema,
  );

if (stories.length === 0) {
  console.log('No stories show a change on this branch.\n');
}

const storiesByTitle = Map.groupBy(stories, (story) => story.title);
for (const [title, titleStories] of storiesByTitle) {
  console.log(`=== ${title}`);
  for (const story of titleStories) {
    const status = story.statusValue.replace('status-value:', '');
    console.log(`${status}  ${story.name}\n   ${getStoryUrl(story.storyId)}`);
    if (pr) {
      console.log(
        `   ${getStoryUrl(story.storyId, undefined, getPreviewOrigin(pr))}`,
      );
    }
  }
  console.log('');
}

if (unreachableFiles.length > 0) {
  console.log(
    `No story reaches these changed files; pass the components that use them to find-stories.ts:\n${unreachableFiles.map((file) => `  ${file}`).join('\n')}\n`,
  );
}

if (changedConfigFiles.length > 0) {
  console.log(
    `These Storybook config files changed, so every story may look different:\n${changedConfigFiles.map((file) => `  ${file}`).join('\n')}`,
  );
}
