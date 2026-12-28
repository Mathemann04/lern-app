import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Produktion und Verfahrenswahl“ (M15 Schritt 1b); nachgerechnet wird in produktionRechnung.test.ts
konTopicSuite({
  course: 'kon-produktion',
  minCards: 6,
  forbidden: [/im Lager liegt, verliert es an Wert/i, /Wert eines Teils wächst mit der Zeit/i, /Durchlaufzeit ist (nur )?die Zeit, in der[^.]*gearbeitet/i, /Transport zählt nicht zur Durchlaufzeit/i, /Höhe der Treppe zeigt die Durchlaufzeit/i, /Verfahren wählt man nur einmal/i],
})
