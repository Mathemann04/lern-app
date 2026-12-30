import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Gestaltung von Schweißverbindungen“ (M15 Schritt 6); nachgerechnet wird in schweissteileRechnung.test.ts
konTopicSuite({
  course: 'kon-schweissteile',
  minCards: 9,
  minQuestions: 12,
  forbidden: [
    /viele Nähte treffen, hält/i,
    /dünnen Blech stellt man Rippen am besten genau gegenüber/i,
    /mit dem Brenner irgendwie heran/i,
    /ruhig in der Fläche liegen/i,
    /ohne Weiteres verschweißen/i,
    /ganz dicht zu/i,
    /biegt oder schweißt, macht keinen Unterschied/i,
    /am besten aus dem Vollen/i,
    /Absatz ist immer billiger/i,
    /genau doppelt so viel Schweißgut/i,
    /heißt auch gleich viel Schweißgut/i,
    /dicker die Naht, desto besser/i,
    /Kalt wölbt sich die Nahtseite nach außen/i,
    /heiß ist, bleibt das Teil gerade/i,
    /wieder so gerade wie vorher/i,
    /macht das Teil wellig/i,
    /egal, auf welcher Seite die Nähte liegen/i,
    /gegen Verzug in einem Zug durch/i,
    /für die Kosten egal/i,
    /für beide Ausführungen gilt, spricht/i,
    /hängt nicht von der Stückzahl ab/i,
    /schweißgerechte Gestalt sparen/i,
  ],
})
