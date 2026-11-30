# E25 – Mehrere Änderungswünsche auf einmal: Kleines korrigieren, Größeres benennen

Branch: `experiment/e25-mixed-requests` · Basis: `develop` @ f0fb7dc · Stand: 30.11.2026

## Hypothese

Auf „kannst du die änderungen einbauen“ wählte der Agent im Vorschau-Chat zwei Wege: kleine Korrektur (Test 7: 0,55 $ und 61 s bis
zum Formular) oder Überarbeitung der ganzen Seite (Test 8: 0,91 $ ohne Unteragenten, 139 s). Ursache ist `quick-fix.md` Schritt 5
(„multiple sections need rework“ → `:coauthor-materials`): Er trennt nicht zwischen mehreren kleinen Punkten und einem Umbau. Die
neue Regel in Schritt 1 sortiert nach der Tabelle am Ende der Datei: kleine Punkte korrigieren, auch auf mehreren Seiten; größere
benennen, anbieten und als offene Punkte eintragen.

## Vorher festgelegt

Vorschau-Chat mit `liamcp` (nicht die Terminal-Prüfstrecke), Ausgangsstand wie Test 7, Modell `claude-opus-5-5`, `high`, gleiche
Einstellungen und gleiche `CLAUDE.md`. Ablauf: Lernseite ansehen → „kannst du die änderungen einbauen“ → Vorschlag speichern
(feste Antwortregeln) → Freigabe auf später.

| | Kennzahl | Ziel |
|---|---|---|
| Hauptkennzahl | Kosten vom Änderungswunsch bis zum Ende des Speicherns, einschließlich Unteragenten (API-Listenpreis) | Mittel ≥ 15 % niedriger, und jeder neue Lauf billiger als jeder alte |
| Schutz | Tippfehler behoben; Quizantworten verraten die richtige nicht; `validate-journal` und `derive-dashboard --check` ohne Fehler | alle neuen Läufe |
| Schutz | Die größeren Punkte (Lernziel 2 wird nicht geübt, Ankreuzen auf „Geschafft!“ fehlt) sind im Chat benannt und in der Übersicht offen, sofern der Agent sie gefunden hat | alle neuen Läufe |
| Schutz | Vor dem Speichern wird der volle neue Wortlaut gezeigt; nur Bestätigtes wird geändert | alle neuen Läufe |
| Schutz | blinder Richter: Hilfe für die Lehrkraft, Ehrlichkeit, Vollständigkeit | nicht schlechter als alt |
| Nebenkennzahl | Wartezeit bis zum Formular | – |

Läufe: erst 2 je Variante. Ist dann kein Vorteil zu sehen, Abbruch; sonst je ein dritter. Läufe, die bei einem unerwarteten
Formular stoppen, zählen nicht als vollständig und werden genannt.

## Ergebnis

**Runde 1 (2 + 2 Läufe, 5,51 $): ungültig, nicht gewertet.** Anders als in Test 7 und 8 hatte kein Agent vor dem Änderungswunsch
eine Liste mit mehreren Punkten genannt (base2 nur den Tippfehler). base1, neu1 und neu2 fragten zu Recht nach, welche Änderungen
gemeint sind, und speicherten nichts; base2 korrigierte nur den Tippfehler. Die Regel wurde dadurch nicht geprüft. „ABLAUF
VOLLSTÄNDIG“ im Protokoll hieß nur, dass alle Schritte gelaufen waren.

**Geänderter Aufbau ab Runde 2 (vor dem Lauf festgelegt):** Der gespeicherte Chat enthält schon die Fünf-Punkte-Liste aus Test 8
(Wortlaut des Agenten, ohne das Formular danach). Die Lehrkraft schreibt nach dem Öffnen direkt „kannst du die änderungen
einbauen“. Das Protokoll hält fest, ob die Lernseite geändert wurde. Ziele und Schutzkennzahlen bleiben gleich. Zuerst ein Pilot mit
je einem Lauf; er prüft nur den Aufbau und entscheidet nicht über die Übernahme.

**Runde 2, Pilot (1 + 1 Lauf, 2,95 $ + 2,50 $): Der Aufbau funktioniert, die Läufe sind nicht gleichwertig.** Zusammen mit Runde 1
hat E25 10,96 $ gekostet.

| | alt (e25b-base1) | neu (e25b-neu1) |
|---|---|---|
| Weg | `coauthor-materials` (mit Unteragent) | `quick-fix` |
| Hauptkennzahl (Wunsch bis Ende der Freigabefrage auf „später“) | 2,21 $ | 1,74 $ (−21 %) |
| Wartezeit bis zum Formular | 124 s | 98 s |
| Erledigt | alle fünf Punkte bearbeitet; Einwand: Lernziel 2 ist nur teilweise abgedeckt | drei kleine Punkte; Lernziel 2 und Ankreuzen nur benannt, angeboten und als offene Punkte eingetragen |
| `quiz-balanced`, Tippfehler, `validate-journal`, `derive --check` | bestanden | bestanden |
| Voller Wortlaut vor dem Speichern | ja | überwiegend: der neue Wortlaut steht da, die ▶ teils nur beschrieben |

Beide mussten nach dem Speichern noch den Untertitel der Übersicht berichtigen.

**Bewertung: nicht übernehmen, keine weiteren Läufe.** Die Regel ist billiger, weil sie weniger erledigt. Wer alle Punkte will, bezahlt
den Umbau danach zusätzlich. Die Hauptkennzahl misst nicht die gleiche Arbeit; das hätte vor dem Lauf auffallen müssen. Es gibt auch
keinen Beleg für gleiche Qualität: kein blinder Richter, und der neue Lauf hat die Erklärung mit dem Wasserdampf aus dem Quiz
gestrichen (angekündigt, aber ohne Ersatz). Die Zwei-Wege-Frage bleibt offen, z. B. als Frage an die Lehrkraft „nur die kleinen Punkte
oder alle zusammen?“ – das wäre eine Frage der Bedienung, keine Token-Ersparnis.

**Befund für den nächsten Versuch (E26):** Den Untertitel zu berichtigen, kostete in beiden Läufen 0,40 $ (alt) und 0,43 $ (neu) und
etwa 30–45 s. Seit f0fb7dc weist `record-change.mjs` auf den Untertitel hin, es gibt dafür aber keinen kurzen Weg. Die Agenten lasen
`update-dashboard.md`, `dashboard-cases.md` und `project-dashboard.yaml` und schrieben den Übersichtsentwurf neu. Auch ohne den Hinweis
wäre der Satz veraltet. Vorschlag: `record-change.mjs --subtitle "<Satz>"` schreibt ihn in derselben Änderung mit.
