# Task: start

## Purpose

The first command in a fresh project folder. After `liamcp init` (which puts LiaAgent, the
LiaScript skills, `.mcp.json` and the agent settings into the folder) the instructor starts an AI agent in
that folder and types `start`. This task creates the empty journal if there is none, opens the preview in
the instructor's own browser and greets them in its chat — from then on the instructor works in the browser.

## Command

`:start` — also the bare word `start` (any case, also a translation such as „Start“ or „starten“) when it is
the instructor's first message in the session.

## Inputs

**Browser first:** steps 1 and 2 and the opening of the browser in step 3 (`get_state`, then `goto`) need
none of these files — run them before any of these files is read, so the instructor sees the browser after
seconds, not after all the reading. Read the files below while the page loads.

- `journal.md`, if it exists: `node specs/dashboard/status.mjs` (language, next action, units, line ranges), then
  `## Course Context` by its line range with the file-reading tool.
- `tasks/open-chat.md` — shared browser connection and chat setup.
- `data/agent-links.md` (core: MCP Gate, Agent Roster) and `data/chat-wording.md`, read once per session.
- Rule sheets, read completely with this task (`data/agent-links.md` → Chat Conduct → Rule sheets): `data/chat-language.md`, `data/chat-memory.md`

## Steps

1. **MCP gate closed** (one of the `liascript` tools `get_state`, `goto`, `set_agent`, `read_chat` and
   `chat` is not listed): say in the terminal, in the language of the instructor's message (English for a
   bare `start`), in three short lines:
   - the browser chat needs the LiaScript DevServer as a tool of this agent, and which tool is missing;
   - if `.mcp.json` is missing: run `liamcp init` in this folder first;
   - otherwise start the agent again in this folder and let it use the server `liascript` — allow it
     when asked (Claude Code: at start or with `/mcp`), trust the folder (Codex, Mistral Vibe); other
     agents register `liamcp --mcp --live --proxy full --pdf -i journal.md` as MCP server in their own configuration, as
     `.mcp.json` shows.
   Do not start a server yourself. Stop.
2. **Journal:** if `journal.md` does not exist, create it as the byte-for-byte copy of the empty journal:
   `cp specs/templates/journal.md journal.md` (on its own). This is the only write before the instructor's
   first answer. An existing journal stays as it is.
3. **Open the chat:** run `tasks/open-chat.md` steps 2–4. Call `get_state` and, without a connected
   browser, write its `url` as the preview link in your reply, then `goto` with `file: journal.md`;
   only now read the Inputs. If the preview is still loading or
   `goto` reports no browser, follow the shared first-connection wait before continuing. Connect this
   session (roster, event delivery, `read_chat` without arguments). A call that is refused:
   `tasks/open-chat.md` → Blocked calls — also `read_section`, when the course context is read through
   the DevServer. When greeting is due and the chat has saved entries the pick-up sentence of its step 4
   replaces the greeting.

   **Language first:** in the shared step 3, on the empty journal, apply `data/chat-language.md` →
   Language before the frame with `get_state.browser_lang` (language pack first, one write). The roster
   labels follow the course language. The first greeting (`data/chat-wording.md` → First contact)
   gives exactly one link — the Dashboard's `next`, on the empty journal "start the course" (`init-course`).
4. **Terminal:** once connected, use `tasks/open-chat.md` step 5 to say that work goes on in the browser.
5. **Wait for the browser** — follow `tasks/open-chat.md` step 6. Without push delivery, right after the
   terminal line, in the same reply, call `wait_for_event` and keep calling it
   (`data/agent-links.md` → Handling Events → Waiting without channels or a Monitor). The task is done here,
   the turn is not: the instructor's clicks and chat messages reach this session only while that call runs.

## Rules

- Setup only: writes nothing but the copy of the empty journal and the language switch (Language first).
- Never opens a browser-automation window instead of the instructor's browser; never a second preview tab
  when a browser is connected.
- A second `start` in the same session behaves like `:open-chat`.
