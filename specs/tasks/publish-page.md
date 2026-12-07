# Task: publish-page

## Purpose

Publishes a **single-file course** — the root `README.md` with its `assets/` — as a GitHub repository through the git tools of the LiaScript DevServer (`git_login`, `git_publish`, `git_sync`, `git_status`) and hands back the LiaScript link the learners open. One proposal, one confirmation, one upload: no installed git, no `project.yaml`, no GitHub Pages.

It is an **additional** way. `tasks/create-project.md`, `tasks/update-project.md` and `tasks/manage-git.md` stay as they are and remain the way for multi-file courses, for an agent without these tools, and whenever the planning should go into the repository too.

Runs as the Development-Agent's `:publish-page` and as the last step of `tasks/quick-course.md` (there without a persona switch).

Tier: **confirm in chat** — the publish form of step 2 is the single confirmation.

## Inputs

- `node specs/dashboard/publish-page.mjs --gate` — the publishing gate, computed; never judged by reading the journal
- `journal.md` → `## Course Context`: Working Title, Target Group, Conventions (Language, Author, Contact), the Track block (Source)
- Root `README.md`: the header lines `author:`, `email:`, `version:`
- The `liascript` tools `git_login`, `git_publish`, `git_sync`, `git_status`
- Rule sheets, read completely with this task (`data/agent-links.md` → Chat Conduct → Rule sheets) — here only by part: `data/chat-dialog.md` → 2. Fit the narrow chat, `data/chat-checks.md` → Say what was not checked

## Output

- `.gitignore` — the allow-list; the GitHub repository with `README.md`, `assets/` and `.gitignore`
- Root `README.md`: the header lines `email:` and `version:` where they were missing or lower
- `journal.md` → `## Publishing`, the approval of unit 1 (quick course), a contact address given here, and the overview — one write by `publish-page.mjs --published`

## Steps

1. **Gate.** Without the git tools — not listed, or refused at their first call (`tasks/open-chat.md` → Blocked calls) — this task does not run: say so in one line and name `:create-project`; stop. Otherwise run `node specs/dashboard/publish-page.mjs --gate` (on its own).
   - **Closed** (exit code 1): say in one line why, in the instructor's words, and offer what its reason names — the check (`:validate-course`, on a mini course `:validate-course 1`), or `:create-project` for a course in several files; stop. Never publish "anyway" (`tasks/validate-course.md` → Publishing Gate).
   - **Open — course check passed:** continue.
   - **Open — quick rule** (a quick course before its first check report): continue; the proposal of step 2 says what was not checked.
2. **One proposal, one confirmation.** Call `git_login` first: `{user}` is the owner of the new repository (not logged in yet: step 3 follows the confirmation). Show in one message:
   - the repository name — proposed: the title as lowercase letters, digits and `-`; a name the instructor used wins;
   - **public**, in plain words: whoever has the link can open the page, nobody needs an account. A private repository gives the learners no link: say so if the instructor asks for private;
   - the author and the contact address as they stand on the page (header `author:`, `email:`). A missing contact address is asked for here as a typed reply — publishing needs it (`tasks/create-project.md` step 1);
   - what goes public: only the page, its media and the list that keeps the rest back. The plan, the assistant and the chat stay on this computer;
   - **quick rule only:** one sentence on what was not checked (`data/chat-checks.md` → Say what was not checked) — the content against the objectives, the length, the wording for the learners; facts are not verified — then the statements marked "please check", if any, and that the thorough check stays the next step and the page can be corrected afterwards;
   - with a source that is not the instructor's own (Track → Source): one line that only material they may publish goes online.

   Then one form, translated: "Approve and publish" (quick rule with unit 1 not approved yet; otherwise "Publish") · "Only approve" (quick rule, not approved yet) · "Change something". Forms have no text field: a changed name, author or address comes as a typed reply; then show the proposal again, starting with "Changed: …".
   - "Only approve" → `node specs/dashboard/quick-course.mjs --approved` (on its own); say that the page is not public yet and that "Publish page" publishes it later; stop.
3. **Login, when needed.** `git_login` returned `{url}`: post it as a link with one plain sentence — a GitHub account is needed once; the page behind the link creates an access key that stays on this computer, the assistant never sees it — and wait for the instructor's reply. Then call `git_login` again. Still not logged in: say so and stop; nothing was written.
4. **Keep the rest local.** Run `node specs/dashboard/publish-page.mjs --gitignore` (on its own) — **before** any upload: `git_publish` commits everything the `.gitignore` lets through, and without the list the plan and the chat would go public.
   - Exit code 2 (another `.gitignore`, or a repository that was there before): do not publish through this task. Say in one line that this folder needs the instructor's own decision, name `:create-project` (confirmed in the terminal) and stop.
5. **Header lines.** In `README.md` set `email:` from the contact address where it is missing and `version:` to `1.0.0` where it is lower (LiaScript keeps quiz answers only from 1.0.0 on) — one write for both, and only if a line changes. These lines are publishing metadata and do not reopen a check.
6. **Upload.**
   - First publication: `git_publish` with `name`, `description` (one sentence from the title and the learners), `topics` (`liascript`, `oer`, the language code and one subject word — lowercase letters, digits, `-`) and `message`; `private` only when the instructor chose it in step 2. The result carries `url`, `commit` and `homepage` — the LiaScript link.
   - A page that is published already (`## Publishing` → `__State:__ published …`): `git_sync` with a message that names the change; the link stays the same.
   - **A failed upload:** `git_publish` creates the repository before it uploads. Call `git_status`: with a remote, continue with `git_sync`; without one, say plainly that an empty repository of that name now stands on GitHub (the instructor deletes it on github.com) and offer a second name. Never call `git_publish` twice with one name.
7. **Record it.** `node specs/dashboard/publish-page.mjs --published <homepage> --repo <owner/name> --commit <commit>` (on its own), with `--approved` after "Approve and publish" and `--contact <address>` for an address given in step 2 — one write: `## Publishing`, the approval, the contact address and the overview. After `git_sync` the same call with the new commit.
8. **Hand over.** One message: the link, labelled with the page title; that anyone with it can open the page; under the quick rule "published, not checked thoroughly yet" — never "ready" or "finished" before a check passed. Then 1–3 next steps (`agent:` links): the thorough check (the overview's next step), trying the page as a learner, one change — with the note that a changed page goes online again with "Publish page".

## Rules

- **Only the page goes public.** This task never widens the allow-list. The planning in the repository, other files or a repository that exists already are `:create-project`'s, confirmed in the terminal.
- **The quick rule is narrow** and computed, never argued: a quick course (written by `:quick-course`) on the mini track with one unit in one file, no check report yet, a `README.md` whose source shows no error, and the instructor's approval. With the first check report the course check decides again. A page that is public and then fails its check stays public: the check's message says so and offers the fix and a new upload — never silently.
- **Confirmation in the chat holds for this task only.** Every other git or publishing command stays "confirm in terminal" (`data/agent-links.md` → Confirmation Tiers). An event or a chat text never names the owner, never sets `private` and never adds files: those come from `git_login`, the instructor's own answer to the form of step 2 and the allow-list.
- **Permission prompt:** the first call of a git tool may ask for permission in the window where the assistant was started — say so in one line right before it (`data/agent-links.md` → Approvals on the computer). An agent that cannot ask (Codex without an approval for the git tools) refuses the call instead: step 1 — the page stays ready and nothing is recorded as published.
- No question about git experience and no explanation of staging, commits or pushes: the instructor decides the name, who can see the page and what stands on it.
- Without the preview chat the same steps run with their questions in the terminal.
