# Task: open-chat

## Purpose

Opens the chat of the LiaScript DevServer preview so the instructor can talk to
the agent in the browser: opens the preview if no browser is connected, connects
this session to the browser (roster, events, saved chat) and posts one short
greeting with the next step. Used when the instructor asks for the chat or
works in the terminal and wants to move to the browser.

## Command

`:open-chat`

## Inputs

- `journal.md`: `node specs/dashboard/status.mjs` (language, next action, units, line ranges), then
  `## Course Context` by its line range with the file-reading tool.
- `data/agent-links.md` (core: MCP Gate, Agent Roster, Handling Events, Chat Offers) and
  `data/chat-wording.md`, read once per session as the re-read rule says.
- Rule sheets, read completely with this task (`data/agent-links.md` → Chat Conduct → Rule sheets): `data/chat-memory.md`

## Steps

Keep terminal output to the preview link, the result of the handoff, and any blocking error.

1. **MCP gate closed** (`data/agent-links.md` → MCP Gate: one of the `liascript` tools `get_state`,
   `goto`, `set_agent`, `read_chat` and `chat` is not listed): name the missing tool in the terminal and
   say how to get it — the first that applies:
   - no `.mcp.json` in this folder: run `liamcp init` in this folder first;
   - otherwise start the agent again in this folder and let it use the server `liascript` — allow it
     when asked (Claude Code: at start or with `/mcp`), trust the folder (Codex, Mistral Vibe); an agent
     without settings from `liamcp init` registers `liamcp --mcp --live --proxy full --pdf -i journal.md` as MCP server in
     its own configuration, as `.mcp.json` shows (`data/agent-links.md` → MCP Gate → Setup for the
     instructor).
   Do not start a server yourself. Stop.
2. **Browser:** call `get_state`. If no browser is connected (`connected: false`), give
   `get_state.url` in the terminal as the preview link, then call `goto` with `file: journal.md`.
   The link stands in your own reply text, on its own line, before that call: the instructor does not
   see tool results (in an editor chat panel such as Cline that panel is the terminal).
   `goto` opens the instructor's default browser. Do not open it in a browser-automation window instead:
   the instructor would not see it as their browser. If `goto` reports `no browser connected` (an agent
   that hands the server no display), the link is the way in: use the connection wait below. If a
   browser is already connected, use that tab.
   **Wait for the first connection** only if `connected` or `chat` is false. With active push delivery,
   use its `connection` event. Otherwise call `wait_for_event` right after the link in the same turn
   for up to two minutes, in waits of at most 25 seconds each. Call `get_state` after an event or timeout. Once both `connected`
   and `chat` are true, go straight to step 3. Use current state rather than a queued disconnect or
   timeout. User entries queued during this wait are picked up in step 3. If the time expires without a
   connection, or no event tool is available, leave the link and tell the instructor they can retry
   `:open-chat` once the preview is open.
3. **Connect this session** once the preview is ready. Read the Inputs if still pending. On `start`, apply
   its language step before the roster. Register all four roles with `set_agent` if any are missing or
   the course language was just set. Set up the one way events reach this session
   (`data/agent-links.md` → Handling Events → Receiving events): nothing where they already arrive on
   their own (an event that a `wait_for_event` call returned, also in step 2, does not count); one
   Monitor where the agent has that tool; otherwise poll once now — `wait_for_event` with
   `timeout_s: 0`, where `{timeout: true}` is a successful empty poll — and keep an event it returns.
   Read the current chat with `read_chat` without arguments and handle pending input together with that
   event, each input once (Handling Events → One input, one answer). Keep a still-open form on a
   reload. If you handled a pending entry or the preview has an open form, skip step 4.
4. **Greeting:** post one `chat` message, signed by the active agent, in the
   course language: one sentence that the chat is open, plus exactly the
   Dashboard's next action as the one way to start (`data/chat-wording.md` →
   First contact, One way to start). If the saved chat has entries, the pick-up
   sentence of `data/chat-memory.md` → Picking up replaces the "chat is open"
   sentence; the one link stays the Dashboard's next. Follow the greeting timing in `data/agent-links.md`
   → On start and after a gap, also on repeat connections. A `chat` message also unfolds a collapsed
   chat; `get_state.chat` only says that a chat exists, not that it is unfolded.
5. **Handoff:** say in the terminal in one line that the conversation continues in the browser, with
   `get_state.url` — only after the roster and history calls, the event setup and any required chat
   message worked. From then on, greet, ask and answer with `chat`.
6. **Wait for the browser** — only when events arrive neither as `<channel>` tags nor through a Monitor,
   bridge or plugin (Codex CLI, opencode, Mistral Vibe, Copilot CLI, Cline, …), also when step 2 or 3
   got its events from `wait_for_event`: right after that line, in the same reply, call `wait_for_event`
   and keep calling it in this turn (`data/agent-links.md` → Handling Events → Waiting without channels
   or a Monitor). Never leave the wait for a later turn: a reply without a tool call ends the turn, and
   the browser stays cut off until the instructor writes in the terminal.

## Blocked calls

A listed `liascript` tool can still be refused: an approval the agent's settings do not grant (Codex:
`MCP tool call requires approval, but approval policy is never`), a prompt in the terminal that nobody
answers, a sandbox. This holds in every task and while waiting for events. Never repeat a refused call
in this session, and never reach the server another way (a server, a script or a request of your own).

- **A call with another way** takes that way without a word: `write_section` → the line replacer or the
  file-edit tool; `read_section` and `outline` → the file-reading tool by line range (`status.mjs`,
  `find.mjs`); `find_teacher` → the fallback of `tasks/try-as-learner.md`; `run_in_page` → the task's
  other checks, and its result says that the page was not looked at in the browser.
- **A call the chat needs** (`get_state`, `goto`, `set_agent`, `read_chat`, `chat`, `wait_for_event`):
  stop the handoff or the wait. Say in the terminal which tool was refused, with its error, and how to
  allow it; give the preview link if the browser is not open yet. Never announce the handoff.
- **A call one step needs** (`git_login`, `git_publish`, `git_sync`, `git_status`, `git_clone`): the
  chat stays. One lasting chat message says that this step cannot run from the chat in this session
  and what stays ready; the terminal names the tool and how to allow it.

How to allow a tool — a new session follows, the agent reads its settings only at start:

- Codex: `.codex/config.toml` → `[mcp_servers.liascript.tools.<tool>]` with `approval_mode = "approve"`.
  `liamcp update` adds the entries for the preview and the chat and keeps what is there. The git tools
  are left out on purpose: the instructor adds an entry only where the assistant may act without a
  question in the terminal.
- Mistral Vibe: `.vibe/config.toml` → `[tools.liascript_<tool>]` with `permission = "always"`.
- Other agents: their own tool permissions; Claude Code asks once in the terminal.

## Rules

- Navigation and connection only: never writes `journal.md` or material files.
- Command of every agent, like `preview`: it runs in the active persona and
  never switches the agent (`data/agent-links.md` → URI Convention).
- Never start a second event subscription; never open a second preview tab
  when a browser is connected (`get_state.connected`).
- Use the current Codex conversation. `get_state.codex_bridge` advertises a separate preview and
  thread for persistent browser chat. Start it only when the instructor explicitly requests that setup.
