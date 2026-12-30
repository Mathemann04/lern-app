import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Grundsätze des Gestaltens“ (M15 Schritt 7)
konTopicSuite({
  course: 'kon-grundsaetze',
  minCards: 10,
  minQuestions: 16,
  forbidden: [
    /Montagegerecht heißt, dass ein Teil große Kräfte aushält/i,
    /Wenn die Funktion stimmt, ist ein Teil immer gut/i,
    /erfüllt alle Anforderungen gleich gut/i,
    /Konstruktion hat kaum Einfluss auf die Kosten/i,
    /wenn die Zeichnung fertig ist/i,
    /aus dem Aufwand plus Gewinn/i,
    /vor allem bei Einzelstücken/i,
    /Toleranz soll so eng wie möglich/i,
    /auf ganzer Länge geschliffen werden/i,
    /Rauheit hängt nicht vom Verfahren ab/i,
    /hält fester als ein rundes Loch/i,
    /am besten vor dem Vergüten/i,
    /Nachhaltig gestalten heißt leicht bauen/i,
    /neu zu befüllen ist Recyceln/i,
    /Verbrennen ist besser als Recyceln/i,
    /Deponieren ist besser als Verbrennen/i,
    /Recyceln ist die beste Lösung/i,
    /stören beim Recyceln nicht/i,
    /beim Sortieren an der Farbe/i,
    /immer besser als eine Reparatur/i,
    /zählt nur die Herstellung/i,
  ],
})
