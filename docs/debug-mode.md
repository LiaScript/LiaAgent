# Debug-Modus: Selbstberichte der Agenten

Design: `docs/superpowers/specs/2026-12-11-debug-mode-design.md`. Regelblatt für die Agenten:
`specs/data/debug-mode.md`. Schema: `specs/dashboard/debug-schema.json`.

## Einschalten

Im Kopfkommentar von `journal.md` neben `language:` die Zeile `debug: true` ergänzen. `node
specs/dashboard/status.mjs` meldet dann `debug on` am Ende der ersten Zeile; nur dann lesen die Agenten das
Regelblatt und schreiben Berichte. Ohne die Zeile kostet der Debug-Modus nichts – kein Lesen, kein Aufruf.

## Was entsteht

Je Befehl eine Datei `debug/<Startzeit>_<agent>_<task>_<id>.json`, z. B.
`debug/2026-12-11T09-40-12Z_teaching_quick-fix_k3f8.json`. `debug-record.mjs start` legt sie beim Taskstart als
Stub an (Projekt, Agent, Task, Herkunft, Harness, Startzeit); `finish` vervollständigt sie aus einem Entwurf des
Agenten (`.cache/debug-<id>.json`), misst die Dauer, zählt die Skript-Schreibvorgänge aus `.cache/writes.json`
und die Bytes der gelesenen Dateien. `abort` schließt einen abgebrochenen Lauf, `rate` trägt das Urteil der
Lehrkraft nach (👍 / 👎 / ❓, nur im Browser-Chat). Unterschritte (`build-session` → `review-as-persona`,
`create-image`; `quick-course` → `publish-page`) sind eigene Berichte mit `parent`.

Ein Stub ohne Abschluss ist selbst ein Befund: `debug-harvest.mjs` markiert ihn nach zwei Stunden als `abandoned`.

## Felder

| Gruppe | Felder | Quelle |
|---|---|---|
| Anker | `project` (Pfad, Name, Sprache, Track), `agent`, `task`, `params`, `origin` chat/terminal, `harness`, `model`, `started`, `finished`, `duration_s`, `parent` | Skript |
| Ergebnis | `outcome` done / partial / aborted / blocked / needs-instructor, `outcome_note` | Agent |
| Aufwand | `steps` (planned, done, loops, cap_hit), `writes` (scripts, by_hand), `reads[]` (file, needed yes/partly/no, bytes), `read_bytes_total` | Agent + Skript |
| Hänger | `struggles[]` (tag, where, note, cost low/medium/high) | Agent |
| Qualität | `quality.self` 1–5 mit `reason`, `quality.checks` (validate_journal, check_material: pass/fail/not-run), `instructor` (questions, info_missing, forms) | Agent |
| Außensicht | `rating.value` good / bad / unclear / none | Lehrkraft |
| Lektion | `lesson`, `spec_suggestion` {file, change} | Agent |
| Verbrauch | `usage`: messages, input, cache_read, cache_write, output, cost_usd, tool_calls, tool_errors, compactions, models; aus Claude-Code-Protokollen zusätzlich `active_s` (Fensterzeit ohne das Warten auf die Lehrkraft: vom Zugende bis zur nächsten Zeile), `waits`, `reads_observed` (die gesehenen Read-Aufrufe mit Ergebnisgröße, gegen die eigene `reads`-Liste des Agenten) und `read_bytes_observed` | `debug-harvest.mjs` |

Freitexte höchstens 300 Zeichen; nie Kursinhalt, nie Worte der Lehrkraft, nie Produktnamen.

## Tags für `struggles[].tag`

| Tag | Bedeutung |
|---|---|
| `spec-unclear` | eine Regel ist mehrdeutig oder widerspricht einer anderen |
| `spec-missing` | der Fall ist nicht geregelt |
| `spec-overread` | viel gelesen, wenig gebraucht |
| `tool-error` | ein Werkzeugaufruf schlug fehl |
| `tool-refused` | eine Freigabe fehlte |
| `mcp-gate` | Gate zu oder Verbindung zum Browser weg |
| `script-error` | ein `specs/dashboard`-Skript lehnte ab oder brach |
| `validation-fail` | validate-journal/check-material rot, Nacharbeit |
| `rework` | Ergebnis nach Prüfung oder Lehrkraft neu geschrieben |
| `instructor-info-missing` | Information der Lehrkraft fehlte |
| `context-loss` | Kompaktierung, Neustart, vergessener Stand |
| `loop-cap` | Schleifenkappe erreicht |
| `wrong-section` | falscher Ort im Journal |
| `slow-model` | Wartezeit auf das Modell dominierte |
| `other` | sonst, mit Notiz |

## Auswerten

```bash
node specs/dashboard/debug-harvest.mjs <projekt> …           # Tokens, Kosten, Werkzeugfehler aus den Harness-Protokollen
node specs/dashboard/debug-summary.mjs <projekt> … [--json s.json] [--md s.md] [--since 2026-12-01]
```

`harvest` verbindet Berichte und Protokolle über Projektpfad und Zeitfenster `[started, finished]`: Claude Code
(`~/.claude/projects/<pfad>/**/*.jsonl`, Dedup über `message.id`, Preise aus `specs/dashboard/prices.json`),
Codex (`~/.codex/sessions/**/*.jsonl`, `cwd` der Session, ohne Preise). opencode (`opencode.db`) und Cline
(`ui_messages.json`) melden „nicht unterstützt“ – Adapter-Schnittstelle: `specs/dashboard/debug-adapters/`.

`summary` verdichtet beliebig viele Projekte: je Agent/Task Läufe, Anteil `done`, Dauer Median/P95, Kosten je
Lauf und je erfolgreichem Lauf, Tokens, gelesene Bytes, Anteil `needed: no`, häufigste Tags mit Fundstelle,
Urteile, Ausreißer (> 2 × Median bei ≥ 3 Läufen). Das JSON ist die Eingabe des späteren Analyse-Agenten: Aus
einem wiederkehrenden Tag mit Fundstelle wird eine Hypothese nach `evals/experiments/TEMPLATE.md`, die Prüfstrecke
`evals/` misst sie, dann ändert sich die Regel.

## Grenzen

- `cost_usd` ist Listenpreis (Schätzung); Preise in `prices.json` pflegen.
- Selbstnote, Hänger und Lektion sind Selbstauskunft; die Außensicht ist das Urteil der Lehrkraft und die
  Prüfskripte.
- Keine Rotation der Berichte; `--since` grenzt die Auswertung ein.
- Mehrkosten des Debug-Modus je Befehl (gemessen 11.12.2026, `:quick-fix` eines Tippfehlers im Browser-Chat, Claude Code
  mit `claude-opus-5-5`, drei Läufe): Task 0,94 $ ohne gegen 1,15–1,16 $ mit Debug, also etwa +0,22 $; der Sitzungsstart
  0,97 $ gegen 1,03–1,06 $. Das sind rund drei zusätzliche Modellaufrufe je Befehl (Record-Start, Entwurf + Abschluss,
  Bewertung) – ein fester Betrag, dessen Anteil mit längeren Tasks sinkt (15 % dieses Zwei-Dollar-Laufs). Eine kürzere
  Entwurfsvorlage spart davon wenig: der Entwurf kostet etwa 0,04 $, der Rest sind die Aufrufe selbst.
- `usage` zählt eine Modellantwort, wenn eine ihrer Zeilen in `[started, finished]` liegt; die Antwort, die `start` aufrief,
  gehört damit zum Task. Der Preis stimmte im Messlauf exakt mit einer unabhängigen Auswertung desselben Protokolls überein.
- `duration_s` ist Wanduhrzeit und enthält das Nachdenken der Lehrkraft über einem Formular; für Dauer-Vergleiche `usage.active_s`
  nehmen (die Auswertung zeigt es als „active“). `reads` ist Selbstauskunft des Agenten; `reads_observed` ist, was das Protokoll
  sah, ab dem `start`-Aufruf (deshalb beginnt der Record vor dem Lesen der Taskdatei) – die Auswertung nimmt die
  beobachtete Lesemenge, wenn sie da ist. Warten heißt: Zugende oder ein Chat-Formular bzw. eine Terminalfrage bis zur
  Antwort. Beides liefert nur der Claude-Code-Adapter.
- `start` und `open-chat` bekommen einen Record (der Sitzungsstart kostet etwa 1 $), aber kein Bewertungsformular.
- Claude-Code-Hooks als Quelle (Plan-Option C) wurden am 11.12.2026 in einem Spike geprüft: Hooks aus `.claude/settings.json`
  feuern ohne Modellaufruf und bringen `transcript_path`, Modell und Werkzeugzeiten; eine Monitor-Meldung (so kommen geklickte
  Browser-Befehle an) erscheint als UserPromptSubmit mit dem Ereignis. Sie könnten `start` und die exakten Zahlen übernehmen,
  nicht aber das Taskende erkennen: Stop ist das Zugende, nach einer Rückfrage schlösse der Record zu früh. Selbstbericht und
  `finish` blieben beim Modell, der Gewinn wären zwei von drei Zusatzaufrufen – nur unter Claude Code, mit Hook-Einträgen in
  jedem Kursordner und einer Hook-Warnung im Vertrauensdialog. Deshalb vorerst nicht umgesetzt; der Regelblatt-Weg gilt
  für alle Harnesse gleich.
