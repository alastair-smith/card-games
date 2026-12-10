#!/usr/bin/env node
import { exitWithUsage, parseArguments } from '../../lib/script-helpers.ts';
import {
  parseNoteId,
  readWatchList,
  writeWatchList,
} from './watch-list-store.ts';

const usage = 'Usage: remove-retro-note.ts --id <note id>';

const { id } = parseArguments(usage, {
  options: { id: { type: 'string' } },
}).values;

if (!id) {
  exitWithUsage(usage);
}

const watchList = await readWatchList();
const removedNote = parseNoteId(watchList, id);
watchList.notes = watchList.notes.filter((note) => note !== removedNote);

await writeWatchList(watchList);
console.log(`Removed note ${removedNote.id}.`);
