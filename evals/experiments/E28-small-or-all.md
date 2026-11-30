# E28 – Kleine und größere Änderungswünsche auf einmal: Die Lehrkraft wählt

Branch: `experiment/e28-small-or-all` · Basis: `develop` @ b8fe7a8 · Stand: 30.11.2026 · **noch nicht im Chat getestet**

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
