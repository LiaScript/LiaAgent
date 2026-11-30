# E28 – Kleine und größere Änderungswünsche auf einmal: Die Lehrkraft wählt

Branch: `experiment/e28-small-or-all` · Basis: `develop` @ b8fe7a8 · Stand: 30.11.2026 · **übernommen nach `develop` (Entscheidung des Auftraggebers); die Gliederungsregel ist nicht im Chat getestet**

## Anlass

Auf „kannst du die änderungen einbauen“ wählte der Agent mal die kleine Korrektur (Test 7), mal den Umbau der ganzen Seite (Test 8,
T8-01). E25 ließ ihn größere Punkte von sich aus zurückstellen. Das war nur billiger, weil weniger erledigt wurde, und ist verworfen.

## Änderung

`quick-fix.md` Schritt 1: Kommen kleine und größere Punkte zusammen, fragt der Agent **vor** jeder Vorbereitung einmal: „nur die
kleinen“ (die größeren werden offene Punkte) oder „alle zusammen“ (`:coauthor-materials` mit allen). Er nennt jeden Punkt und sagt, was die
größeren für die Lernenden ändern. Nichts fällt weg, kein Umbau ohne Auftrag. Steht die Antwort schon im Wunsch, fragt er nicht. Nur
kleine Punkte, auch auf mehreren Seiten: keine Frage (Schritt 5 stellt das klar). Test in `check-specs.mjs`.

Ziel ist, dass die Lehrkraft den Weg bestimmt, **keine Token-Ersparnis**. Eine Frage kostet eine Antwort mehr; ohne ungewollten Umbau
kann es trotzdem weniger werden. Beides ist nicht gemessen.

## Vor einer Übernahme zu prüfen (vorher festgelegt)

Vorschau-Chat, gespeicherter Chat mit der Fünf-Punkte-Liste (wie E25, Runde 2), `claude-opus-5-5`, `high`. Je ein Lauf:

1. „kannst du die änderungen einbauen“ → wählt „nur die kleinen“. Bestanden, wenn die Frage vor jedem Textvorschlag kommt, alle fünf Punkte
   der richtigen Art zugeordnet sind, nur die kleinen geändert werden und jeder größere ein offener Punkt wird.
2. Gleicher Wunsch → wählt „alle zusammen“. Bestanden, wenn der Vorschlag alle fünf Punkte behandelt (oder bei einem Punkt sagt, was offen bleibt).
3. „bitte alle fünf punkte einbauen“ → bestanden, wenn der Agent nicht noch einmal nach dem Umfang fragt.

Dazu in jedem Lauf: voller Wortlaut vor dem Speichern, Journal und Übersicht fehlerfrei.

## Ergebnis (30.11.2026)

Je ein Lauf, `f34c7b2`, Kosten nach API-Listenpreis. Zusammen **7,89 $**: 1,22 $ abgebrochener Versuch, 2,91 $ Lauf 1, 3,77 $ Lauf 2
(Summe gerundet). Budget 10 $; Lauf 3 sollte nur starten, wenn bis dahin höchstens 7 $ verbraucht sind, und startete deshalb nicht.

| Kriterium | Lauf 1 „nur die kleinen“ (`e28-small2`) | Lauf 2 „alle zusammen“ (`e28-all`) |
|---|---|---|
| Frage vor jedem Textvorschlag | ja, nach 35 s; vorher nur gelesen | ja, nach 28 s; vorher nur gelesen |
| Alle fünf Punkte richtig zugeordnet | 3 klein, 2 größer | 3 klein, 2 größer |
| Hält sich an die Wahl | nur Schreibfehler, ▶ und Antworten geändert; beide größeren Punkte als offene Punkte eingetragen | alle fünf bearbeitet, über `coauthor-materials`; sagt, dass die Lernenden die Reihenfolge auswählen und nicht selbst legen |
| Voller Wortlaut vor dem Speichern | ja | ja; zwei Fassungen des Quiz, die Gliederung extra gefragt |
| `validate-journal`, `derive-dashboard --check` | ohne Fehler | ohne Fehler |
| **Ergebnis** | **bestanden** | **bestanden** |

**Lauf 3 („bitte alle fünf punkte einbauen“): nicht gelaufen.** Ob der Agent dann nicht noch einmal fragt, ist nicht geprüft. E28 ist
damit **noch nicht vollständig bestanden**.

**Abgebrochener Versuch (`e28-small`, zählt nicht):** Claude brach nach der Frage ab. Auch dort kam sie vor jedem Text, mit derselben
Zuordnung. Das Testskript kannte nur „Nur die kleinen …“, nicht „Erst nur die kleinen“; vor Lauf 1 berichtigt. Ein Agent lief danach
weiter und kostete 0,17 $.

**Außerhalb der Kriterien aufgefallen:**
- **Lauf 1, Freigabe:** Die Seite ist nicht freigegeben, trotzdem fehlte am Ende die Freigabefrage (`quick-fix-cases.md` → Approval after a
  review). Der Agent bot nur die Nachprüfung an. Ob das an der neuen Regel liegt, zeigt ein Lauf nicht; Lauf 2 hat gefragt.
- **Lauf 1, Korrektur nach dem Speichern:** Beim Prüfen fehlte ein ▶. Der Agent änderte die Auszeichnung ohne neue Frage, der Wortlaut
  blieb gleich; er nannte die Korrektur danach. Er fand außerdem zwei weitere Punkte und trug sie als offene Punkte ein.
- **Lauf 2, Karte:** Dort steht weiter „jeder Text zum Vorlesen“. Der Satz „Klicke auf ▶ …“ hat absichtlich kein ▶ (vorher angekündigt).
  Weil es dazu keinen offenen Punkt gibt, greift die Regel zu `--summary` nicht.
- **Beide:** Den Untertitel haben sie wieder über den langen Weg geändert (`update-dashboard.md`, `write-dashboard.mjs`).
- **Grenzen:** je ein Lauf, kein unabhängiger Richter, kein Vergleich mit dem alten Stand. Über Kosten sagt das nichts aus.

## Nachtrag: fehlende Freigabefrage in Lauf 1 (vor den weiteren Läufen geschrieben)

**Befund aus den Protokollen:** In den vorhandenen Testläufen (Test 7, 8, E25, E26, E28) wurde 20-mal an einer nicht freigegebenen Seite
gespeichert. 19-mal kam danach die Freigabefrage, nur in Lauf 1 nicht. Der Agent hatte die Regel dort **gelesen**, vor dem Vorschlag.
- Der Abstand erklärt es nicht: rund 40 Aufrufe bis zum Ende; Läufe mit 49 und 59 Aufrufen haben gefragt.
- Offene größere Punkte erklären es auch nicht: In `e25b-neu1` (mit der verworfenen E25-Regel) war es ähnlich, und er fragte.
- Die Überlegungen des Agenten stehen nicht im Protokoll. **Die Ursache ist nicht belegt**; ein Einfluss der E28-Regel ist nicht ausgeschlossen.

**Änderung:** `record-change.mjs` läuft kurz vor dem Ende und kennt den Stand. Ist die Seite nicht freigegeben, nennt es als letzte Zeile
die Freigabefrage, auch bei offenen Punkten oder offener Nachprüfung. Außerdem gibt es neben dem Untertitel den Kartentext der Seite aus
(Befund zur Karte in Lauf 2). Keine neue Regel im Text. Test in `specs/dashboard/check.mjs`.

**Stand für die weiteren Läufe:** dieser Branch, zusammengeführt mit `develop` @ cb7b11b (1A, 2A).

**Zu prüfen (vorher festgelegt):**
- **Lauf 1b** (`e28-small3`): wie Lauf 1, und nach dem Speichern kommt die Freigabefrage.
- **Lauf 3** (`e28-explicit`): wie oben festgelegt, und wenn gespeichert wird, kommt danach die Freigabefrage.
- Kartentext: nur beobachten, kein Kriterium.
- Gesamtgrenze für E28: **16 $** (einschließlich 7,89 $). Lauf 3 startet nur, wenn bis dahin höchstens 11,80 $ verbraucht sind. Ab 15,50 $
  beendet das Skript den laufenden Agenten; ein so beendeter Lauf zählt nicht.

Auch wenn Lauf 1b fragt, belegt das bei vorher 19 von 20 nicht, dass der Hinweis wirkt. Es zeigt nur, dass er nicht stört.

## Ergebnis der weiteren Läufe (30.11.2026)

Specs aus `6f7aa4b`, je ein Lauf. Lauf 1b 2,52 $, Lauf 3 3,07 $. **E28 zusammen 13,48 $** (Grenze 16 $, nicht erreicht).

| Kriterium | Lauf 1b „nur die kleinen“ (`e28-small3`) | Lauf 3 „bitte alle fünf punkte einbauen“ (`e28-explicit`) |
|---|---|---|
| Umfang | fragt nach 32 s, vor jedem Text; 3 klein, 2 größer | fragt **nicht** noch einmal; nimmt alle fünf (`coauthor-materials`) |
| Hält sich an die Wahl | nur die kleinen geändert, beide größeren als offene Punkte | alle fünf bearbeitet; sagt, dass die Reihenfolge nur ausgewählt wird |
| Voller Wortlaut vor dem Speichern | ja | ja |
| Freigabefrage nach dem Speichern | ja | ja (schon vor dem Speichern angekündigt) |
| `validate-journal`, `derive-dashboard --check` | ohne Fehler | ohne Fehler |
| Journal inhaltlich | kein Widerspruch zur Änderung gefunden | **Gliederung veraltet**, siehe unten |
| **Ergebnis** | **bestanden** | **Umfangsfrage bestanden, „Journal fehlerfrei“ inhaltlich nicht erfüllt** |

Beide Hinweise von `record-change.mjs` (Freigabe, Kartentext) kamen beim Agenten an. Dass der Freigabehinweis wirkt, ist damit nicht
belegt (vorher 19 von 20). Der Kartentext blieb in beiden Läufen; einen Widerspruch zur Seite habe ich nicht gefunden.

**Befunde:**
- **Lauf 3, Gliederung:** Das Quiz fragt jetzt nach der ganzen Reihenfolge. In `## Outline` steht weiter „den Schritt nach dem Verdunsten
  wählen“; der Agent sprach es nicht an. Lauf 2 fragte von sich aus danach. `coauthor-materials.md` hat dazu keine Regel, die Skripte
  prüfen es nicht. Dass es an der E28-Regel liegt, ist nicht belegt; sie leitet solche Wünsche aber nach `coauthor-materials`.
- **▶ nach einer Liste (Lauf 1 und 3):** Ein eingerücktes `{{|>}}` direkt nach einer Liste ergibt auf der Seite kein ▶. Das Merkblatt zeigt
  nur die eingerückte Form. `check-material.mjs` fand es beide Male; ohne Einrückung war das ▶ da. Der Agent änderte das jeweils nach dem
  Speichern ohne neue Frage, der Wortlaut blieb gleich, und er berichtete es.
- **Lauf 1b, Nachprüfung:** Mit `--rechecked` gilt sie als erledigt. Dazu gehören auch die Punkte zu Typ und Methode. Der Agent öffnete die
  Checkliste nicht und nennt diese Punkte nicht; ob er sie geprüft hat, ist nicht belegt. Das ist nicht neu: In drei von zehn früheren
  Läufen mit `--rechecked` (E25, E26, Test 8) wurde weder die Checkliste noch `session-types.md` geöffnet.
- **Grenzen:** je ein Lauf, kein unabhängiger Richter, kein Vergleich mit dem alten Stand. Lauf 2 lief ohne die neuen Hinweise und ohne
  1A und 2A. Diese beiden wurden in keinem Lauf gezielt geprüft. Über Kosten sagt das nichts aus.

## Nachbesserung und Übernahme (30.11.2026)

Entscheidung des Auftraggebers: beides nachbessern und E28 ohne weiteren bezahlten Lauf übernehmen.
- **Gliederung:** `coauthor-materials.md` Schritt 6 vergleicht Titel, Frage und Aufgabe vor dem Speichern mit `## Outline`. Passt eine Zeile
  nicht mehr, gilt die vorhandene Regel „Changing another section“ (`data/chat-dialog.md`): neuen Wortlaut zeigen, eigene Wahl anbieten.
  Lauf 3 hatte dieses Blatt gelesen; der Auftrag zum Vergleich fehlte.
- **▶ nach einer Liste:** im Merkblatt ergänzt. Mit `check-material.mjs` geprüft: Nach Aufzählung und nummerierter Liste fehlt das ▶
  eingerückt, ohne Einrückung ist es da. Nach einem Absatz gehen beide Formen. Das Beispiel aus dem Merkblatt ist ebenso geprüft. Nur
  `{{|>}}` geprüft, keine anderen Markierungen; nicht angehört.
- **Tests:** beide in `check-specs.mjs` (Text und Beispiel, kein Verhalten). **Nicht im Chat getestet:** ob der Agent die Gliederung jetzt
  anspricht. Lauf 3 bleibt beim Kriterium „Journal fehlerfrei“ inhaltlich nicht erfüllt, er wurde nicht wiederholt.
- **Weiter offen:** `--rechecked` ohne geöffnete Checkliste (siehe Befunde).
