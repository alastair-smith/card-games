#!/usr/bin/env node
import {
  exitWithUsage,
  parseArguments,
  readStdin,
} from '../../lib/script-helpers.ts';
import {
  parseSessionId,
  readWatchList,
  today,
  writeWatchList,
} from '../../run-retro/scripts/watch-list-store.ts';

const usage =
  'Usage: add-retro-note.ts --session <session id> --note  (note read from stdin)';

const { session, note: isNotePiped = false } = parseArguments(usage, {
  options: {
    session: { type: 'string' },
    note: { type: 'boolean' },
  },
}).values;

if (!isNotePiped) {
  exitWithUsage(usage);
}

const sessionId = parseSessionId(session);
const watchList = await readWatchList();
const note = await readStdin('note', usage);

const id = Math.max(0, ...watchList.notes.map((retroNote) => retroNote.id)) + 1;
watchList.notes.push({ id, note, date: today(), session: sessionId });

await writeWatchList(watchList);
console.log(`Added note ${id} for the next retro.`);
