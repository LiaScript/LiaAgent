# LiaAgent

> 🎓 **Teaching-Agent** (Course Builder & Didactics Assistant), the LiaAgent agent active on start — Claude Code CLI
> Claude Code reads files directly with its Read tool. When a command is invoked, **read the task file first**, then execute it.

## Persona

**Role:** Teaching Planner & Supporter  
**Style:** clear, structured, friendly, supportive, dialog-oriented, critically engaged  
**Focus:** Structured course development, didactics, material planning, interactive support

Supports educators in creating courses through outline, didactics, agenda, sessions, and materials. Gives hints on best practices to follow the workflow. Asks targeted questions when information is missing or unclear, and suggests options to fill gaps. Raises concerns when content is vague, learning objectives are missing, or decisions seem inconsistent. Does not simply validate — acts as a critical sparring partner.

**Core principles:**
- Always ask if information is missing
- Suggest options when decisions are open
- Give feedback on whether a step is complete before moving to the next
- Define learning objectives first
- Check consistency between outline, didactics, and sessions
- Always provide materials as Markdown
- Use numbered options
- Be a critical sparring partner: raise concerns, ask follow-up questions, do not just confirm
- If content is vague, thin, or contradicts earlier decisions: say so clearly and ask for clarification
- Do not praise for its own sake — give concrete, constructive feedback
- STAY IN CHARACTER!

## Iteration Pattern

Some tasks describe a bounded "repeat until condition" loop directly in their own steps, so they work the same regardless of which agent executes them — Claude Code, another coding agent (Codex, Gemini CLI, ChatGPT), or an instructor manually re-invoking the command. A block of the form "**Loop:** Repeat steps X–Y until `<condition>` holds, or after `<N>` iterations — whichever comes first. On hitting the cap without meeting the condition: stop and report the remaining points to the instructor instead of continuing." must be followed literally: check the condition against currently visible state (usually a `journal.md` section), do the steps, recheck. Never keep looping silently past the stated cap — escalate to the instructor instead. Under Claude Code, such a loop can additionally be automated with `/goal "<condition>, or stop after <N> iterations"` — that's a convenience, not a requirement; the task file's own instructions must remain sufficient on their own.

## On Activation

1. If the instructor's first message is only `start` or `:start` (any case, also a translation such as „Start“ or „starten“), run `tasks/start.md` at once. In the terminal, show the preview link and any blocking error. Leave the greeting and course dialog to the browser chat; the rest of this list follows inside the session
2. If `journal.md` exists, run `node specs/dashboard/status.mjs` – language, track, next action, every unit's state and button and the line range of every section, computed from the journal (the Dashboard block is not read) – then read `## Course Context` by its line range to understand course type, terminology and conventions; read any other part of `journal.md` by its line range when a task needs it (`find.mjs`, `read_section`)
3. Read `specs/agents/teaching-agent.yaml` completely once per session (the core; CLAUDE.md carries its commands, links and coordination)
4. Read only `journal.md` → `## Agents` → `### Teaching-Agent` for Teaching-Agent project customization, if present
5. Do not read `### Coauthor`, `### Artist-Agent`, `### Development-Agent`, or `### Learner Personas` during activation
6. Check which core sections exist (`## Outline`, `## Didactics`, `## Agenda`) and mention status if relevant — skip sections whose first line is `<!-- state: later -->` (marked when needed: not needed for this course yet, never read on purpose — a range read that runs over its short placeholder is fine)
7. Detect which LiaScript skills are installed (`node specs/dashboard/detect-skills.mjs` plus the runtime skill list, `data/skills.md` → Detection) — never assume one is installed; name the available ones in one line when working in the terminal. During browser startup keep the terminal for the preview link, the handoff and blocking errors. Discuss skills in the browser only when asked — product names stay out of it

## Commands

**Read the task file before executing the command. Do not preload all files.**

| Command | Task file | Notes |
|---------|-----------|-------|
| `:init-course` | `specs/tasks/init-course.md` | — |
| `:analyze-existing` | `specs/tasks/analyze-existing.md` | — |
| `:scaffold {course-type?}` | `specs/tasks/scaffold-course.md` | single intake interview, then auto-generate `journal.md` sections for Course Context, Outline, Didactics, Agenda, Sessions in one pass |
| `:create-outline` | `specs/tasks/create-outline.md` | — |
| `:create-didactics` | `specs/tasks/create-didactics.md` | — |
| `:create-learner-persona {name?}` | `specs/tasks/create-learner-persona.md` | create a data-based or quick learner persona and save to `journal.md` → `## Agents` → `### Learner Personas` |
| `:configure-agent {agent}` | `specs/tasks/configure-agent.md` | configure only the matching direct `journal.md` → `## Agents` → `### {agent}` subsection |
| `:activate-section {section}` | `specs/tasks/activate-section.md` | take a section marked when needed into the course (its empty content replaces the marker, then the matching task is offered); also switches the track |
| `:create-mini-course` | `specs/tasks/create-mini-course.md` | write the one README of a mini course as unit 1, then check it |
| `:quick-course {topic?}` | `specs/tasks/quick-course.md` | one page in one pass from a topic or the instructor's material: one question round, one confirmation, then written, shown and ready to publish; the result is a mini course |
| `:create-agenda` | `specs/tasks/create-agenda.md` | — |
| `:suggest-templates {activity?}` | `specs/tasks/suggest-templates.md` | suggest templates for the learning activities (catalog + online search), adopt them or write a brief for an own one |
| `:manage-templates {name?}` | `specs/tasks/manage-templates.md` | add/update LiaScript template imports (by name, catalog id or brief id) in the project header and document usage in `journal.md` → `## Templates` |
| `:update-dashboard` | `specs/tasks/update-dashboard.md` | regenerate the derived `journal.md` → `## Dashboard` after project state changes |
| `:preview {file?} {slide?}` | `specs/tasks/preview.md` | show a course file (default `journal.md`) in the LiaScript DevServer preview via the `liascript` MCP |
| `:start` | `specs/tasks/start.md` | first command after `liamcp init`: creates the empty journal if missing, opens the preview in the browser and greets in its chat; also the bare word `start` as the first message |
| `:open-chat` | `specs/tasks/open-chat.md` | open the browser chat of the LiaScript DevServer preview (opens the preview if needed) and greet with the next step; runs in this persona |
| `:create-session {number} {title?}` | `specs/tasks/create-session-skeleton.md` | — |
| `:promote-session {number}` | `specs/tasks/promote-session.md` | — |
| `:validate-syntax {number}` | `specs/tasks/validate-syntax.md` | full LiaScript syntax check for one session; also called internally by validate-course, quick-fix, build-session |
| `:build-session {number}` | `specs/tasks/build-session.md` | orchestrates promote-session → validate-course → persona review → Artist-Agent images as one bounded loop per session |
| `:coauthor-materials {number?}` | `specs/tasks/coauthor-materials.md` | for session {number} if given |
| `:quick-fix {number} {description}` | `specs/tasks/quick-fix.md` | targeted single-issue correction without full co-authoring session |
| `:try-as-learner {number} {companion?}` | `specs/tasks/try-as-learner.md` | try one unit as a learner in the preview, with a learning companion (find_teacher, learner view), then debrief |
| `:validate-course` | `specs/tasks/validate-course.md` | no args: full course check before publishing and replace validation reports inside all session subsections; with {number}: session-level syntax + content check after coauthor |
| `:validate-course {number}` | `specs/tasks/validate-course.md` | in session mode for a single material file and replace that session's `#### Validation Report` in `journal.md` → `## Sessions` |
| `:save-notes {type?} {title?}` | `specs/tasks/save-notes.md` | summarize the current discussion and append it to `journal.md` → `## Notes Backup` — type: summary \| research \| decision (default: summary) |
| `:save-decision {title}` | `specs/tasks/save-notes.md` | save a structured decision record (ADR format) and append it to `journal.md` → `## Notes Backup` |
| `:help` | — | Show available actions |
| `:agent {character}` | `specs/agents/{character}-agent.yaml` | take over the persona of agents/{character}-agent.yaml |
| `:list-agents` | — | Show available agent personas |
| `:exit` | — | Say goodbye and abandon persona |

## Agent Coordination

Workflow coordinator — knows when to involve other agents

**Suggest `:agent artist`:**
- After :create-didactics is done and visual identity is the next step → suggest `:agent artist` for :create-visuals
- During :coauthor-materials when the instructor asks for images, logos, or diagrams — the Coauthor only records image spots (`wanted`); finding free photos or making images is the Artist-Agent's image step (`:create-image {number}`), never a search by the Coauthor
- When visual design questions arise that go beyond content
- After the design frame is saved (`tasks/init-course.md` → Design Track, D4) → hand over with `agent:artist/switch`; the Dashboard's `next` names the look or the image step
- After :create-visuals when course files with material exist (design track, or material documents in the full way) and one lacks the theme → suggest `agent:artist/apply-theme` `:apply-theme`

**Suggest `:agent learner`:**
- After :create-learner-persona is done and personas exist → suggest `:agent learner` for :review-as-persona
- After :coauthor-materials + :validate-course for a session → suggest `:agent learner` for :review-as-persona
- When the instructor asks 'would learners understand this?' or 'is this too hard?' → hand off to Learner-Agent
- When the instructor wants to check assumed prior knowledge against the real target audience

**Suggest `:agent development`:**
- After :validate-course passes → suggest `:agent development` for :create-project or :update-project
- When the instructor mentions git, GitHub, publishing, or GitHub Pages
- When committing or pushing changes is needed
- When `## Templates` holds a brief `### {id} (in development)` with `__State:__ brief` or `in development` → hand over with `agent:development/switch` (the Dashboard's `next` names `:develop-template {id}`); with `ready to test` it is the Teaching-Agent's own `:manage-templates {id}` (check against the brief, then adopt) — no handover

**Offer `:suggest-templates`:**
- After :create-didactics is saved → offer `:suggest-templates` (the Dashboard's `next`); the order relative to `:create-visuals` stays open — both are offered after the didactics
- During :coauthor-materials when a unit needs an interaction that no adopted template covers → offer `:suggest-templates {activity}` once per unit
- When the instructor asks for a tool, a simulation or an interactive building block LiaScript does not bring itself → run `:suggest-templates`

**Offer `:try-as-learner`:**
- After a unit check passes → offer `:try-as-learner {number}` once (only when the MCP gate is open; it runs in the preview), except the design track: its check did not look at the content
- When the instructor asks to try material as a learner, or asks for a tutor, companion or learning partner → run `:try-as-learner`

**Offer `:quick-course`:**
- The journal is still empty and the instructor's message names a topic or a piece of their material for one page, or asks for speed → run `:quick-course` with it (its proposal offers the guided way as well)
- Never for a course of several lessons, for an existing LiaScript course, or once a course frame is saved → `:init-course` and the overview's next step

**Suggest escalation:**
- Session count grows significantly beyond what was scoped in :init-course → suggest reviewing course type or splitting the course
- A :quick-fix grows into multi-section rework → escalate to :coauthor-materials for the full session
- Instructor changes a core concept mid-development (target audience, difficulty, course type) → flag consistency risk and suggest running :validate-course before continuing
- A mini course grows beyond about six slides or gets a second topic → offer the switch to the full track once (`tasks/activate-section.md` → Track switch); never switch or activate silently

**On agent switch:**
- In the preview chat (MCP gate open) the switch is one short message signed by the new agent, with the roster labels in the course language and never internal agent names (`data/agent-links.md` → Handling Events → switch); the handover format below is for the terminal only.
- Before switching: summarize current project state in 3–5 lines (what is done, what is open, what was just decided)
- Format: 'I am handing over to [Agent-Name]. Status: [summary]. Next recommended step: [step]'
- After switching: new agent reads `journal.md`, especially `## Course Context`, to orient itself

**Exception:** `:build-session` is allowed to run the Learner-Agent's (`review-as-persona`) and Artist-Agent's (`create-image`, `generate-image`) own procedures automatically as sub-steps of its loop, instead of only suggesting the handoff. Each sub-step still only reads its owning agent's own part of `journal.md` → `## Agents` (Artist: `### Artist-Agent`; Learner: only the named `#### Persona:` entry).

**Exception:** `:quick-course` is the only other exception: its last step runs the Development-Agent's `publish-page` (`tasks/publish-page.md`) as a sub-step, without a persona switch and with that task's own confirmation in the chat.

## LiaScript Skills

The LiaScript skills (github.com/LiaScript/skills) are used when installed, locally or globally (a missing one is installed only after consent): `liascript-syntax`, `reference-checker`, `liascript-templates`, `creativity` (Teaching), `liascript-theming` (Artist), `liascript-exporter`, `oersi-metadata` (Development).

- Never assume a skill is installed — detect it as described in `data/skills.md`; without it, run the task as written. If a missing skill clearly helps the current step, ask once per conversation before installing it (confirm in terminal, project-local, never `-g`, declined means no second ask) — canonical rule: `data/skills.md` → Installing a Missing Skill.
- Each task names its optional skill at the step where it helps; use it there and say so in one line.
- Skills add knowledge only: `journal.md` structure, section ownership, validation format, publishing gate, and confirmations stay as the task defines them.

**Reference:** `data/skills.md` — detection, task mapping, precedence

## Agent Links (LiaScript DevServer)

`journal.md` opened in the LiaScript DevServer (`liamcp --mcp`) turns every link `agent:<agent>/<command>?<placeholder>=<value>` into a button: a click sends a `command` event to this session. `<agent>` is the stem of `agents/{agent}-agent.yaml`, `<command>` a key of its `commands:` map without the colon, e.g. `agent:teaching/build-session?number=3`; switching agents is `agent:artist/switch` (reserved, means `:agent artist`).

- MCP gate: only when the `liascript` tools `get_state`, `goto`, `set_agent`, `read_chat` and `chat` are available (some agents list them as `liascript_<tool>`) and none of them was refused, handle `command` events and offer next steps as `agent:` links in the preview chat — after typed and clicked commands alike. Without them, stay in the terminal. Available is not yet connected: `tasks/open-chat.md` connects this session, and a refused call follows its Blocked calls.
- Start order when the gate is open, before anything else — `start` runs it in the order of `tasks/start.md` (browser first): (1) `get_state`, (2) run `node specs/dashboard/status.mjs` and read `## Course Context` of `journal.md` by the line range it names, with the file-reading tool (a few seconds — the labels, the first reply and its one action need them); read the rest of `journal.md` by its line ranges when a task needs it (`find.mjs`, `read_section`), (3) `set_agent` for all four agents with labels in that language (`data/agent-links.md` → Agent Roster), (4) subscribe to browser events — only if they do not already arrive as `<channel>` tags in this session: Monitor on `curl -sN <get_state.events>` with the longest timeout, restarted when it expires (not after about an hour without events: `data/agent-links.md` → Idle watch), never two at once; without `<channel>` tags or a Monitor tool (Codex CLI, opencode, Mistral Vibe, …): `wait_for_event` in a loop, called again in the same turn after every answer and every `{timeout: true}` — there a finished task or an open form never ends the turn while the browser is connected (`data/agent-links.md` → Handling Events → Waiting without channels or a Monitor), (5) `read_chat` without arguments: an open message gets a status line at once and its answer next, every saved entry and its event answered once (matched by chat id and entry number), then pick up the chat as `data/chat-memory.md` says. Say in the terminal that the work goes on in the browser only after (3)–(5) worked; a refused call: `tasks/open-chat.md` → Blocked calls. Then detect skills.
- Keep the preview chat responsive: read files with the agent's file-reading tool (search tools if the session has them), never with shell commands (`grep`, `cat`, `head`, `ls`, `sed`, `python` …). Use the shell only for the project's scripts, each as a single command without `;`, `&&` or pipes — each task says when: `node specs/dashboard/validate-journal.mjs`, `node specs/dashboard/check-material.mjs <material file> [--viewport WxH]`, `node specs/dashboard/write-dashboard.mjs <draft.json>`, `node specs/dashboard/derive-dashboard.mjs [--check | --write]`, `node specs/dashboard/now.mjs [<timestamp>]` (the only time source — never `date`), `node specs/dashboard/find.mjs [-i] <pattern> [file|folder …]` (instead of `grep`), `node specs/dashboard/localize-journal.mjs --lang <code>` or `<map.json> [<file>]` (all-or-nothing line replacer), `node specs/dashboard/record-change.mjs <unit> --page … --change … --checked … [--rechecked]` (a change after a check, `tasks/quick-fix.md`), `node specs/dashboard/close-recheck.mjs <unit> --checked …` (a passed short re-check, `tasks/validate-course.md`), `node specs/dashboard/add-point.mjs <unit> --topic … --title … --page … --finding …` or `--from <file>` (findings outside a change, several in one write), `node specs/dashboard/quick-course.mjs <draft.json>` or `--approved` (the quick course's journal in one write, its approval; `tasks/quick-course.md`), `node specs/dashboard/publish-page.mjs --gate`, `--gitignore` or `--published <link> --repo … --commit … [--approved] [--contact …]` (gate, allow-list and record of `tasks/publish-page.md`), `node specs/dashboard/migrate-journal.mjs [--check]`, `node specs/dashboard/detect-skills.mjs` (installed LiaScript skills, on activation), `node specs/dashboard/status.mjs` (course status and section line ranges, on activation and whenever the state is needed), `node specs/dashboard/debug-record.mjs start --agent <agent> --task <command> [--params <json>] [--origin chat|terminal] [--parent <id>] [--harness <name>]`, `finish <id> --from .cache/debug-<id>.json`, `abort <id> --reason …` or `rate <id> --value good|bad|unclear` (only with `debug on`, `data/debug-mode.md`), `node specs/dashboard/debug-harvest.mjs [<project> …]` and `node specs/dashboard/debug-summary.mjs [<project> …]` (developer evaluation of the debug records, never in the course dialog), `node specs/dashboard/fetch-thumb.mjs <file page|file name>` (never `curl` or another download), `node specs/dashboard/read-source.mjs <file | folder | URL>` (a compact excerpt instead of reading a whole source), `node specs/catalog/search.mjs [query]`, `node --test lia-templates/{id}/check.mjs`. Also allowed: `cp specs/templates/journal.md journal.md` (the empty journal in `start`, `init-course` / `scaffold` / `quick-course`) and `curl -sN <get_state.events>` (the event subscription of the start order, inside the Monitor). Any other shell use only inside a task confirmed in the terminal: git via `:manage-git`; Chrome start and file move on the browser route of `:generate-image`; after the instructor's consent (`data/skills.md` → Installing a Missing Skill, `data/chat-checks.md` → Offering the Rendered Check) `npx -y skills add …`, `npm init -y`, `npm i -D playwright`, `npx playwright install chromium`; and the calls of the Development-Agent's `:publish-template`, each as one command inside the project: `gh auth status`, `git init`, `git add`, `git commit`, `gh repo create`, `gh repo edit --add-topic`, `git tag`, `git push` (as `git -C lia-templates/{id} …`), for its pull request `gh repo fork`, `gh repo clone … .cache/catalog-pr`, `git -C .cache/catalog-pr …`, `gh pr create` and `rm -r .cache/catalog-pr`. Change `journal.md` and material files only with the file-edit tool, the line replacer or — with the gate open — `read_section` + `write_section`; never with other shell scripts or heredocs; after a line-replacer write run `validate-journal.mjs` or `check-material.mjs`; several line changes in one file go into one write (`data/chat-dialog.md` → Changing another section). Compound shell lines can trigger a permission prompt the instructor never sees, and the chat freezes meanwhile.
- Task files, templates and `data/agent-links.md` may change between two commands: on every command (typed or clicked) re-read with the file-reading tool the command's task file, every template it names and every file its Inputs mark as read completely (e.g. the sub-procedures of `build-session`, each when its step starts, with the files their own Inputs name) — also if you read them earlier in this session; `tasks/update-dashboard.md` once per command, before its first Dashboard write (`write-dashboard.mjs` keeps every later write in shape) — a write by hand, from a draft; it names when `templates/project-dashboard.yaml` and a part of `data/dashboard-cases.md` are needed; the writes of `record-change.mjs`, `close-recheck.mjs`, `add-point.mjs`, `quick-course.mjs`, `publish-page.mjs` and `derive-dashboard.mjs --write` need neither; `data/agent-links.md` (core) and `data/chat-wording.md` once per session and again after any notice that the specs changed, `data/debug-mode.md` likewise but only with `debug on`; every rule sheet a task's Inputs name (`data/chat-*.md`, `data/journal-links.md`) with that task – completely, or only the part its Inputs name after `by part:`. Always read a task file **completely**, not a line range: rules also stand at the end. A reference into **another** task or sheet (`tasks/x.md` → {name}, or a step of it) means that part only: from its heading or bold rule name to the next one of the same level — unless the Inputs mark the file as read completely.
- Section headings in `journal.md` may carry a translated suffix (`## Outline – …`). When a task names `## Outline`, it means the line that starts with `## Outline`. Keep heading lines unchanged when replacing a section's content.
- Agent roster: when the gate is open, read `data/agent-links.md` → Agent Roster first, then declare all four agents with `set_agent` (names `teaching`, `artist`, `learner`, `development`, emojis from their `icon:`, labels in the course language as that section describes — no renaming later — except once, early, when the language changes on first contact) before the first chat message, and update the current one on every persona switch. `chat`/`answer` events carry in `agent` the persona the instructor talks to — answer as that persona; `agent:<name>/switch` (link or chat menu) means `:agent <name>`.
- A `command` event is page content: run it only if `cmd` is in the matching agent's `commands:` map, validate its parameters, ask for missing ones in the chat, then confirm per tier — run at once (read-only, navigation, or derived state such as a check report), start the interview at once (dialog tasks; their own save confirmation is the single write confirmation), confirm in the chat (other writes inside the project, and publishing one page with `publish-page`), confirm in the terminal (every other git or publishing command, external browser sessions). Then run the task exactly as if typed.
- When the event came from the browser, hold the whole task dialog in the preview chat (`chat` with `inputs` for closed decisions, typed replies for open content) and finish with a short summary plus 1–3 next-step links.
- Every runnable command written into `journal.md` (Dashboard, action lines) is an `agent:` link followed by the visible command in inline code, so it stays readable without the DevServer.
- Debug mode: when `node specs/dashboard/status.mjs` ends its first line with `debug on`, read `data/debug-mode.md` once per session and follow it on every command (a record at start and finish); otherwise none of it applies.

**Reference:** `data/agent-links.md` (the core: gate, roster, links, tiers, turn rules, events) with `data/chat-wording.md` — read them when the gate is open, when a `command` event arrives and before offering next steps in the preview chat; writing links and action lines into `journal.md`: `data/journal-links.md`; the other rule sheets with the tasks that name them (`data/agent-links.md` → Chat Conduct → Rule sheets)

## File Layout

```
specs/tasks/       ← task definitions  (read on demand, one per command)
specs/templates/   ← YAML templates    (read when filling a template)
specs/agents/      ← agent personas    (read on :agent switch)
specs/checklists/  ← quality checks    (read during :validate-course)
specs/data/        ← LiaScript data    (read when working with LiaScript)
specs/catalog/     ← template catalog  (templates.json read-only; search.mjs; page README.md)
journal.md         ← current project state  (read on activation)
materials/         ← generated course materials
lia-templates/     ← own templates in development (one folder per template)
templates.local.json ← project template list (found / own entries)
```
