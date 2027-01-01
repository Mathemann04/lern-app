---
paths:
  - "src/engine/mechExam/**"
  - "e2e/mechanik-klausur.spec.ts"
---

# Notizen: Klausurmodus Technische Mechanik 1 (M11 Schritt 4a)

Allgemeines zum Klausurmodus in `klausur.md`, Bauplan mit neun Aufgaben in docs/PLAN-M11.md („Klausurmodus“).

- **Aufbau:** `mechExam/index.ts` kennt die spielbaren Aufgaben (`MECH_EXAM_TASKS`, heute 3 und 4); `supportReactions.ts` baut
  Aufgabe 3 „Lagerreaktionen“ (10 Punkte), `multiPart.ts` Aufgabe 4 „Mehrteiliges Tragwerk“ (12 Punkte), `items.ts` die gemeinsamen
  Fragen. Katalog: `examBlocks` des Fachs in `ui/catalog.ts`; eine neue Aufgabe dort auf `ready: true` mit `practice` setzen
  (`catalog.test.ts` vergleicht Nummern und Punkte mit der Engine).
- **Die Aufgaben kommen aus der Tätigkeit** (`buildFrameTask`, `buildMehrteiligTask`, Stufe 4). `FrameTask` gibt dafür `ctx`, `equation`
  und `equationWrongs` heraus, `MehrteiligTask` `stages` und `equationWrongs`. Beim Ändern dort dürfen die Nummern der Tätigkeit
  nicht andere Aufgaben ergeben (Reihenfolge der Zufallszahlen behalten).
- **Folgefehler** (`valueItem`): Jeder Wert hängt an den Werten davor. Mit eigenen falschen Werten rechnet die Engine dieselbe
  Gleichung neu aus; das Ergebnis daraus zählt als richtig weitergerechnet, der wahre Wert zählt immer. Die Optionen enthalten
  dann beide. Eine falsch gewählte Momentengleichung wird mit ihren eigenen Gliedern weitergerechnet (`ownTerms`).
- **Eintippen** (`entriesOf`): gerundet wie in der Aufgabe verlangt oder auf 1 % genau; etwas weiter daneben zählt voll, aber
  mit Hinweis („Knapp daneben: Prüfe deine Rundung.“, `ExamEntries.close`; in der Probeklausur halbe Punkte wie überall). Richtig,
  aber nicht ausgerechnet gibt halbe Punkte (`exact`). Winkel zählen auch um 360° versetzt. Spätere Fragen
  rechnen mit der eingetippten Zahl weiter, auch wenn sie nur grob stimmt (`ExamEntries.keepsValue`); ist der eigene Wert fast gleich
  dem wahren, steht nur der eigene da, und beide zählen.
- **Nichts verraten:** Fragen, die die Unbekannten oder die Teile nennen, erscheinen erst, wenn das Freikörperbild gewählt ist
  (`Head.hide`); bis dahin steht nur der Titel da. In Aufgabe 4 verriete schon die Zahl der Fragen das Abzählen: Teile c und d zeigen
  bis dahin nur einen Satz (`ExamPart.hideItems`). Bei den Gelenkkräften nennt die Frage den Teil, an dem gerechnet wird; nur dort
  gehen Folgefehler auf. `Head.quick`: Wer nur eine Gleichung wählt, muss nicht erst „Auf Papier gelöst“
  tippen.
- **Bilder:** `ExamTask.statics` ist das Bild der Aufgabe, `resultStatics` das richtige Freikörperbild („Lösung im Bild“, erst nach der
  Abgabe), `ExamOption.statics` ein Freikörperbild als Antwort (dann eine Spalte). `ExamItem.wide`: lange Gleichungen auch am Laptop
  in einer Spalte, sonst werden sie zu klein. Gezeichnet mit `StaticsFigure`, nachgeladen wie in der Tätigkeit.
- **Wiederholung:** ganze Aufgaben unter 80 % der Punkte kommen am nächsten Tag mit neuen Zahlen (allgemein,
  `recordExamTaskReview`). Die kurzen Fragen für jeden Tag folgen in Schritt 4b.
- **Tests:** `mechExam.test.ts` prüft das Gleichgewicht unabhängig (Summen an allen Teilen), Folgefehler, Eintippen, dass nichts
  verraten wird, und die Abwechslung; `e2e/mechanik-klausur.spec.ts` spielt beide Aufgaben durch.
