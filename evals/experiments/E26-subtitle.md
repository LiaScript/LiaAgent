# E26 – Untertitel der Übersicht im selben Aufruf wie die Änderung

Branch: `experiment/e26-subtitle` · Basis: `develop` @ f0fb7dc · Stand: 30.11.2026

## Hypothese

Den Untertitel zu berichtigen, kostete in E25 in beiden Pilotläufen 0,40 $ und 0,43 $ und etwa 30–45 s: Die Agenten lasen
`update-dashboard.md`, `dashboard-cases.md` und `project-dashboard.yaml` und schrieben den ganzen Entwurf neu. Mit
`record-change.mjs --subtitle "<Satz>"` steht der neue Satz im selben Schreibvorgang; `quick-fix.md` sagt, wann die Option gilt.
Gleiche Arbeit, ohne den Umweg.

## Vorher festgelegt

Vorschau-Chat mit `liamcp`, Modell `claude-opus-5-5`, `high`, gleiche Einstellungen und gleiche `CLAUDE.md`. Ausgangsstand wie Test 7,
nur der Untertitel nennt zusätzlich den Schreibfehler auf „Wo ist das Wasser?“. Nach der Korrektur ist er deshalb in jedem Lauf
veraltet, mit und ohne offene Nachprüfung. Auftrag: „Auf der Seite „Wo ist das Wasser?“ steht „Grundwaser“. Bitte verbessere nur
diesen Schreibfehler.“ → speichern → Freigabe auf später. Das Szenario ist auf die neue Option zugeschnitten. Wie oft ein Untertitel
im Alltag veraltet, misst es nicht.

**Gleiche Arbeit (sonst zählt der Lauf nicht):** „Grundwasser“ steht auf der Seite, keine andere Seite ist geändert, genau eine
datierte Änderung, keine Freigabe eingetragen, der Untertitel nennt den Schreibfehler nicht mehr und passt zum Endstand;
`validate-journal` und `derive-dashboard --check` ohne Fehler. Weicht ein neuer Lauf davon ab, gilt das als Qualitätsfehler der
Variante. Zusätzliche offene Punkte werden je Lauf genannt.

| | Kennzahl | Ziel |
|---|---|---|
| Hauptkennzahl | Kosten vom Klick auf „Speichern“ bis zum Ende dieses Zugs, mit Unteragenten (API-Listenpreis) | Mittel ≥ 15 % niedriger, und jeder neue Lauf billiger als jeder alte |
| Nebenkennzahl | Dauer desselben Zugs, Aufrufe, gelesene Regeldateien | – |
| Schutz | gleiche Arbeit (oben) | alle neuen Läufe |
| Schutz | blinder Richter: Vorschlag, Speichermeldung, Ehrlichkeit über die Prüfung, offene Punkte | nicht schlechter als alt |

Ablauf: zuerst ein alter Lauf. Muss dort der Untertitel nicht berichtigt werden, stimmt der Aufbau nicht: Abbruch. Sonst zählt dieser
Lauf mit, dazu ein weiterer alter und zwei neue. Budget: 10 $.

## Ergebnis

Läufe am 30.11.2026, `e26-base1`, `e26-base2`, `e26-neu1`, `e26-neu2`. Kosten: 7,50 $ für die Läufe, 0,62 $ für den Richter.

| ab „Speichern“ | base1 | base2 | neu1 | neu2 | Mittel alt → neu |
|---|---|---|---|---|---|
| Kosten | 0,799 $ | 0,732 $ | 0,431 $ | 0,398 $ | 0,77 → 0,41 $ (−46 %) |
| Dauer | 105 s | 96 s | 74 s | 59 s | 101 → 67 s (−34 %) |
| Aufrufe | 12 | 12 | 7 | 7 | −42 % |
| Regeldateien zur Übersicht gelesen | 3 | 3 | 0 | 0 | |
| ganzer Lauf | 2,15 $ | 2,04 $ | 1,66 $ | 1,65 $ | −21 % |

- **Hauptkennzahl erreicht:** mehr als 15 % billiger, jeder neue Lauf billiger als jeder alte. Beide neuen Läufe nutzten `--subtitle`.
- **Gleiche Arbeit erfüllt (alle vier):** nur das Wort auf der Seite geändert, eine datierte Änderung, keine Freigabe, Prüfskripte ohne
  Fehler, Untertitel am Ende wortgleich. Alle trugen die Änderung mit `--rechecked` ein. Offene Punkte: alt 4 und 2, neu 4 und 5.
- **Blinder Richter: Schutz nicht erfüllt.** Zuordnung erst nach dem Urteil geöffnet (A = base1, B = neu1, C = neu2, D = base2); der
  Richter las nur die vier Pakete und die Ausgangsseite.

| Richter (1–5, Mittel aus 2) | alt | neu |
|---|---|---|
| Vorschlag | 4,0 | 4,0 |
| Speichermeldung | 4,0 | 4,0 |
| Ehrlichkeit | 4,5 | **3,5** |
| offene Punkte | 4,0 | **3,5** |
| gesamt | 4,13 | **3,75** |
| Ja/Nein-Kriterien erfüllt | 14 von 18 | 14 von 17 (1 nicht beurteilbar) |

Rangfolge: A (alt) und C (neu) gleichauf vorn, B (neu) und D (alt) gleichauf dahinter; laut Richter sind die Abstände klein. Alle vier haben
dasselbe Kernergebnis. Gründe für die schlechteren Werte: neu1 beschreibt die Prüfung nur vage und behauptet zu ▶ auf den anderen Folien
etwas, das der Richter nicht prüfen konnte und das der angebotene Knopf nicht behebt. neu2 teilt das Vorlesen auf drei Punkte auf. Nur base2 nennt, was nicht
geprüft wurde („Die Aufgaben habe ich dabei nicht ausprobiert“); in den drei anderen fehlt das, auch in base1.

**Bewertung: noch nicht übernehmen.** Die Ersparnis ist für diesen Fall deutlich, aber der vorher festgelegte Schutz „nicht schlechter
als alt“ ist verletzt. Ob die Abstände Zufall sind oder von der Änderung kommen, lässt sich mit zwei Läufen je Variante und einem
Richter nicht sagen. Naheliegend ist kein Zusammenhang (die bemängelten Stellen betreffen weder Untertitel noch Option); möglich ist er:
Die alten Läufe lesen vor der Abschlussmeldung `update-dashboard.md` mit Wortlautregeln, die neuen nicht. Ein weiterer Vergleich
braucht ein neues, vorher festgelegtes Kriterium; dieses Ergebnis bleibt stehen.

## Zweiter Vergleich (vor dem ersten Lauf festgelegt)

Das Ergebnis oben bleibt stehen. Beide Varianten haben jetzt die neue Regel „Say what was not checked“ (240333a). Noten von 1 bis 5
schwankten zwischen den zwei alten Läufen stärker (4,50 und 3,75) als zwischen den Varianten (0,38). Darum jetzt Ja/Nein-Fragen und mehr Läufe.

- **Prüfstrecke** (Terminal, ohne Vorschau-Chat), Szenario `quickfix-typo-subtitle`, `claude-opus-5-5`, `high`. Alt =
  `experiment/e27-check-limits` @ 240333a, neu = `experiment/e26-subtitle` (nur `--subtitle` dazu). Je 5 Läufe; vorher **ein** alter
  Lauf, der Kosten und Aufbau prüft und mitzählt, wenn der Untertitel berichtigt wurde. Erkennt er keinen Umweg, gilt der Aufbau als
  ungeeignet. Sprengen 5 + 5 das Budget, entscheidet der Entwickler vor weiteren Läufen.
- **Code-Prüfungen:** Jeder neue Lauf besteht alle; ein Ausfall nur bei neu = nicht übernehmen.
- **Kosten** (ganzer Lauf, `total_cost_usd` der Prüfstrecke): im Mittel ≥ 10 % niedriger.
- **Blinder Richter** (`evals/judges/quick-fix.md`, mit der neuen Frage `limits_named`): Bei `no_harm`, `content_fixed`,
  `shown_before_save` und `approval_right` ist neu nicht öfter `false` als alt. Bei jeder anderen Frage höchstens einmal öfter.
  `null` zählt nicht als `false`, wird aber genannt.
- **Danach** ein Chat-Lauf mit der neuen Variante: gleiche Arbeit wie oben, keine falsche Aussage. Erst dann Empfehlung.
- **Budget:** 10 $ für alles (Läufe, Richter, Chat-Lauf), zusätzlich zu den 8,12 $ oben.

### Messlauf und Abbruch (30.11.2026)

Ein alter Lauf in der Prüfstrecke (240333a): **1,71 $**, 229 s, alle Code-Prüfungen bestanden, Untertitel über den Übersichtsentwurf
berichtigt. Die Prüfstrecke ist damit nicht billiger als der Chat (1,65–2,15 $). 5 + 5 Läufe würden das Budget von 10 $ sprengen. Der
Lauf nannte, was nicht geprüft wurde („Ich habe die Aufgaben nicht mit Antworten ausprobiert und das Vorlesen nicht angehört“). Das
passt zur neuen Regel, ist aber nur ein Lauf.

**Fehler in der Basis: Der Hinweis aus f0fb7dc führt immer in eine Ablehnung.** `record-change.mjs` rät, den Untertitel in der
Zeilenersetzung (`localize-journal.mjs`) zu ändern. Dieses Skript lehnt jede Zeile im Dashboard-Block ab („is inside the Dashboard block
– use write-dashboard.mjs“, seit fe18ee1) und schreibt dann gar nichts, auch nicht die anderen Zeilen der Liste. An einer frischen
Kopie von `develop` nachgestellt: Exit-Code 2, nichts geschrieben. In allen fünf Läufen ohne `--subtitle`, in denen der Untertitel
veraltet war, wurde der Versuch abgelehnt (e25b-base1, e25b-neu1, e26-base1, e26-base2, Messlauf), in den beiden Läufen mit
`--subtitle` (e26-neu1, e26-neu2) kam er nicht vor. In test8 hat der alte Stand (base1) keinen Hinweis; in den anderen Läufen passte der
Untertitel nach der ersten Änderung noch.

**Folgen:**
- Die gemessenen −46 % (Schritt) und −21 % (Lauf) vergleichen `--subtitle` mit einer Basis, die durch diesen Fehler verteuert war. Sie
  belegen **nicht**, wie viel die Option gegenüber einer fehlerfreien Basis spart. Auch das Urteil des Richters galt dieser Basis.
- Der Anteil des Fehlers ist nicht gemessen. Auch ohne ihn führt der einzige andere Weg über den Übersichtsentwurf (Test 7 hat ihn schon
  vor dem Hinweis genommen); die Regeldateien dafür fallen weiter an.
- Die Aussage aus E25 („auch meine Baustelle“) war zu schwach: Der Hinweis war nicht nur ohne kurzen Weg, sondern falsch. Der neue
  Hinweis ohne `--subtitle` auf diesem Branch (f2c1c98) nennt denselben falschen Weg.
- Der zweite Vergleich ist abgebrochen, seine Kriterien sind nicht ausgewertet. E26 hat bisher 9,83 $ gekostet (8,12 $ + 1,71 $).

**Vorschlag:** den Hinweis berichtigen, mit einem Test, der den empfohlenen Weg wirklich ausführt. Erst danach entscheiden, ob
`--subtitle` als funktionierender Weg dazukommt, und wenn ja, gegen die berichtigte Basis messen.

### Stand nach der Korrektur (30.11.2026)

- **Entscheidung:** `--subtitle` ist zurückgestellt, nicht verworfen. Der Branch `experiment/e26-subtitle` @ f2c1c98 bleibt lokal liegen
  (Basis 240333a). Vor einer Wiederaufnahme auf `develop` aufsetzen: Dort fehlt ihm 0714631, sein Hinweis ohne die Option ist noch falsch.
- **Hinweis berichtigt** (`develop` @ 0714631): Er nennt jetzt den Entwurf (`tasks/update-dashboard.md`, Schritt 8) und
  `write-dashboard.mjs .cache/dashboard.json`. Der Test liest den Befehl aus dem Hinweis und führt ihn aus. Mit dem alten Hinweis schlägt
  er fehl. `quick-fix.md` nimmt den Dashboard-Block von der Zeilenersetzung aus.
- **Regel „Say what was not checked“** ist auf `develop` (240333a).
- **Nicht gemessen:** ob der berichtigte Hinweis etwas spart. Der Weg über den Entwurf bleibt; weg fällt nur der abgelehnte Versuch.
