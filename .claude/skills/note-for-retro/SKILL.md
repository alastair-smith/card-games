---

name: note-for-retro
description: Save a note for the next retro, such as something to change in how we work, so the retro raises it. Use whenever the user says "note for the retro", "for the retro", "raise this at the retro" or similar, rather than saving it to memory.
---

# Note something for the retro

Save the note in the user's own words, tidied into a sentence or two that
will make sense to a retro in another session: what happened and what they'd
like to change. Pass the session ID, the transcript's file name, which
`list-llm-approvals.ts` prints on its first line:

```bash
./.claude/skills/run-retro/scripts/list-llm-approvals.ts

./.claude/skills/note-for-retro/scripts/add-retro-note.ts --session <id> --note <<'EOF'
…
EOF
```

The note goes into `run-retro`'s `watch-list.json`, which is committed, so
commit it with the work on the current branch. `show-watch-list.ts` prints
the notes at the start of the next retro.

Confirm to the user in one line that the note is saved, then carry on with
what you were doing.
