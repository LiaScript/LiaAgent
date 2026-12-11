# Debug-Modus für LiaAgent: Selbstberichte je Task, projektübergreifend auswertbar

## Context

LiaAgent läuft heute in vielen getrennten Prozessen (Testordner, echte Kurse, mehrere Harnesse). Was dabei
schiefgeht oder teuer ist, sieht der Entwickler nur, wenn er Transkripte von Hand liest oder einen Messlauf
(`evals/`, `test11/harness/`) aufsetzt. Gewünscht ist ein Schalter `debug: true` im Journal. Ist er an, legt jeder
der vier Agenten nach jedem Task einen strukturierten Selbstbericht ab: was schwer war, wie lange es dauerte,
wie gut das Ergebnis ist, was es gekostet hat. Ein späterer Analyse-Agent liest diese Berichte über viele
Projekte hinweg und leitet daraus Hypothesen für die vorhandene Prüfstrecke ab (`evals/experiments/TEMPLATE.md`),
so dass Regeländerungen gemessen statt geraten werden. Die Debug-Daten sind damit die fehlende Eingangsseite der
„Fabrik“: Befunde aus echten Läufen → Hypothese → Eval → Spec-Änderung.

**Vom Nutzer entschieden (11.12.2026):** Ablage in `debug/` im Projekt, nicht ins Git; Tokens hybrid (Anker im
Lauf, exakte Zahlen per Nachlese-Skript aus den Harness-Protokollen); Ein-Klick-Urteil der Lehrkraft nur im
Debug-Modus und nur im Browser-Chat; Umfang = Erfassung plus einfacher Auswerter, der Analyse-Agent kommt in einem
zweiten Plan.

## Recherche: Was ein Selbstbericht enthalten muss

Quellen: OpenTelemetry-GenAI-Konventionen (Agent-Spans: `gen_ai.agent.name`, `gen_ai.conversation.id`,
`gen_ai.usage.{input,output,cache_read,cache_write}_tokens`, `error.type`, `finish_reasons`), die Claude-Code-
Telemetrie (`api_request`: Tokens getrennt, `cost_usd`, `duration_ms`; `tool_result`: `success`, `duration_ms`,
`error_type`; `compaction`; `subagent_completed`), AgentTrace (Hülle: id, Zeit, Agent; drei Flächen: operativ,
kognitiv, Kontext) sowie Reflexion/RetroAgent (je Versuch: Verlauf, Ergebnis, Reflexion, Lektion; Metrik
„wiederholter Fehler-Tag“). Praxisregel aus der Agent-Observability-Literatur: eine Hauptkennzahl „Task
erledigt?“, alles andere erklärt Fehlschläge; Kosten je **erfolgreichem** Task, nicht je Lauf; P95 statt Mittel.

Daraus die Feldgruppen (Schema `liaagent-debug/1`, Details unten):

| Gruppe | Felder | Quelle |
|---|---|---|
| Anker | id, Projektpfad, Sprache, Track, Agent, Task, Parameter, Herkunft (chat/terminal), Harness, Modell (wenn bekannt), Start/Ende UTC, Eltern-Record bei Unterschritten | Skript + Agent |
| Ergebnis | outcome: done / partial / aborted / blocked / needs-instructor; Abbruchgrund | Agent |
| Aufwand | Dauer (Skript rechnet), Schritte geplant/erledigt, Schleifen und Kappung, Schreibvorgänge (`.cache/writes.json`), gelesene Dateien mit Bytes und „gebraucht: ja/teils/nein“ | Agent + Skript |
| Hänger | Liste `struggles[]` mit festem Tag-Vokabular, Fundstelle (Datei → Schritt), Notiz, Kostenstufe | Agent |
| Qualität | Selbstnote 1–5 mit Grund; Ergebnis der Prüfskripte (validate-journal, check-material: pass/fail/not-run); Rückfragen an die Lehrkraft (Zahl, davon wegen fehlender Info) | Agent |
| Außensicht | Urteil der Lehrkraft 👍/👎/❓ (nur Chat, nur Debug) | Formular |
| Lektion | ein Satz „was hätte es billiger oder besser gemacht“, optional Regelvorschlag mit Datei | Agent |
| Verbrauch | Nachrichten, Tokens (input, cache_read, cache_write, output), Kosten USD, Werkzeugaufrufe/-fehler, Kompaktierungen, Modell | `debug-harvest.mjs` aus den Harness-Protokollen |

**Festes Tag-Vokabular für `struggles[].tag`** (die spätere Analyse zählt Wiederholungen je Tag und Fundstelle):
`spec-unclear` (Regel mehrdeutig oder widersprüchlich), `spec-missing` (Fall nicht geregelt), `spec-overread`
(viel gelesen, wenig gebraucht), `tool-error`, `tool-refused` (Freigabe fehlte), `mcp-gate` (Gate zu oder
Verbindung weg), `script-error` (ein `specs/dashboard`-Skript lehnte ab oder brach), `validation-fail`
(validate-journal/check-material rot, Nacharbeit), `rework` (Ergebnis nach Prüfung oder Lehrkraft neu geschrieben),
`instructor-info-missing`, `context-loss` (Kompaktierung, Neustart, vergessener Stand), `loop-cap` (Schleifenkappe
erreicht), `wrong-section` (falscher Ort im Journal), `slow-model` (Wartezeit dominierte), `other` (mit Notiz).
Unbekannte Tags lehnt das Skript ab.

**Warum Start-Stub + Abschluss:** Der Bericht wird beim Taskstart als Stub angelegt und am Ende vervollständigt.
Ein Stub ohne Abschluss ist selbst ein Befund (Absturz, Abbruch, Zugende ohne Ende) und wird von der Nachlese
als `abandoned` markiert. Startzeit und Dauer kommen so vom Skript, nicht aus der Erinnerung des Agenten.

**Warum Verbrauch per Nachlese:** Kein Agent kann seine Tokens von innen lesen (bestätigt für alle Harnesse).
Die Protokolle liegen aber lokal: Claude Code `~/.claude/projects/<cwd verfremdet>/**/*.jsonl` mit
`message.usage` je Assistentennachricht (so wertet `test11/harness/cost.py` schon aus), Codex
`~/.codex/sessions/**.jsonl` (`token_count`), opencode `~/.local/share/opencode/opencode.db` (`session_message`),
Cline `ui_messages.json` je Task. Verknüpfungsschlüssel ist überall **Projektpfad + Zeitfenster** des Records;
eine Session-ID braucht der Agent nicht zu kennen.

## Ansätze (erwogen)

- **A. Debug-Absatz in jedem Taskfile** – verworfen: rund 40 Dateien, Wortbudgets in `check-specs.mjs`, und die
  Regel würde auch bei `debug: false` jedes Mal gelesen.
- **B. Eine Regelzeile in den immer gelesenen Dateien + eigenes Regelblatt, das nur bei `debug on` gelesen wird +
  Skripte, die rechnen und prüfen** – gewählt: null Lesekosten bei aus, eine Stelle für alle vier Agenten,
  harness-neutral, folgt dem Muster „Regeln als Werkzeuge“ (`record-change.mjs`, `add-point.mjs`).
- **C. Claude-Code-Hooks (PostToolUse/Stop)** – nicht in diesem Plan: exakt und automatisch, aber nur Claude Code.
  Bleibt als späterer Zusatz denkbar, der dieselben Record-Dateien befüllt.

## Design

### 1. Schalter

- Im Journal-Kopfkommentar neben `language:`: `debug: true` (jeder andere Wert oder fehlend = aus). Der
  Kopfkommentar ist der einzige `key: value`-Ort, den alle vier Agenten lesen; LiaScript ignoriert den Schlüssel.
- `specs/dashboard/journal-model.mjs` → `readJournal`: Feld `debug` (Regex `^debug:\s*(true|false)` auf
  `headerOf(source)`), Default `false`.
- `specs/dashboard/status.mjs`: die erste Zeile endet mit ` · debug on` (bei aus nichts). Da jeder Agent
  `status.mjs` bei Aktivierung und bei jedem Statusbedarf aufruft, erfährt er den Zustand ohne eigene Lesung.
- Die Vorlage `specs/templates/journal.md` bleibt ohne `debug:`-Zeile (aus ist Standard). Einschalten = Zeile
  von Hand setzen. Kein eigener Befehl (YAGNI; `:configure-agent` bleibt unberührt).

### 2. Ablage und Dateinamen

- Ordner `debug/` im Projektstamm, neben `.chats/` und `.cache/`. Nicht in `.cache/` (gilt als wegwerfbar,
  2-h-Log, wird von Tasks gelöscht).
- Eine JSON-Datei je Taskdurchlauf: `debug/<startzeit>_<agent>_<task>_<id>.json`, z. B.
  `debug/2026-12-11T09-40-12Z_teaching_quick-fix_k3f8.json` (sortierbar, grep-bar, keine Kollision; `id` = 4
  Zeichen Zufall). Unterschritte eines Laufs (`build-session` → `review-as-persona`, `create-image`) werden eigene
  Records mit `parent: <id>`.
- Kein Index: `debug-summary.mjs` scannt den Ordner. Große Freitexte sind durch das Schema begrenzt (Notiz ≤ 300
  Zeichen, Lektion ≤ 300), damit ein Record klein bleibt und der Agent nicht ins Erzählen kommt.
- Inhalt enthält **keine Kursinhalte und keine Worte der Lehrkraft** (nur Zahlen, Tags, Dateinamen, eigene Notizen
  des Agenten). Das steht als Regel im Regelblatt und wird vom Skript grob geprüft (keine Zeile länger als 300).
- Git: `debug/` kommt in die `.gitignore` dieses Repositories; `tasks/create-project.md` Zeile 44/55 nennt
  `debug/` neben `.cache/` in der vorgeschlagenen `.gitignore`; `publish-page.mjs` (Positivliste `/*`,
  `!/README.md`, `!/assets`, `!/.gitignore`) schließt den Ordner bereits aus – ein Test hält das fest.

### 3. Record-Schema (`specs/dashboard/debug-schema.json`)

JSON-Datei, vom Skript zur Validierung gelesen und für den späteren Analyse-Agenten die eine Beschreibung. Felder
(Pflicht fett):

```
schema "liaagent-debug/1" · **id** · **parent** (null|id) · **project** {path, name, language, track}
**agent** teaching|artist|learner|development · **task** (Befehlsname ohne Doppelpunkt) · params {} ·
**origin** chat|terminal · harness claude-code|codex|opencode|vibe|cline|other · model (string|null)
**started** UTC · finished UTC|null · duration_s · abandoned (bool, von harvest)
**outcome** done|partial|aborted|blocked|needs-instructor · outcome_note
steps {planned, done, loops, cap_hit} · writes {scripts, by_hand} · reads [{file, bytes, needed yes|partly|no}] ·
read_bytes_total
instructor {questions, info_missing, forms}
struggles [{tag, where, note, cost low|medium|high}]
quality {self 1-5, reason, checks {validate_journal, check_material: pass|fail|not-run}}
rating {value good|bad|unclear|none, at}
lesson (string) · spec_suggestion {file, change}|null
usage null | {source, messages, input, cache_read, cache_write, output, cost_usd, tool_calls, tool_errors,
compactions, models [], harvested_at}
```

Schätzwerte des Agenten (z. B. `reads[].bytes`, wenn er die Datei nicht gemessen hat) markiert das Skript nicht
extra: `reads[].bytes` füllt `debug-record.mjs finish` selbst aus der Dateigröße, der Agent nennt nur Pfade und
`needed`.

### 4. Skripte (`specs/dashboard/`, Konventionen wie `record-change.mjs` / `add-point.mjs`)

Argumentmuster `const option = name => …`, `usage:` + `process.exit(2)` bei Bedienfehlern, Lauf nur vom
Projektstamm (`journal.md` muss da sein), `currentDate()`/`parseTimestamp()`/`formatDuration()` aus `now.mjs`
(so greifen `LIAAGENT_NOW` und `.cache/now.txt` in Tests), Zeitstempel ohne Millisekunden.

- **`debug-record.mjs start --agent <a> --task <t> [--params <json>] [--origin chat|terminal] [--parent <id>]
  [--harness <h>]`** – liest `debug` aus dem Journal-Kopf; bei aus: druckt `Debug: off`, schreibt nichts, Exit 0.
  Bei an: legt `debug/` an, schreibt den Stub (`finished: null`), druckt `Debug record <id> started
  (debug/<datei>)`. Projektname = erste `# `-Überschrift des Journals, Sprache/Track aus `readJournal`.
- **`debug-record.mjs finish <id> --from .cache/debug-<id>.json`** – der Agent schreibt den Entwurf mit dem
  Datei-Schreibwerkzeug (wie `.cache/dashboard.json`), das Skript validiert gegen das Schema (Pflichtfelder,
  Enums, Tags, Längen), rechnet `duration_s` aus Stub-Start und `now`, zählt `writes.scripts` aus
  `.cache/writes.json` im Zeitfenster (Muster `write-count.mjs`), ergänzt `reads[].bytes` aus Dateigrößen,
  schreibt die Datei, druckt eine Zeile (`done · 4 min · 2 struggles (spec-unclear, rework) · self 4/5`) und
  Warnungen (z. B. „needed: no bei 3 Dateien – Kandidat für spec-overread“). Ungültiger Entwurf: Exit 2, nichts
  geschrieben, Fehler nennt das Feld.
- **`debug-record.mjs abort <id> --reason <text>`** – Kurzform für Abbruch/Cancel ohne Entwurf
  (`outcome: aborted`).
- **`debug-record.mjs rate <id> --value good|bad|unclear`** – trägt das Lehrkraft-Urteil nach (vom `answer`-Event).
- **`debug-harvest.mjs [<projekt> …] [--since <ts>]`** (Standard: aktuelles Projekt) – für jeden Record ohne
  `usage`: Harness-Protokolle am Projektpfad suchen, Nachrichten im Fenster `[started, finished]` nehmen
  (Claude Code: `type: assistant`, `message.usage`, Dedup über `message.id`, `model != <synthetic>`; dazu
  `tool_use`-Blöcke und `tool_result` mit `is_error` zählen, `compaction`-Marker), Preise aus
  `specs/dashboard/prices.json` (Tabelle aus `cost.py`: input, cache write 1 h, cache write 5 min, cache read,
  output je Modell – ein Platz für Pflege), `usage` schreiben. Stubs ohne `finished`, älter als 2 h:
  `abandoned: true`, `outcome: aborted` bleibt leer. Adapter für Codex (JSONL `token_count`, `cwd` in der
  Session-Meta) in diesem Plan als zweiter Adapter; opencode (sqlite über `node:sqlite`) und Cline als
  Adapter-Stubs mit klarer Meldung „nicht unterstützt“ – Schnittstelle `adapters/<harness>.mjs` →
  `collect(projectPath, from, to) → usage`.
- **`debug-summary.mjs [<projekt> …] [--json <datei>] [--md]`** – nur lesend. Verdichtet alle Records: je
  Agent/Task Anzahl, Anteil `done`, Dauer Median/P95, Tokens und Kosten je Lauf und je erfolgreichem Lauf,
  `read_bytes_total` Median, Anteil `needed: no`, Top-Tags mit häufigster Fundstelle, Urteilsverteilung,
  `abandoned`-Zahl, Ausreißer (> 2× Median Dauer oder Kosten) mit Dateinamen. Ausgabe Markdown-Tabellen (Konsole
  oder `--md`) und JSON (Eingabe des späteren Analyse-Agenten). Mehrere Projektpfade = projektübergreifend.
- `journal-model.mjs` und `status.mjs` wie unter 1.

### 5. Regeln für die Agenten (eine Zeile überall, ein Blatt bei Bedarf)

- **Neues Regelblatt `specs/data/debug-mode.md`** (≈ 350 Wörter, Budget in `check-specs.mjs` eintragen),
  gelesen **nur** wenn `status.mjs` `debug on` zeigt, einmal je Sitzung. Inhalt:
  1. Beim Start jedes Befehls (getippt oder geklickt), nach dem Lesen des Taskfiles: `debug-record.mjs start …`;
     Unterschritte von `build-session` mit `--parent`.
  2. Während des Tasks Hänger im Kopf behalten; nichts davon in Chat oder Journal.
  3. Am Ende, **vor** der Abschlussnachricht (`data/agent-links.md` → Handling a command Event → Finish bzw. im
     Terminal vor der Zusammenfassung): Entwurf `.cache/debug-<id>.json` schreiben (Vorlage im Blatt, alle
     Felder knapp, Lektion ein Satz, Selbstnote ehrlich: „4 trotz Warnung“ ist falsch), dann `finish`. Ein
     Abbruch oder Cancel: `abort`. Dauer gilt gemessen, nie geschätzt (gleiche Regel wie `agent-links.md` →
     Durations).
  4. Nur bei offenem Gate: nach der Abschlussnachricht ein Formular `chat` mit `inputs` `buttons`
     [👍 / 👎 / ❓] in der Kurssprache, Frage „War das Ergebnis dieses Schritts brauchbar?“, `wait: false`; die
     Antwort (`answer`-Event) → `rate`. Keine Antwort = `none`; nie nachfragen. Folgt `data/chat-dialog.md` →
     Forms und den Zugregeln (das Formular ist kein Zugende bei laufender Warteschleife).
  5. Debug-Daten sind Bookkeeping: nie Produktnamen, nie Worte der Lehrkraft, nie Kursinhalt; nie in den
     Überblick oder in `## Notes Backup`.
- **Eine Regelzeile in den immer gelesenen Dateien:** `specs/agents/teaching-agent.nav.yaml` →
  `agent_links.rules` (rendert nach CLAUDE.md, AGENTS.md, …): „Zeigt `status.mjs` `debug on`, lies
  `data/debug-mode.md` einmal je Sitzung und folge ihm bei jedem Befehl; sonst nichts davon.“ Dieselbe Zeile als
  Satz in `agent_links.rule` von `artist-agent.yaml`, `development-agent.yaml`, `learner-agent.yaml`. Die
  Startlesung wächst damit um einen Satz je Agent (Test „≤ 64 kB“ bleibt grün).
- `data/agent-links.md` → Handling a command Event, Schritt 7 „Finish“: Halbsatz „(bei `debug on` zuerst
  `data/debug-mode.md` → Abschluss)“; Chat Offers unverändert. Budget 4640 → ≈ 4660 mit Kommentar.
- Shell-Whitelist in `teaching-agent.nav.yaml` Zeile 125: `node specs/dashboard/debug-record.mjs start|finish|
  abort|rate …` (der Test „every helper script … is on the shell list“ erzwingt es; `debug-harvest.mjs` und
  `debug-summary.mjs` ebenfalls aufnehmen, mit Hinweis „Entwickler-Auswertung, nie im Kursdialog“).
- Re-read-Regel (Zeile 126): `data/debug-mode.md` zu den Blättern, die „einmal je Sitzung“ gelesen werden.
- `tasks/update-dashboard.md` → Automatic Trigger: ein Satz, dass der Debug-Abschluss **nach** dem
  Dashboard-Schreiben kommt (der Write zählt dann mit).
- `python specs/build.py` danach ausführen (CI prüft, dass CLAUDE.md & Co. aktuell sind).

### 6. Dokumentation

- `README.md`: Abschnitt „Debug-Modus (für Entwickler)“: Zeile setzen, was entsteht, `harvest`, `summary`,
  Hinweis auf Kosten (zwei Skriptaufrufe, ein Entwurf, ein Formular je Task; Größenordnung nach dem Messlauf
  eintragen).
- `specs/dashboard/debug-schema.json` ist die Schemaquelle; `docs/debug-mode.md` erklärt die Tags und wie der
  spätere Analyse-Agent `debug-summary.mjs --json` als Eingabe nutzt (Hypothese → `evals/experiments/TEMPLATE.md`).
- Design-Dokument nach Brainstorming-Konvention: `docs/superpowers/specs/2026-12-11-debug-mode-design.md`
  (Intent, Ziele/Nicht-Ziele, Ansätze, Entscheidungen – Inhalt dieses Plans).

## Umsetzungsschritte (Reihenfolge)

1. Design-Dokument schreiben (Abschnitt 6, dritter Punkt).
2. `journal-model.mjs` `debug`-Flag + `status.mjs`-Zeile; Tests in `specs/dashboard/check.mjs` (Muster: Test
   „now.mjs prints UTC …“, Zeile ~1358, und „record-change: …“, ~4566).
3. `debug-schema.json`, `prices.json`, `debug-record.mjs` (start/finish/abort/rate) mit Tests: aus → nichts;
   an → Stub, Abschluss mit `LIAAGENT_NOW`, Dauer korrekt, `writes.scripts` aus Fixture-`writes.json`,
   Ablehnung bei unbekanntem Tag, fehlendem `outcome`, zu langer Notiz; `parent`.
4. `debug-harvest.mjs` mit Claude-Code-Adapter gegen eine kleine synthetische Transkript-Fixture
   (`specs/dashboard/fixtures/debug/claude-transcript.jsonl`: 3 Nachrichten, davon 1 außerhalb des Fensters, 1
   Duplikat-`message.id`, 1 `tool_result` mit `is_error`), erwartete Tokens/Kosten fest im Test; Codex-Adapter
   analog; `abandoned`-Markierung.
5. `debug-summary.mjs` gegen zwei Fixture-Records in zwei Ordnern (projektübergreifend), Prüfungen auf Kosten je
   erfolgreichem Lauf, P95, Top-Tag.
6. Regelblatt `data/debug-mode.md`, die Regelzeilen in den vier YAMLs, `agent-links.md` Schritt 7, Shell-Liste,
   Re-read-Regel, `update-dashboard.md`, Budgets in `check-specs.mjs`, neue Spec-Tests (Blatt vorhanden; jede
   der vier YAMLs nennt `debug-mode.md`; Blatt nennt `start`, `finish`, `abort`, `rate`; Blatt verbietet
   Kursinhalt und Produktnamen), `python specs/build.py`.
7. `.gitignore` (`debug/`), `create-project.md`, Test für die Positivliste von `publish-page.mjs`.
8. README und `docs/debug-mode.md`.
9. Messlauf (unten), Zahlen in README nachtragen.

## Verification

- Automatisch: `node specs/dashboard/check.mjs`, `node specs/check-specs.mjs`,
  `node --test specs/statechart/check.mjs`, `node specs/dashboard/validate-journal.mjs specs/templates/journal.md`,
  `python specs/build.py` + `git diff --exit-code` auf den erzeugten Dateien (die CI-Schritte aus
  `.github/workflows/checks.yml`).
- Aus-Zustand: in einer Kopie eines Testordners (Aufbau wie `test7`/`test11`, Claude Code in tmux, Chrome ohne
  Fenster) `:quick-fix` einmal ohne `debug:` laufen lassen; danach kein `debug/`, im Transkript kein
  `debug-record`-Aufruf und kein Lesen von `debug-mode.md`.
- An-Zustand: `debug: true` setzen, `:quick-fix` über den Browser-Chat; erwartet: Stub beim Start, vollständiger
  Record vor der ✅-Nachricht, Formular 👍/👎/❓ danach, Klick füllt `rating`; `debug-harvest.mjs` füllt `usage`,
  Kosten weichen höchstens wenige Prozent von `python3 -I test11/harness/cost.py` für dasselbe Fenster ab;
  `debug-summary.mjs` liefert eine Tabelle mit diesem Lauf.
- Abbruch: einen Lauf mit `/exit` während des Tasks beenden; `harvest` markiert den Stub `abandoned`.
- Unterschritte: ein `:build-session` mit mindestens einem Persona-Review erzeugt Eltern- und Kind-Records.
- Kosten des Debug-Modus selbst: je zwei Läufe `quickfix-typo` mit und ohne `debug: true` über die Prüfstrecke
  (`evals/run.mjs`, Trace), Mehrkosten als Zahl in README (Erwartung: zwei Shell-Aufrufe, ein Entwurf von
  ~0,5 kB, ein Formular; Ziel unter 5 % der Taskkosten – sonst Entwurf kürzen).
- Optional, wenn `~/oc-test` noch steht: ein Lauf unter opencode prüft, dass `start`/`finish` harness-neutral
  funktionieren und `harvest` dort sauber „nicht unterstützt“ meldet.

## Offen / dem Umsetzer überlassen

- Genaue Wortwahl des Formulars in den Sprachpaketen (`specs/templates/i18n/*.json`, Schlüssel z. B.
  `debugRating*`) oder als Übersetzungsanweisung im Blatt – Umsetzer entscheidet nach Budget.
- Ob `debug-record.mjs finish` auch `validate-journal.mjs` selbst aufruft, um `quality.checks` zu füllen, oder
  der Agent das Ergebnis einträgt (Vorschlag: Agent trägt ein, Skript nur Enum-Prüfung – keine zweite Prüfung).
- Keine Rotation der Records in diesem Plan; `debug-summary.mjs --since` reicht vorerst.
- Preispflege in `prices.json` (Stand aus `cost.py`), Hinweis im Schema `cost_usd` = Listenpreis, Schätzung.
- Analyse-Agent (`:debug-report`, Hypothesen nach `evals/experiments/TEMPLATE.md`) = zweiter Plan.
