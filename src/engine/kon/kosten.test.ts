import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2); nachgerechnet wird in kostenRechnung.test.ts
konTopicSuite({
  course: 'kon-kosten',
  minCards: 8,
  minQuestions: 12,
  // kleiner, größer, gleich: mehr Möglichkeiten gibt es nicht
  fewer: { richtung: 3 },
  forbidden: [
    /werden die Fixkosten im Jahr kleiner/i,
    /Kosten je Stück sind bei jeder Menge gleich/i,
    /desto höher ist ihre Abschreibung/i,
    /steckt bis zum letzten Jahr der volle Kaufpreis/i,
    /Kostengerade beginnt bei (null|\$0\$)/i,
    /Unter der Grenzstückzahl ist die Maschine mit den kleinen variablen Kosten billiger/i,
    /Ab der Grenzstückzahl macht der Betrieb Gewinn/i,
    /lohnt sich immer/i,
  ],
})
