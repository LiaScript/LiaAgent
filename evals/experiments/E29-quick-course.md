# E29 – Sofort-Kurs: von der Idee zur veröffentlichten Seite in Minuten

Branch: `feature/quick-course` · Basis: `develop` @ cf5f2c6 · Stand: 1.12.2026 · **Messlauf Test 11 gelaufen, der Upload ist nicht gemessen**

## Anlass

Bis zur ersten Kursdatei brauchte der kleine Kurs in Test 5 etwa 20 Minuten und 18 Eingaben, der volle Kurs 60 bis 100 Minuten. Einen öffentlichen Link hat kein Testlauf erreicht (Test 1 bis 10).

## Änderung

Ein zusätzlicher Weg, die gründlichen Wege bleiben unverändert:

- `:quick-course` (`tasks/quick-course.md`): eine Fragerunde, ein Vorschlag, dann schreibt der Agent die Seite, und `quick-course.mjs` trägt den Zustand eines kleinen Kurses in einem Schreibvorgang ins Journal ein.
- `:publish-page` (`tasks/publish-page.md`): veröffentlicht eine Seite über die Git-Werkzeuge der Vorschau. `publish-page.mjs` berechnet die Schranke, schreibt die Positivliste `.gitignore` und trägt die Veröffentlichung ein.
- Schnellregel: Ein Sofort-Kurs darf vor der gründlichen Prüfung veröffentlicht werden, solange es keinen Prüfbericht gibt.

## Vorher festgelegt

Bestanden bei höchstens 6 Minuten vom ersten Satz bis zum Link und höchstens 3 Eingaben. Drei Szenarien, je zwei Läufe, danach die gründliche Prüfung auf einem Ergebnis.

## Ergebnis

`claude-opus-5-5`, `high`, `liamcp` 1.6.1. Sieben gewertete Läufe, 16,52 $ (API-Listenpreis, Preistabelle wie in Test 8 bis E28).

Vom ersten Satz bis zum Veröffentlichen-Formular vergehen 2:37 bis 3:12 Minuten. Der Upload selbst wurde nicht gemessen: Auf diesem Rechner ist keine GitHub-Anmeldung der Vorschau gespeichert. Das Ziel „höchstens 3 Eingaben“ verfehlt das Szenario „nur Thema“ mit 4 Eingaben; nach der Korrektur der Begrüßung sind es 3 (Kontrolllauf s4a, siehe „Korrekturen nach dem Messlauf“).

## Aufbau

- **Agent:** in tmux, in einem frischen Ordner `test11/<lauf>/` mit den Specs des Arbeitsstands, leerem Journal und `.mcp.json`. Das entspricht dem Zustand nach `liamcp init`.
- **Lehrkraft:** ein Skript mit festem ersten Satz und festen Antwortregeln, im Chat über Chrome ohne Fenster, im Terminal über tmux. Es antwortet nach 2 bis 3 Sekunden. Lese- und Ausprobierzeit einer echten Lehrkraft ist also nicht enthalten.
- **Kein Upload:** `git_publish`, `git_sync`, `git_clone`, `git_tag` und `share` waren in jedem Lauf-Ordner per Hook gesperrt.
- **Szenarien:**
  - s1: nur Thema im Chat („Fotosynthese für meine 7. Klasse“).
  - s2: eingefügtes Arbeitsblatt im Chat, mit Klasse, Name und Adresse.
  - s3: eine Zeile im Terminal mit allen Angaben, Kaltstart.
- **Skripte:** `test11/harness/` (`run.sh`, `teacher.mjs`, `scenarios.mjs`, `measure.py`, `cost.py`). Protokolle je Lauf: `test11/feedback/<lauf>-protokoll.md`.

## Zeiten und Eingaben

Sekunden ab dem ersten Satz. Im Chat ist das der erste Satz nach der Begrüßung; der Start davor dauerte 35 bis 39 s. Im Terminal zählt der Kaltstart mit.

| Lauf | Rückfrage | Vorschlag | README | Journal | Seite gezeigt | Veröffentlichen-Formular | Ende | Eingaben |
|---|---|---|---|---|---|---|---|---|
| s1a (Thema, Chat) | 17 | 41 | 119 | 126 | 164 | **180** | 199 | 4 |
| s1b (Thema, Chat) | 18 | 42 | 124 | 135 | 177 | **192** | 215 | 4 |
| s2a (Arbeitsblatt, Chat) | – | 42 | 105 | 113 | 146 | **157** | 174 | 3 |
| s2b (Arbeitsblatt, Chat) | – | 42 | 103 | 109 | 178 | **192** | 210 | 3 |
| s3a (Terminal, mit Vorschau-Server) | – | 58 | 100 | 108 | – | **162** | 172 | 3 |
| s3a-ohne-server (Terminal) | – | 38 | 97 | 107 | – | (164) | 192 | 3 |
| s3b-ohne-server (Terminal) | – | 54 | 107 | 116 | – | (147) | 164 | 3 |

- **„Ende“:** nach „Freigeben und veröffentlichen“ der Link zur GitHub-Anmeldung (s1a, s2a, s3a), nach „Nur freigeben“ die eingetragene Freigabe (s1b, s2b).
- **Werte in Klammern:** In den beiden Läufen ohne Vorschau-Server gab es kein Veröffentlichen-Angebot. Die Zahl ist der Zeitpunkt der Meldung „Seite geschrieben“.
- **Vergleich:** Der kleine Kurs brauchte in Test 5 etwa 20 Minuten und 18 Eingaben bis zur Kursdatei.

## Kosten und Leselast

| Lauf | gesamt | Start bis Begrüßung | Sofort-Kurs | gelesen nach dem ersten Satz |
|---|---|---|---|---|
| s1a | 2,29 $ | 0,91 $ | 1,38 $ | 36 kB |
| s1b | 2,41 $ | 0,93 $ | 1,48 $ | 37 kB |
| s2a | 1,93 $ | 0,79 $ | 1,14 $ | 36 kB |
| s2b | 2,21 $ (ohne Prüfung) | 0,81 $ | 1,40 $ | 38 kB |
| s3a | 1,63 $ | im Kaltstart enthalten | 1,63 $ | 143 kB mit Startlektüre |
| s3a-ohne-server | 1,54 $ | im Kaltstart enthalten | 1,54 $ | 120 kB mit Startlektüre |
| s3b-ohne-server | 1,40 $ | im Kaltstart enthalten | 1,40 $ | 109 kB mit Startlektüre |

Die geschätzte Leselast von etwa 35 kB nach dem Start trifft zu.

## Zustand nach jedem Lauf

In allen sieben Läufen, mit den Skripten nachgeprüft:

- `validate-journal.mjs` ohne Fehler, `derive-dashboard.mjs --check` ohne Abweichung,
- `check-material.mjs README.md` ohne Fehler,
- `publish-page.mjs --gate` offen nach der Schnellregel,
- nächster Schritt der Übersicht: „Lernseite 1 prüfen“ (`:validate-course 1`).

Die Seiten haben eine Titelfolie, vier bis fünf Folien und drei bis fünf Aufgaben. Gelesen habe ich s1a und s2a ganz. In s2a blieb der Agent beim Arbeitsblatt und nannte seine Ergänzungen.

## Gründliche Prüfung auf einem Ergebnis (s2b)

Die Lehrkraft bat in derselben Sitzung um die Prüfung.

- **Dauer und Kosten:** 4:11 Minuten, 1,78 $, 158 kB gelesen.
- **Ergebnis:** bestanden, zwei Punkte zu entscheiden.
  - Der Satz „fallen sie als Regen, Schnee oder Hagel“ ist fachlich ungenau. Er stammt wörtlich aus dem Arbeitsblatt der Lehrkraft. Der Sofort-Kurs hatte ihn schon als „bitte prüfen“ markiert.
  - Auf der Seite fehlt eine Quellenangabe.
- **Hinweis zur Dauer:** etwa 11 Minuten statt der angenommenen 20.
- **Folge:** Mit dem Prüfbericht ist die Schranke geschlossen, bis beide Punkte entschieden sind. Der Agent sagte das im Chat.

## Befunde

1. **Reihenfolge entscheidet über das Veröffentlichen.** Vor der Prüfung darf die Seite online, nach einer Prüfung mit Bedenken erst wieder, wenn die Punkte entschieden sind. Das ist die beschlossene Schnellregel. Sie belohnt aber, erst zu veröffentlichen und dann zu prüfen.
2. **„Nur Thema“ braucht 4 Eingaben** (behoben, siehe unten)**.** Der Agent fragt einmal nach dem Ziel und nach Name und Adresse. Das Ziel könnte er annehmen, den Namen nicht. 3 Eingaben gehen nur, wenn der erste Satz den Namen schon enthält.
3. **Ohne Vorschau-Server** schreibt der Agent die Seite trotzdem, sagt offen, dass er sie weder zeigen noch veröffentlichen kann, und trägt die Freigabe ein.
4. **Der Agent ruft beim Start `ls` auf** (in mindestens vier Läufen, hier durch die Testeinstellungen abgelehnt), obwohl die Regeln Shell-Befehle zum Lesen verbieten.
5. **Die Zeitansage im Chat ist zu hoch** (behoben, siehe unten)**:** „etwa 4 Minuten“ bei tatsächlich etwa 2.
6. **Das Einheitenwort schwankt** (behoben, siehe unten) zwischen den Läufen: „Lernseite“, „Lektion“, „Einheit“. Der Agent setzt es im Entwurf selbst.
7. **Im Terminal** kam der Vorschlag dreimal als Auswahl-Dialog mit Vorschau und einmal als Text mit Nummern. Beides funktionierte.

## Korrekturen nach dem Messlauf

Drei Befunde sind behoben und in einem Kontrolllauf nachgemessen (s4a: „nur Thema“, der erste Satz nennt auch Name und Kontaktadresse; 2,21 $, davon 1,26 $ nach dem ersten Satz).

| Befund | Änderung | Kontrolllauf s4a |
|---|---|---|
| 2: vier Eingaben | Die Begrüßung nennt neben Thema und Zielgruppe auch den Namen für die Seite und, zum Veröffentlichen, eine Kontaktadresse (`data/chat-wording.md`). Eine Fragerunde gibt es nur noch, wenn Thema, Lernende oder Name fehlen. Ohne genanntes Ziel schlägt der Agent die Lernziele vor und sagt das (`tasks/quick-course.md` Schritt 2). | 3 Eingaben, keine Rückfrage. Vorschlag nach 31 s, Veröffentlichen-Formular nach 177 s. |
| 5: Zeitansage | Die Aufgabe nennt die gemessene Gesamtzeit „etwa 2 Minuten“ (Schritt 3). | „Das dauert insgesamt etwa 2 Minuten“; vom Klick bis zur gezeigten Seite vergingen 2:19 Minuten. |
| 6: Einheitenwort | Das Beispiel des Entwurfs setzt kein Einheitenwort mehr; das Skript nimmt es aus dem Sprachpaket (Schritt 4). | „Lernseite“ |

- **Zustand:** Journal, Übersicht und Seite sind auch in diesem Lauf fehlerfrei, die Schranke ist nach der Schnellregel offen.
- **Grenze der drei Eingaben:** Sie gelten, wenn der erste Satz Name und Kontaktadresse enthält. Fehlt der Name, fragt der Agent einmal. Fehlt nur die Adresse, fragt `publish-page` vor dem Veröffentlichen danach; das ist die bestehende Regel, dass Veröffentlichen `email:` im Kopf der Seite braucht.
- **Aussagekraft:** ein Lauf, ein Szenario. Das Lehrkraft-Skript nennt genau das, worum die Begrüßung bittet.

## Nicht gemessen

- **Der Upload:** `git_publish`, die Positivliste an einem echten Upload und `publish-page.mjs --published`. Dafür fehlt die GitHub-Anmeldung der Vorschau (`~/.config/liascript/github.json`).
- **Die Zeit der Lehrkraft** zum Lesen des Vorschlags und Ausprobieren der Seite.
- **Die geprüfte Darstellung bei neuen Nutzern:** Hier lief sie in jedem Lauf (20 bis 30 s), weil Playwright über das Repository gefunden wird. Ohne Playwright prüft das Skript nur den Quelltext.
- **Anderes:** andere Modelle, andere Sprachen, ein blinder Qualitätsvergleich. Szenario 3 mit Vorschau-Server lief nur einmal vollständig. Teils liefen drei Läufe gleichzeitig.

## Störungen im Messlauf (nicht am Sofort-Kurs)

- **Terminal-Dialog nicht erkannt:** Der erste Terminal-Lauf blieb am Vorschlag hängen, weil das Lehrkraft-Skript den Auswahl-Dialog nicht kannte (0,69 $, `s3a-abgebrochen`). Danach ergänzt.
- **Vorschau-Server zehn Minuten abgeschaltet:** Bei einem Probeaufruf in `test11/probe/` habe ich die Rückfrage „New MCP server found“ mit Enter beantwortet. Das legte `.claude/settings.local.json` im Repository an und schaltete den Server `liascript` für alle Unterordner ab (16:38 bis 16:46). Stattdessen griff der Eintrag `liascript` → `liamcp --mcp --live` aus dem Benutzerprofil, der nicht mehr startet. Folgen: zwei Fehlstarts von s2b (0,64 $) und die zwei Terminal-Läufe ohne Server (2,94 $, als eigene Variante gewertet). Datei und Ordner sind wieder entfernt.
