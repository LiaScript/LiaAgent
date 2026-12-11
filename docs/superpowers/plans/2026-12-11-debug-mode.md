# Debug-Modus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mit `debug: true` im Journal-Kopf schreibt jeder Agent nach jedem Befehl einen validierten JSON-Selbstbericht nach `debug/`; zwei Skripte tragen Tokens/Kosten nach und verdichten Berichte vieler Projekte.

**Architecture:** Drei neue CLI-Skripte in `specs/dashboard/` nach dem Muster von `record-change.mjs` (Argumente, Exit-Codes, `now.mjs` als Zeitquelle): `debug-record.mjs` (start/finish/abort/rate, Stub beim Start, Abschluss aus einem Entwurf in `.cache/`), `debug-harvest.mjs` (Adapter je Harness lesen lokale Transkripte im Zeitfenster Projektpfad × [started, finished]), `debug-summary.mjs` (nur lesend, Markdown + JSON). Die Agentenregel ist eine Zeile in den immer gelesenen Dateien und ein Regelblatt `data/debug-mode.md`, das nur bei `debug on` gelesen wird.

**Tech Stack:** Node ≥ 20 (ESM, `node:test`, `node:fs` `readdirSync({recursive:true})`), kein npm-Paket. Tests laufen in `specs/dashboard/check.mjs` und `specs/check-specs.mjs` (CI: `.github/workflows/checks.yml`). Generierte Agentendateien über `python specs/build.py`.

**Spec:** `docs/superpowers/specs/2026-12-11-debug-mode-design.md`

## Global Constraints

- Schema-Kennung `liaagent-debug/1`; Dateiname `debug/<YYYY-MM-DDTHH-MM-SSZ>_<agent>_<task>_<id>.json`, `id` = 4 Zeichen `[a-z0-9]`.
- Tags für `struggles[].tag` genau: `spec-unclear`, `spec-missing`, `spec-overread`, `tool-error`, `tool-refused`, `mcp-gate`, `script-error`, `validation-fail`, `rework`, `instructor-info-missing`, `context-loss`, `loop-cap`, `wrong-section`, `slow-model`, `other`.
- `outcome` genau: `done`, `partial`, `aborted`, `blocked`, `needs-instructor`. `rating.value`: `good`, `bad`, `unclear`, `none`. `reads[].needed`: `yes`, `partly`, `no`. `struggles[].cost`: `low`, `medium`, `high`. `agent`: `teaching`, `artist`, `learner`, `development`. `origin`: `chat`, `terminal`. `harness`: `claude-code`, `codex`, `opencode`, `vibe`, `cline`, `other`.
- Freitexte ≤ 300 Zeichen (`outcome_note`, `struggles[].note`, `quality.reason`, `lesson`, `spec_suggestion.change`). Keine Kursinhalte, keine Worte der Lehrkraft, keine Produktnamen in Records.
- Zeitstempel UTC ISO ohne Millisekunden (`2026-12-11T09:40:12Z`); Zeitquelle immer `currentDate()` aus `now.mjs` (`LIAAGENT_NOW`, `.cache/now.txt`).
- Skripte: `usage:` auf stderr + Exit 2 bei Bedienfehler; Exit 2 und nichts geschrieben bei ungültigem Entwurf; Lauf nur im Projektstamm (`journal.md` vorhanden); Shell-Whitelist in `specs/agents/teaching-agent.nav.yaml` Zeile 125 muss jedes Skript nennen (Test `check-specs.mjs:872`).
- Bei `debug` aus: kein Ordner, keine Datei, `debug-record.mjs start` druckt `Debug: off` und endet mit 0.
- Wortbudgets: `data/debug-mode.md` ≤ 420 Wörter; `data/agent-links.md` 4640 → 4665 (Kommentar im Budget nennt diesen Plan). Startlesung je Agent ≤ 64 000 Bytes (`check-specs.mjs:974`).
- Englische Spec-Sprache in `specs/`; deutsche Dokumentation in README/docs wie bisher (README ist englisch → Abschnitt englisch).

## Review Focus

1. Zwei Records im selben Sekundenstempel (Unterschritt direkt nach dem Elternstart): der Dateiname muss durch `id` eindeutig bleiben → Test in Task 2 (zwei `startRecord` mit gleicher `now` ergeben zwei Dateien).
2. `finish` für eine `id`, die es nicht gibt oder die schon abgeschlossen ist: klare Meldung, Exit 2, nichts überschrieben → Test in Task 2.
3. Transkripte mit Nachrichten genau an der Fenstergrenze oder ohne `timestamp`: Grenze inklusiv, Zeilen ohne Zeit werden übersprungen, kein Absturz bei kaputten JSON-Zeilen → Test in Task 3.
4. Mehrere Harness-Protokolle für denselben Projektpfad (Haupt- und Subagenten-Transkripte, zwei Sitzungen im Fenster): Dedup über `message.id`, Summe über alle Dateien → Test in Task 3 (zwei Fixture-Dateien).
5. `debug-summary.mjs` über einen Ordner mit einem kaputten Record (kein JSON) oder fremder Schema-Version: Record wird gemeldet und übersprungen, Rest wird ausgewertet → Test in Task 4.

---

### Task 0: Branch

- [ ] **Step 1:** `git checkout -b feature/debug-mode develop` (develop = main = 283f0bc). Design-Doc committen:

```bash
git add docs/superpowers/specs/2026-12-11-debug-mode-design.md docs/superpowers/plans/2026-12-11-debug-mode.md
git commit -m "debug mode: design and implementation plan"
```

### Task 1: Schalter `debug` im Journal-Kopf

**Files:**
- Modify: `specs/dashboard/journal-model.mjs:104-176` (`readJournal`)
- Modify: `specs/dashboard/status.mjs:47`
- Test: `specs/dashboard/check.mjs` (neuer Block nach dem Test „now.mjs prints UTC …“, ~Zeile 1380)

**Interfaces:**
- Produces: `export function debugFlag(source: string): boolean` in `journal-model.mjs` – `true` nur bei einer Zeile `debug: true` (Kleinschreibung, Leerraum erlaubt) innerhalb `headerOf(source)`; `readJournal(...).debug: boolean` nutzt sie. `status.mjs` hängt bei `true` ` · debug on` an die erste Zeile.

- [ ] **Step 1: Failing test**

```js
test("debug flag: only `debug: true` in the header turns it on; status.mjs shows it", async () => {
  const { debugFlag, readJournal, loadPacks } = await import("./journal-model.mjs");
  const empty = readFileSync(new URL("../templates/journal.md", import.meta.url), "utf8");
  assert.equal(debugFlag(empty), false);
  const on = empty.replace("language: en", "language: en\ndebug: true");
  assert.equal(debugFlag(on), true);
  assert.equal(debugFlag(empty.replace("language: en", "language: en\ndebug: false")), false);
  assert.equal(debugFlag(empty.replace("language: en", "language: en\nDebug: TRUE")), false);
  assert.equal(debugFlag(empty.replace("# New course", "debug: true\n\n# New course")), false, "outside the header it does not count");
  assert.equal(readJournal(on, { packs: loadPacks() }).debug, true);
  const dir = mkdtempSync(join(tmpdir(), "debug-flag-"));
  writeFileSync(join(dir, "journal.md"), on);
  const { status } = await import("./status.mjs");
  assert.match(status(join(dir, "journal.md")).split("\n")[0], / · debug on$/);
  writeFileSync(join(dir, "journal.md"), empty);
  assert.doesNotMatch(status(join(dir, "journal.md")).split("\n")[0], /debug/);
  rmSync(dir, { recursive: true, force: true });
});
```

- [ ] **Step 2:** `node --test specs/dashboard/check.mjs --test-name-pattern "debug flag"` → FAIL (`debugFlag is not a function`).
- [ ] **Step 3:** Implementieren: `debugFlag` mit `/^\s*debug:\s*true\s*$/m` auf `headerOf(source)`; in `readJournal` `debug: debugFlag(source)` ins Rückgabeobjekt; `status.mjs:47` Zeile um `${journal.debug ? " · debug on" : ""}` ergänzen.
- [ ] **Step 4:** Test grün; `node specs/dashboard/check.mjs` komplett grün.
- [ ] **Step 5:** Commit `debug mode: header flag in journal-model and status.mjs`.

### Task 2: `debug-record.mjs` mit Schema und Preisen

**Files:**
- Create: `specs/dashboard/debug-schema.json`, `specs/dashboard/prices.json`, `specs/dashboard/debug-record.mjs`
- Test: `specs/dashboard/check.mjs` (Block „debug-record“)

**Interfaces:**
- Consumes: `debugFlag`, `readJournal`, `loadPacks` (Task 1), `currentDate`, `formatDuration` (`now.mjs`), `.cache/writes.json`-Format `[{at, script, file}]` (`write-count.mjs`).
- Produces (Exports):
  - `export const STRUGGLE_TAGS: string[]`, `OUTCOMES`, `RATINGS`, `NEEDED`, `COSTS` (Werte aus Global Constraints).
  - `export function recordFileName(started: Date, agent, task, id): string`.
  - `export function startRecord(projectDir, { agent, task, params = {}, origin = "terminal", parent = null, harness }, now = currentDate(projectDir)): { id, file, record } | null` – `null` wenn `debug` aus; `harness` default aus `process.env.CLAUDECODE ? "claude-code" : /^CODEX_/.test(Object.keys(process.env).join(" ")) ? "codex" : "other"`; `project.path` = `resolve(projectDir)`, `project.name` = erste `# `-Zeile des Journals, `language`/`track` aus `readJournal`; `started` = `now`, `finished: null`, `outcome: null`, `rating: {value: "none", at: null}`, `usage: null`, `abandoned: false`.
  - `export function findRecord(projectDir, id): { file, record }` – wirft `no debug record <id>` wenn keine Datei `debug/*_<id>.json`.
  - `export function validateDraft(draft: object): string[]` – Fehlermeldungen `"<feld>: <problem>"`; leer = gültig. Erlaubte Top-Level-Keys des Entwurfs: `outcome`, `outcome_note`, `steps`, `writes` (nur `by_hand`), `reads` (`file`, `needed`), `instructor` (`questions`, `info_missing`, `forms`), `struggles`, `quality` (`self`, `reason`, `checks.validate_journal`, `checks.check_material`), `lesson`, `spec_suggestion`, `model`; alles andere ist ein Fehler.
  - `export function finishRecord(projectDir, id, draft, now = currentDate(projectDir)): { file, record, warnings: string[] }` – wirft bei Validierungsfehlern (Nachricht = Fehler mit `\n` verbunden) und bei `record.finished !== null` (`already finished`); setzt `finished`, `duration_s = round((now - started)/1000)`, `writes.scripts` = Einträge aus `.cache/writes.json` mit `started ≤ at ≤ now`, `reads[].bytes` aus `statSync` (fehlende Datei → `null`), `read_bytes_total`; Warnungen: `needed: no` bei ≥ 3 Dateien → `"3 files read but not needed – candidate for spec-overread"`, `quality.self ≥ 4` bei `outcome !== "done"` → `"self 4 with outcome partial – check the grade"`.
  - `export function abortRecord(projectDir, id, reason, now)` – `outcome: "aborted"`, `outcome_note: reason`, `finished`, `duration_s`.
  - `export function rateRecord(projectDir, id, value, now)` – `rating: {value, at: now}`; wirft bei Wert außerhalb `RATINGS` ohne `none`.
  - `export function summaryLine(record): string` – `"done · 4 min · 2 struggles (spec-unclear, rework) · self 4/5"` (Dauer mit `formatDuration`).
  - CLI: `start --agent --task [--params <json>] [--origin] [--parent] [--harness]` druckt `Debug record <id> started (debug/<file>)` oder `Debug: off`; `finish <id> --from <draft.json>` druckt `summaryLine` + je Warnung eine Zeile `Warning: …`; `abort <id> --reason <text>`; `rate <id> --value <v>`.
- `debug-schema.json`: `{ "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "liaagent-debug/1", … }` mit allen Feldern, Enums, `maxLength: 300`; wird von `validateDraft` nur für Enums/Längen/Keys gelesen (eigener kleiner Prüfer, keine Bibliothek).
- `prices.json`: `{ "_about": "USD per million tokens: input, cache_write_1h, cache_write_5m, cache_read, output (list prices, from test11/harness/cost.py)", "claude-opus-5-5": {"input":4,"cache_write_1h":8,"cache_write_5m":5,"cache_read":0.2,"output":20}, "claude-sonnet-5-5": {"input":2,"cache_write_1h":4,"cache_write_5m":2.5,"cache_read":0.1,"output":10}, "claude-haiku-5-5": {"input":0.1,"cache_write_1h":0.2,"cache_write_5m":0.125,"cache_read":0.01,"output":0.5}, "_default": "claude-opus-5-5" }`.

- [ ] **Step 1: Failing tests** (ein `inDebugProject(headerOn, fn)`-Helfer legt ein Temp-Projekt mit der leeren Vorlage an, `LIAAGENT_NOW` über `.cache/now.txt`):

```js
test("debug-record: off → nothing; on → stub, finish from a draft, abort, rate", async () => {
  const dr = await import("./debug-record.mjs");
  inDebugProject(false, dir => assert.equal(dr.startRecord(dir, { agent: "teaching", task: "quick-fix" }, new Date("2026-12-11T09:40:12Z")), null) && assert.ok(!existsSync(join(dir, "debug"))));
  inDebugProject(true, dir => {
    const t0 = new Date("2026-12-11T09:40:12Z");
    const a = dr.startRecord(dir, { agent: "teaching", task: "quick-fix", params: { number: 1 }, origin: "chat", harness: "claude-code" }, t0);
    const b = dr.startRecord(dir, { agent: "learner", task: "review-as-persona", parent: a.id }, t0);
    assert.notEqual(a.file, b.file);
    assert.match(a.file, /^debug\/2026-12-11T09-40-12Z_teaching_quick-fix_[a-z0-9]{4}\.json$/);
    assert.equal(JSON.parse(readFileSync(join(dir, a.file), "utf8")).finished, null);
    assert.equal(b.record.parent, a.id);
    writeFileSync(join(dir, ".cache", "writes.json"), JSON.stringify([{ at: "2026-12-11T09:41:00Z", script: "record-change.mjs", file: "journal.md" }, { at: "2026-12-11T09:00:00Z", script: "x", file: "journal.md" }]));
    const draft = { outcome: "done", steps: { planned: 4, done: 4, loops: 0, cap_hit: false }, writes: { by_hand: 1 }, reads: [{ file: "specs/templates/journal.md", needed: "yes" }, { file: "missing.md", needed: "no" }], instructor: { questions: 1, info_missing: 0, forms: 1 }, struggles: [{ tag: "spec-unclear", where: "tasks/quick-fix.md step 3", note: "two rules on the approval form", cost: "low" }], quality: { self: 4, reason: "check passed", checks: { validate_journal: "pass", check_material: "not-run" } }, lesson: "name the approval form once" };
    const done = dr.finishRecord(dir, a.id, draft, new Date("2026-12-11T09:44:12Z"));
    assert.equal(done.record.duration_s, 240);
    assert.equal(done.record.writes.scripts, 1);
    assert.equal(done.record.reads[1].bytes, null);
    assert.ok(done.record.read_bytes_total > 1000);
    assert.equal(dr.summaryLine(done.record), "done · 4 min · 1 struggle (spec-unclear) · self 4/5");
    assert.throws(() => dr.finishRecord(dir, a.id, draft), /already finished/);
    assert.throws(() => dr.finishRecord(dir, "zzzz", draft), /no debug record zzzz/);
    assert.deepEqual(dr.validateDraft({ ...draft, struggles: [{ tag: "lazy", where: "x", note: "y", cost: "low" }] }), ["struggles[0].tag: unknown tag \"lazy\""]);
    assert.ok(dr.validateDraft({ ...draft, outcome: undefined }).some(e => e.startsWith("outcome:")));
    assert.ok(dr.validateDraft({ ...draft, lesson: "x".repeat(301) }).some(e => e.startsWith("lesson:")));
    assert.ok(dr.validateDraft({ ...draft, rating: { value: "good" } }).some(e => e.startsWith("rating:")), "rating is not part of the draft");
    const warned = dr.finishRecord(dir, b.id, { ...draft, outcome: "partial", quality: { ...draft.quality, self: 5 }, reads: [1, 2, 3].map(n => ({ file: `specs/tasks/x${n}.md`, needed: "no" })) }, new Date("2026-12-11T09:45:00Z"));
    assert.equal(warned.warnings.length, 2);
    const c = dr.startRecord(dir, { agent: "artist", task: "create-image" }, t0);
    assert.equal(dr.abortRecord(dir, c.id, "cancelled in the chat", new Date("2026-12-11T09:46:00Z")).record.outcome, "aborted");
    assert.equal(dr.rateRecord(dir, a.id, "good", new Date("2026-12-11T09:47:00Z")).record.rating.value, "good");
    assert.throws(() => dr.rateRecord(dir, a.id, "great"), /rating/);
  });
});
test("debug-record CLI: start prints the id, finish refuses a bad draft with exit 2 and writes nothing", …);  // spawnSync wie beim record-change-Test, Entwurf in .cache/debug-<id>.json
```

- [ ] **Step 2:** Tests laufen → FAIL (Modul fehlt).
- [ ] **Step 3:** `debug-schema.json`, `prices.json`, `debug-record.mjs` implementieren (Kopfkommentar wie `record-change.mjs`: Zweck, Usage, „Run from the course project root“). `id` aus `crypto.randomBytes`, bei Dateikollision neu ziehen.
- [ ] **Step 4:** `node specs/dashboard/check.mjs` grün.
- [ ] **Step 5:** Commit `debug mode: debug-record.mjs with schema and prices`.

### Task 3: `debug-harvest.mjs` mit Adaptern

**Files:**
- Create: `specs/dashboard/debug-harvest.mjs`, `specs/dashboard/debug-adapters/claude-code.mjs`, `…/codex.mjs`, `…/opencode.mjs`, `…/cline.mjs`
- Create fixtures: `specs/dashboard/fixtures/debug/claude/<mangled>/main.jsonl`, `…/sub/agent.jsonl`, `specs/dashboard/fixtures/debug/codex/sessions/2026/12/11/rollout-a.jsonl`
- Test: `specs/dashboard/check.mjs` (Block „debug-harvest“)

**Interfaces:**
- Consumes: `findRecord` nicht nötig – Harvest liest `debug/*.json` direkt; `prices.json`; `parseTimestamp`, `currentDate`.
- Produces:
  - Adapter-Vertrag: `export async function collect({ projectPath, from: Date, to: Date, home: string }): Promise<Usage | { unsupported: string } | null>`; `Usage = { source, messages, input, cache_read, cache_write, output, cost_usd, tool_calls, tool_errors, compactions, models: string[] }`; `null` = keine Protokolle gefunden.
  - `claude-code.mjs`: Verzeichnis `join(home, ".claude", "projects", projectPath.replace(/[^a-zA-Z0-9]/g, "-"))`, rekursiv alle `*.jsonl`; je Zeile JSON (kaputte Zeilen überspringen); `type === "assistant"` mit `message.usage`, `message.model !== "<synthetic>"`, `timestamp` in `[from, to]` inklusiv (Zeilen ohne `timestamp` überspringen) → Dedup über `message.id`; `tool_calls` = Zahl der `content[].type === "tool_use"` dieser Nachrichten; `tool_errors` = `type === "user"`-Zeilen im Fenster mit `content[].type === "tool_result" && is_error === true`; `compactions` = Zeilen mit `isCompactSummary === true` im Fenster; `cache_write` = `cache_creation_input_tokens`, Kosten: `cache_creation.ephemeral_5m_input_tokens` zum 5-min-Preis, Rest 1-h-Preis (Formel aus `cost.py`); `source: "claude-code-transcript"`.
  - `codex.mjs`: `join(home, ".codex", "sessions")` rekursiv `*.jsonl`; Datei zählt, wenn ihre `session_meta`-Zeile `payload.cwd === projectPath`; Zeilen `payload.type === "token_count"` mit `timestamp` im Fenster: Summe über `payload.info.last_token_usage` (`input_tokens` → `input`, `cached_input_tokens` → `cache_read`, `cache_write_input_tokens` → `cache_write`, `output_tokens` → `output`); `cost_usd: null`, `tool_calls`/`tool_errors`/`compactions`: 0 (nicht gelesen), `models` aus `turn_context.payload.model` wenn vorhanden; `source: "codex-session"`.
  - `opencode.mjs`, `cline.mjs`: `return { unsupported: "<harness>: not supported yet (opencode.db / ui_messages.json)" }`.
  - `export function priceOf(usage, model, prices): number | null` in `debug-harvest.mjs` (USD, 4 Nachkommastellen; unbekanntes Modell → `_default`).
  - `export async function harvest(projectDirs: string[], { home = homedir(), now = currentDate(), since = null } = {}): Promise<{ updated: string[], abandoned: string[], unsupported: string[], skipped: string[] }>` – je Record ohne `usage`: `finished === null` und `now - started > 2 h` → `abandoned: true` schreiben; sonst Adapter nach `record.harness` (`other` → `claude-code` versuchen, dann `codex`); Ergebnis `usage` plus `harvested_at` schreiben; `--since` filtert auf `started ≥ since`.
  - CLI: `node specs/dashboard/debug-harvest.mjs [<project> …] [--since <ts>] [--home <dir>]` (Standard-Projekt `.`); druckt `updated n · abandoned n · unsupported n` und je Datei eine Zeile.

- [ ] **Step 1: Fixtures anlegen.** Claude: `main.jsonl` mit (a) assistant `id: m1`, `timestamp 09:41:00Z`, usage `{input_tokens: 10, cache_creation_input_tokens: 1000, cache_creation: {ephemeral_5m_input_tokens: 400, ephemeral_1h_input_tokens: 600}, cache_read_input_tokens: 5000, output_tokens: 200}`, model `claude-opus-5-5`, content mit einem `tool_use`; (b) dieselbe Nachricht `m1` noch einmal (Duplikat); (c) assistant `m2` um `09:50:00Z` (außerhalb); (d) user `09:41:30Z` mit `tool_result is_error: true`; (e) user `09:42:00Z` mit `isCompactSummary: true`; (f) eine kaputte Zeile `{not json`. `sub/agent.jsonl`: assistant `m3` um `09:44:12Z` (Grenze, zählt) usage `{input_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 1000, output_tokens: 100}`. Codex: `session_meta` mit `cwd` = Projektpfad des Tests (im Test per Platzhalter ersetzt und in ein Temp-`home` kopiert), zwei `token_count`-Zeilen im Fenster (`last_token_usage` 100/20/0/10 und 50/10/0/5), eine außerhalb.
- [ ] **Step 2: Failing test**

```js
test("debug-harvest: Claude Code transcript → usage with dedup, window edges, errors, compactions, cost", async () => {
  // Temp-Projekt mit debug on, Record started 09:40:12Z finished 09:44:12Z harness claude-code; Temp-home mit der Fixture unter dem verfremdeten Projektpfad
  const result = await harvest([dir], { home, now: new Date("2026-12-11T10:00:00Z") });
  const record = JSON.parse(readFileSync(join(dir, result.updated[0]), "utf8"));
  assert.deepEqual({ ...record.usage, harvested_at: undefined }, { source: "claude-code-transcript", messages: 2, input: 15, cache_read: 6000, cache_write: 1000, output: 300, cost_usd: 0.0141, tool_calls: 1, tool_errors: 1, compactions: 1, models: ["claude-opus-5-5"] });
  // 0.0141 = round4((15*4 + 600*8 + 400*5 + 6000*0.2 + 300*20) / 1e6) = round4(14060 / 1e6)
});
test("debug-harvest: Codex sessions by cwd; unfinished stub older than 2 h → abandoned; opencode → unsupported", …);
```

- [ ] **Step 3:** FAIL → implementieren → PASS; `node specs/dashboard/check.mjs` grün.
- [ ] **Step 4:** Commit `debug mode: debug-harvest.mjs with Claude Code and Codex adapters`.

### Task 4: `debug-summary.mjs`

**Files:**
- Create: `specs/dashboard/debug-summary.mjs`
- Create fixtures: `specs/dashboard/fixtures/debug/records/p1/debug/*.json` (3 Records: 2 `done` quick-fix teaching mit `usage`, 1 `aborted`), `…/p2/debug/*.json` (1 `done` create-outline mit `rating good`, 1 Datei `broken.json` mit `{`, 1 Record mit `schema: "liaagent-debug/0"`)
- Test: `specs/dashboard/check.mjs` (Block „debug-summary“)

**Interfaces:**
- Produces:
  - `export function loadRecords(projectDirs): { records: object[], skipped: {file, why}[] }` – nur `schema === "liaagent-debug/1"`.
  - `export function summarize(records): Summary` mit `Summary = { total, abandoned, byTask: [{ agent, task, runs, done, done_rate, duration_s: {median, p95}, cost_usd: {per_run, per_done}, tokens: {per_run}, read_bytes: {median}, needed_no_rate, top_tags: [{tag, n, where}], ratings: {good, bad, unclear, none} }], tags: [{tag, n, where, tasks: []}], outliers: [{file, why}] }`; P95 = Wert am Index `ceil(0.95·n)-1` der sortierten Liste; Ausreißer = `duration_s` oder `usage.cost_usd` > 2 × Median der Task-Gruppe (nur bei ≥ 3 Läufen).
  - `export function renderMarkdown(summary): string` – Tabellen „Per task“, „Struggles“, „Outliers“, Zeile `skipped: n (file: why)`.
  - CLI: `node specs/dashboard/debug-summary.mjs [<project> …] [--json <file>] [--md <file>] [--since <ts>]`; ohne Dateien Markdown auf stdout.

- [ ] **Step 1: Failing test** – `summarize(loadRecords([p1, p2]).records)`: `total 5`, `skipped.length 2`, Gruppe `teaching/quick-fix` `runs 3, done 2`, `cost_usd.per_done` = Summe der Kosten der 3 Läufe / 2, `top_tags[0]` = der in beiden done-Records gesetzte Tag mit `where`; `ratings.good 1` bei create-outline; `renderMarkdown` enthält `| teaching | quick-fix | 3 | 2 |` und `skipped: 2`.
- [ ] **Step 2:** FAIL → implementieren → PASS.
- [ ] **Step 3:** Commit `debug mode: debug-summary.mjs across projects`.

### Task 5: Agentenregeln

**Files:**
- Create: `specs/data/debug-mode.md`
- Modify: `specs/agents/teaching-agent.nav.yaml:122-131` (neue Regel in `agent_links.rules`; Shell-Liste Zeile 125; Re-read-Regel Zeile 126), `specs/agents/artist-agent.yaml:106`, `specs/agents/development-agent.yaml:94`, `specs/agents/learner-agent.yaml:64` (ein Satz in `agent_links.rule`), `specs/data/agent-links.md:343-345` (Schritt 7), `specs/data/agent-links.md:123-131` (Zeile für das Blatt in der Rule-sheets-Tabelle), `specs/tasks/update-dashboard.md:34-36`
- Modify: `specs/check-specs.mjs:132-137` (Budgets) + neuer Test
- Regenerate: `python specs/build.py` (CLAUDE.md, AGENTS.md, .cursor/rules/agent.md, .windsurfrules, .github/copilot-instructions.md, dist/web-bundle.md)

**Interfaces:**
- Consumes: CLI-Formen aus Task 2 genau so, wie sie in der Shell-Liste stehen: `node specs/dashboard/debug-record.mjs start --agent <a> --task <t> [--params <json>] [--origin chat|terminal] [--parent <id>]`, `finish <id> --from .cache/debug-<id>.json`, `abort <id> --reason …`, `rate <id> --value good|bad|unclear`; `node specs/dashboard/debug-harvest.mjs [<project> …]` und `node specs/dashboard/debug-summary.mjs [<project> …]` (Zusatz: „developer evaluation, never in the course dialog“).

- [ ] **Step 1: Failing check-specs test**

```js
test("debug mode: one line in every agent, the sheet only when status.mjs says debug on", () => {
  const sheet = read("data/debug-mode.md");
  assert.ok(sheet.split(/\s+/).filter(Boolean).length <= 420, "data/debug-mode.md ≤ 420 words");
  for (const needle of ["debug-record.mjs start", "finish <id> --from .cache/debug-<id>.json", "abort <id> --reason", "rate <id> --value", "never a word of the instructor", "never course content", "--parent"]) assert.ok(sheet.includes(needle), `debug-mode.md lacks "${needle}"`);
  for (const agent of ["teaching", "artist", "learner", "development"]) {
    const yaml = agent === "teaching" ? read("agents/teaching-agent.nav.yaml") : read(`agents/${agent}-agent.yaml`);
    assert.match(yaml, /status\.mjs[^\n]*`debug on`[^\n]*`data\/debug-mode\.md` once per session/, `${agent}: the debug line is missing`);
  }
  assert.match(read("data/agent-links.md"), /7\. \*\*Finish\.\*\*[^\n]*\n?[^\n]*`debug on`/);
  assert.match(read("data/agent-links.md"), /\| `data\/debug-mode\.md` \|/);
  assert.match(read("tasks/update-dashboard.md"), /debug-mode\.md[^\n]*after/);
  assert.ok(!startLoad("teaching").files.includes("data/debug-mode.md"), "the sheet is not part of the fixed start reading");
});
```

- [ ] **Step 2:** FAIL. Dann schreiben:
  - `data/debug-mode.md` (englisch, ≤ 420 Wörter): Zweck (eine Zeile), „When it applies“ (nur `debug on`), Abschnitt **Start** (nach dem Lesen des Taskfiles der `start`-Aufruf mit `--origin chat` bei Browser-Ereignis, `--parent` für Unterschritte von `build-session`), **While working** (Hänger merken, nichts davon in Chat/Journal), **Finish** (vor der Abschlussnachricht: Entwurf `.cache/debug-<id>.json` mit dem Datei-Schreibwerkzeug – Vorlage als JSON-Block mit allen Entwurfsfeldern und den Enum-Werten in einer Zeile je Feld –, dann `finish`; Dauer misst das Skript; ehrliche Note: `self ≥ 4` nur bei `done` ohne offene Warnungen; Cancel/Abbruch → `abort`), **Rating form** (nur Gate offen: nach der Abschlussnachricht ein `chat` mit `inputs` `[{"id":"debug-rating","type":"buttons","options":["👍 usable","👎 not usable","❓ unclear"]}]`, Frage „Was this step's result usable?“ – Optionen und Frage in der Kurssprache –, `wait: false`; `answer`-Event → `rate`; keine Antwort = nichts, nie nachfragen; das Formular folgt `data/chat-dialog.md` → Forms und ändert die Zugregeln nicht), **Never** (never a word of the instructor, never course content, never product names, never in `## Dashboard` or `## Notes Backup`; `harvest`/`summary` sind Entwicklerwerkzeuge).
  - Regelzeile (nav.yaml `agent_links.rules`, als eigener Listenpunkt; identischer Satz in den drei `rule:`-Strings angehängt): `"Debug mode: when \`node specs/dashboard/status.mjs\` ends its first line with \`debug on\`, read \`data/debug-mode.md\` once per session and follow it on every command (a record at start and finish); otherwise none of it applies."`
  - Shell-Liste (Zeile 125): die drei Skripte mit Argumenten einfügen (nach `status.mjs`).
  - Re-read-Regel (Zeile 126): nach `data/chat-wording.md` ergänzen: „and `data/debug-mode.md` when `debug on`“.
  - `agent-links.md` Schritt 7: `7. **Finish.** With \`debug on\`, first the finish of \`data/debug-mode.md\`. One short chat message: …`; Tabellenzeile `| \`data/debug-mode.md\` | the debug record of every command, the rating form | only when \`status.mjs\` says \`debug on\`, once per session |`.
  - `update-dashboard.md` Automatic Trigger: Satz „With `debug on` the debug record (`data/debug-mode.md` → Finish) is written after this task, so its write counts.“
  - Budgets: `"data/debug-mode.md": 420, /* new (debug mode plan 2026-12-11) */`, `"data/agent-links.md": 4665 /* +25 over 4640 (debug mode): step 7 and the sheet row */`.
- [ ] **Step 3:** `python specs/build.py`; `node specs/check-specs.mjs` grün (inkl. Test 872 und 974); `git diff --stat` zeigt die sechs generierten Dateien.
- [ ] **Step 4:** Commit `debug mode: rule sheet, one line per agent, shell list, build`.

### Task 6: Git-Ausschluss und Dokumentation

**Files:**
- Modify: `.gitignore` (Zeile `debug/` mit Kommentar `# Debug-Berichte der Agenten (data/debug-mode.md)`), `specs/tasks/create-project.md:44` und `:55` (`.cache/` → `.cache/`, `debug/`), `README.md` (neuer Abschnitt `## Debug Mode (for developers)` vor `## Project Structure`, plus Zeile `debug/` in Project Structure), `docs/debug-mode.md` (neu, deutsch: Zweck, Einschalten, Record-Felder und Tags mit Bedeutung, `harvest`/`summary`-Aufrufe, Weg zum Experiment nach `evals/experiments/TEMPLATE.md`, Grenzen: Listenpreise, opencode/Cline noch ohne Adapter)
- Test: `specs/dashboard/check.mjs` (`allowList` von `publish-page.mjs` enthält kein `!/debug`; `rulesOf`-Prüfung, dass `debug/x.json` von `/*` erfasst wird: einfacher Assert `allowList.deepEqual([...4 Einträge])`), `specs/check-specs.mjs` (`create-project.md` nennt `debug/` an beiden Stellen; README nennt `debug-summary.mjs`).

- [ ] **Step 1:** Tests schreiben → FAIL.
- [ ] **Step 2:** Dateien ändern; `node specs/check-specs.mjs`, `node specs/dashboard/check.mjs`, `node specs/dashboard/validate-journal.mjs specs/templates/journal.md`, `node --test specs/statechart/check.mjs` grün.
- [ ] **Step 3:** Commit `debug mode: gitignore, create-project, README and docs`.

### Task 7: Probelauf und Messung (braucht ein Ja des Nutzers für die Kosten)

**Files:** keine Codeänderung; Ergebnis als Zahl in `README.md` → Debug Mode und `docs/debug-mode.md`.

- [ ] **Step 1:** Testordner wie `test11` aufsetzen (Kopie der Specs vom Branch, `liamcp`, Claude Code in tmux, Chrome ohne Fenster), `journal.md` der Szenario-Fixture `evals/scenarios/quickfix-typo`, einmal **ohne** `debug:`: `:quick-fix` über den Browser-Chat. Erwartet: kein `debug/`, im Transkript (`~/.claude/projects/<ordner>/*.jsonl`) kein `debug-record` und kein `debug-mode.md`.
- [ ] **Step 2:** `debug: true` in den Kopf, derselbe Ablauf. Erwartet: Stub vor dem ersten Journal-Write, Record mit `finished` vor der ✅-Nachricht, Formular 👍/👎/❓ danach, Klick → `rating.value`. Dann `node specs/dashboard/debug-harvest.mjs` → `usage` gefüllt; Vergleich mit `python3 -I test11/harness/cost.py <ordner>` auf wenige Prozent. `node specs/dashboard/debug-summary.mjs` zeigt den Lauf.
- [ ] **Step 3:** Abbruch: Lauf mit `/exit` mitten im Task; nach 2 h (oder `LIAAGENT_NOW` vorstellen) `harvest` → `abandoned: true`.
- [ ] **Step 4:** Mehrkosten: Kosten beider Läufe aus `cost.py`, Differenz in Prozent in README/docs eintragen; über 5 % → Entwurfsvorlage im Blatt kürzen und noch einmal messen.
- [ ] **Step 5:** Commit `debug mode: measured overhead`. Dann `superpowers:finishing-a-development-branch` (Merge nach develop nur mit dem Ja des Nutzers; Push und main-Fast-Forward nach `publish-procedure`).
