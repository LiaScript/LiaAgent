# Debug Mode

Read only when `node specs/dashboard/status.mjs` ends its first line with `debug on` (the journal header says
`debug: true`), once per session. Then every command – typed or clicked, of every agent – leaves one record in
`debug/`: what was hard, how long it took, how good the result is. The records are bookkeeping for the
developers of this assistant (`docs/debug-mode.md`); the instructor never sees them. Without `debug on`, none
of this applies.

## Start

As the command's first step, before reading its task file (`start`, `open-chat`: after their browser-first calls):
`node specs/dashboard/debug-record.mjs start --agent <teaching|artist|learner|development> --task <command without colon> [--params <json>] [--origin chat|terminal]`
— `--origin chat` when the command came as a browser event; `--harness opencode|vibe|cline` when you know you run
in one of these (Claude Code and Codex are detected). Note the printed id. A sub-procedure that a task
runs inside its loop (`build-session` → `review-as-persona`, `create-image`, `generate-image`; `quick-course` →
`publish-page`) gets its own record with `--parent <id>` of the running one.

## While working

Keep the struggles in mind with their place (file and step). Nothing of this goes into the chat, the journal
or the material.

## Finish

Before the closing message (`data/agent-links.md` → Handling a `command` Event → Finish; in the terminal
before the summary), after `tasks/update-dashboard.md` or the script that wrote the overview: write the draft
`.cache/debug-<id>.json` with the file-write tool, then run
`node specs/dashboard/debug-record.mjs finish <id> --from .cache/debug-<id>.json`. The script measures the
duration and counts the writes; a refused draft names the field – correct it and run again. The draft:

```json
{"outcome": "done | partial | aborted | blocked | needs-instructor", "outcome_note": "optional, ≤ 300 characters",
 "steps": {"planned": 6, "done": 6, "loops": 0, "cap_hit": false}, "writes": {"by_hand": 1},
 "reads": [{"file": "specs/tasks/quick-fix.md", "needed": "yes | partly | no"}],
 "instructor": {"questions": 1, "info_missing": 0, "forms": 1},
 "struggles": [{"tag": "spec-unclear", "where": "tasks/quick-fix.md step 3", "note": "≤ 300 characters", "cost": "low | medium | high"}],
 "quality": {"self": 4, "reason": "≤ 300 characters", "checks": {"validate_journal": "pass | fail | not-run", "check_material": "pass | fail | not-run"}},
 "lesson": "one sentence: what would have made this cheaper or better",
 "spec_suggestion": {"file": "specs/tasks/quick-fix.md", "change": "optional"}, "model": "optional"}
```

Tags: `spec-unclear`, `spec-missing`, `spec-overread`, `tool-error`, `tool-refused`, `mcp-gate`, `script-error`,
`validation-fail`, `rework`, `instructor-info-missing`, `context-loss`, `loop-cap`, `wrong-section`,
`slow-model`, `other` (meanings: `specs/dashboard/debug-schema.json`). `reads` lists every file read for this
command; `needed: no` is a finding, not a confession. Grade honestly: `self` 4 or 5 only for `done` without
open warnings. A cancelled or broken-off command: `node specs/dashboard/debug-record.mjs abort <id> --reason "<why>"`.

## Rating form

Only with the MCP gate open, never after `start` or `open-chat`: in the same turn as the closing message
and its links (no step of its own), one `chat` with `wait: false`, the question "Was this step's result usable?" and
`"inputs": [{"id": "debug-rating-<id>", "type": "buttons", "options": ["👍 usable", "👎 not usable", "❓ unclear"]}]`
– question and options in the course language, after `data/chat-dialog.md` → Forms; the record id in the form
id tells two open forms apart. Its `answer` event: only `node specs/dashboard/debug-record.mjs rate <id> --value good|bad|unclear`, no chat reply. No answer means nothing; never ask
again. The form changes no turn rule and no waiting loop.

## Never

A record carries never a word of the instructor, never course content, never product names. No record entry
in the overview, in `## Notes Backup` or in the chat. `debug-harvest.mjs` and `debug-summary.mjs` are
developer tools, never part of the course dialog.
