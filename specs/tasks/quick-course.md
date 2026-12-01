# Task: quick-course

## Purpose

From a topic — or a piece of the instructor's own material — to a working page in one pass: at most one question round, one confirmation, then the page is written, recorded, checked by script, shown, and can be published at once (`tasks/publish-page.md`).

The result is an ordinary **mini course** (track `mini`, the root `README.md` is unit 1). `quick-course.mjs` writes exactly the journal state the guided way leaves after `tasks/init-course.md` (Mini Track) and `tasks/create-mini-course.md`, so `:validate-course 1`, `:quick-fix 1 …`, `:try-as-learner 1` and the growth offer work unchanged afterwards. This is an **additional** way for an instructor who wants a page now; the guided ways stay as they are.

Tier: **start interview** — "Write it like this" (step 2) is the single write confirmation.

## Inputs

- What the instructor said in this chat (`read_chat` with the preview connected) and `{topic or file}` of the command
- `node specs/dashboard/status.mjs` — whether the journal is still empty
- A source, if the instructor names one: pasted text and text files as they are; a PDF with the file-reading tool; slides and web pages through `node specs/dashboard/read-source.mjs <file | URL> --json`
- LiaScript syntax: the skill `liascript-syntax` if it is installed (`data/skills.md` → Detection); otherwise `data/liascript-cheat-sheet.md`, only its sections 1, 2, 4, 10 and 14 (header, headings, read-aloud, quizzes, audio)
- `tasks/publish-page.md` — read when step 6 starts
- Rule sheets, read completely with this task (`data/agent-links.md` → Chat Conduct → Rule sheets) — here only by part: `data/chat-dialog.md` → 2. Fit the narrow chat, `data/chat-checks.md` → Say what was not checked, and only for a course language without a language pack `data/chat-language.md` → Language before the frame

Not read on this way: the frame, mini-course and co-authoring tasks, `tasks/update-dashboard.md`, the templates and the checklist. The script carries the journal's shape; the thorough check reads the checklist later.

## Output

- Root `README.md` — the page
- `journal.md` — the short frame (`Track: mini`, `Delivery: link`, single-file), the short outline, the sections that wait until needed, unit 1 and the overview, in one write by `quick-course.mjs`
- With step 6: what `tasks/publish-page.md` writes

## Steps

1. **Is this the right way?** Run `node specs/dashboard/status.mjs`. Without a `journal.md` create the empty one first, as `tasks/start.md` step 2 does (`cp specs/templates/journal.md journal.md`, on its own).
   - The journal already has a course frame: this task does not run. Name the overview's next step; stop.
   - A root `README.md` exists: never overwrite it. A LiaScript course in it is improved the guided way (`:init-course`, "Improve an existing LiaScript course"); anything else is the instructor's to move first. Stop.
   - More than one page is wanted (several lessons, a second topic, more than three objectives or about six slides): say that this way writes one page and offer, in one form, "One page now — the first topic" · "Plan the course step by step" (`:init-course`). Never cut silently.
2. **At most one question round, then one proposal.** Collect what is known. A round is needed only when the topic, the learners (age or level) or the name for the page is missing: ask **once**, in one message, for what is missing of these and — as optional, in the same message — for what the learners should be able to do at the end and for a contact address. Never a round for the goal or the address alone: the proposal carries objectives either way, and a page needs no address — publishing asks for it when it is missing. Whatever is still open after the answer becomes an assumption — never a second round.

   **The proposal**, in one message (longer than about 20 lines: two messages, the form last):
   - the title;
   - 1–3 learning objectives, each one observable sentence ("Learners can …", translated). Next to a goal the instructor gave in their own words stands their wording ("You said: … → …", translated). A vague goal ("understand", "get to know") becomes an observable one: no page without objectives. Without a goal from the instructor, name the objectives as your proposal from topic and learners;
   - the slide list: the title slide and about 3–5 slides, one line each, and for every objective the quiz that checks it;
   - the assumptions as a short list: the length (from topic and learners when not given), how learners are addressed and the tone (informal for school learners, formal otherwise), the language (the one the instructor writes in), no pictures (they can follow), the page opens by link, the name on the page; with a source, the part of it the page covers;
   - one line on what this way leaves out: you write from what you know and from the source, look nothing up, and mark what should be checked; the thorough check follows, publishing is possible before it.

   One form, translated: "Write it like this" · "Change something" · "Plan step by step instead". A change comes as a typed reply; show the proposal again, starting with "Changed: …". "Plan step by step instead" → `:init-course` with everything known so far; stop.
3. **Write the page.** The status before it names the total: writing, recording, checking and showing take about 2 minutes (measured, E29) — not the reference values of `data/agent-links.md` → Durations, which count a fact check this way does not have. Then `README.md`, the whole file in one write:
   - the header: `author:`, `email:` (when given), `version: 1.0.0`, `language:`, `narrator:` (a voice for the language, e.g. `Deutsch Female`, `UK English Female`) — no `import:`, no script;
   - the title as the only `#` heading, below it 2–3 sentences for the learners: what it is about, what they will be able to do, how to start. Every slide of the list is a `##` heading; no other headings;
   - every objective has at least one quiz that can be solved from what the slides show; the options can be told apart, and the right one is neither always first nor always the longest;
   - words the learners use; a needed technical term stays and gets one short explanation; the address of the proposal throughout; read-aloud markers as the syntax reference says for the learners' age;
   - **from a source:** stay with its facts; note for the message of step 5 what you added;
   - **facts:** write only what you are sure of — no numbers, dates, quotes or study results from memory unless the source gives them. Collect up to three statements you are less sure of.
4. **Record it.** Write the draft `.cache/quick-course.json` with the file-write tool:

   ```json
   {
     "language": "en", "title": "…", "learners": "…", "minutes": 20,
     "objectives": ["Learners can …"], "slides": ["Title – one line", "…"],
     "person": "you", "tone": "informal", "author": "…", "contact": "…",
     "summary": "what the learners can do at the end, one or two sentences",
     "source": "file or URL"
   }
   ```

   `contact`, `tone`, `summary` and `source` may be left out. The word for the page comes from the script — `unit` only when the instructor used a word of their own for the page (`"unit": {"one": "…", "many": "…"}`). Then run `node specs/dashboard/quick-course.mjs .cache/quick-course.json` (on its own): one write. Exit code 2 means nothing was written and says why; fix the draft, or stop and say so. The statements to check go in as open points with `node specs/dashboard/add-point.mjs 1 --from <file>` (a JSON list of `{"topic", "title", "page", "finding"}` — `page` is the slide's title) — one write for all, each titled as a check for the instructor.
5. **Check and show.** Run `node specs/dashboard/check-material.mjs README.md` (on its own, a status line before it).
   - Exit code 1: fix the named errors in one write and run it again, at most twice. Errors that stay are named in the message, and step 6 does not run.
   - Exit code 2 (no rendered check): the page was checked in its source only — say so in the message; the install offer of `data/chat-checks.md` → Offering the Rendered Check waits for the thorough check.

   Then `goto` the page and send **one message**: "✅" and what is written; that the page is open and can be tried; how it was checked and, in one sentence, what was not (the content against the objectives, the length, the facts); the statements to check, each with its slide title. In the preview chat its last line is `<!--- saved: README.md, Course Context, Outline, Sessions --->`.
6. **Publish, or stop here.** With the git tools of the preview server, run `tasks/publish-page.md` from its step 1 in the same turn — its proposal and form come as their own message. Without them, offer the overview's next step instead.
   - "Change something" there: the instructor types what. Change the page in one write; if the title, an objective or the slide list changes, the same lines of the frame and the outline go into one line-replacer map. Then repeat step 5. Many changes or a new structure are `:coauthor-materials 1`.
7. **Next steps** (1–3 `agent:` links): the thorough check (the overview's next step), trying the page as a learner, one change.

## Rules

- **The exceptions of this way** hold only inside this task:
  - The plan is confirmed, the page is shown after it is written. `data/chat-dialog.md` → Nothing unseen gets saved and → Preview before writing do not apply to `README.md` here; everything else that is written stands in the proposal.
  - Objectives, slide list and "Write it like this" go out together.
  - No fact check in the web before showing (`tasks/coauthor-materials.md` step 4). In its place: the statements to check, and the sentence that facts are not verified — said before the approval.
  - This task offers publishing although the overview's next step is the check (`data/agent-links.md` → Chat Offers), and runs `tasks/publish-page.md` without a persona switch.
- **Say what it is.** Never "ready", "finished" or "checked" before `:validate-course 1` passed: "written", "published, not checked thoroughly yet".
- **One page, nothing extra:** no pictures, no building blocks, no second unit. They are offered afterwards — pictures with the design assistant, more than one page as the growth offer of `tasks/activate-section.md`.
- Later changes run through the unit commands with number 1 (`:quick-fix 1 …`, `:coauthor-materials 1`), never through this task again.
- The when-needed markers of the mini track are set by `quick-course.mjs`; the note it leaves in unit 1 marks the page as a quick course for the publishing gate.
- **A course language without a language pack:** the page is in that language, the journal's own headings and notes stay English. Say so in one line after step 5 and offer the language switch (`data/chat-language.md` → Language before the frame).
- Without the preview chat the same steps run in the terminal, and the page is named by its file instead of shown.
