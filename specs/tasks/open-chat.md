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
- `data/agent-links.md` (core: MCP gate, Agent Roster, Chat Offers) and
  `data/chat-wording.md`, read once per session as the re-read rule says.
- Rule sheets, read completely with this task (`data/agent-links.md` → Chat Conduct → Rule sheets): `data/chat-memory.md`

## Steps

1. **MCP gate closed** (the `liascript` tools `get_state`, `goto` and `chat` are
   not available, `data/agent-links.md` → MCP Gate): say in the terminal that
   the chat needs the LiaScript DevServer with `--mcp` and how to connect it
   (`data/agent-links.md` → MCP Gate → Setup for the instructor). Do not start
   a server yourself. Stop.
2. **Browser:** call `get_state`. If no browser is connected (`connected: false`),
   open the preview in the instructor's own browser: call `goto` with
   `file: journal.md` — without a connected browser it opens the instructor's
   default browser. Do not open it in a browser-automation window instead: the
   instructor would not see it as their browser. On `no browser connected`, give
   `get_state.url` in a terminal progress message at once. If `goto` returns a
   state, use it and give the link if the chat is still unavailable.
   **Wait for the first connection** only if `connected` or `chat` is false. With active push delivery,
   use its `connection` event. Otherwise call `wait_for_event` right after the link in the same turn
   for up to two minutes, in waits of at most 25 seconds each. Call `get_state` after an event or timeout. Once both `connected`
   and `chat` are true, go straight to step 3. Use current state rather than a queued disconnect or
   timeout. User entries queued during this wait are picked up in step 3. If the time expires without a
   connection, or no event tool is available, leave the link and tell the instructor they can retry
   `:open-chat` once the preview is open.
3. **Connect this session** once the preview is ready. Read the Inputs if still pending. On `start`, apply
   its language step before the roster. Register all four roles with `set_agent` if any are missing or
   the course language was just set. Use one event subscription, then `read_chat` without arguments.
   A queued event and its saved chat entry are the same input. Track handled entries by chat session and
   entry number and use `reply_to` when answering. If a form answer came back directly from `chat`, track
   its `ask` ID too. Skip entries already handled through the other path. Handle pending input under
   `data/agent-links.md` → Handling Events. Keep a still-open form on a reload. If you handled a pending
   entry or the preview has an open form, skip step 4.
4. **Greeting:** post one `chat` message, signed by the active agent, in the
   course language: one sentence that the chat is open, plus exactly the
   Dashboard's next action as the one way to start (`data/chat-wording.md` →
   First contact, One way to start). If the saved chat has entries, the pick-up
   sentence of `data/chat-memory.md` → Picking up replaces the "chat is open"
   sentence; the one link stays the Dashboard's next. Follow the greeting timing in `data/agent-links.md`
   → On start and after a gap, also on repeat connections. A `chat` message also unfolds a collapsed
   chat; `get_state.chat` only says that a chat exists, not that it is unfolded.
5. Say in the terminal in one line that the chat is open in the browser, with `get_state.url`.
6. **Wait for the browser** — without active push delivery (e.g. Codex CLI with plain MCP): right
   after that line, in the same reply, call `wait_for_event` and
   keep calling it (`data/agent-links.md` → Handling Events → Waiting without channels or a Monitor).

## Rules

- Navigation and connection only: never writes `journal.md` or material files.
- Command of every agent, like `preview`: it runs in the active persona and
  never switches the agent (`data/agent-links.md` → URI Convention).
- Never start a second event subscription; never open a second preview tab
  when a browser is connected (`get_state.connected`).
- Use the current Codex conversation. `get_state.codex_bridge` advertises a separate preview and
  thread for persistent browser chat. Start it only when the instructor explicitly requests that setup.
