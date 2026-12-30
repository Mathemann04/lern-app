import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Gestaltung von Umformteilen“, Teil Biegeteile (M15 Schritt 5); nachgerechnet wird in umformteileRechnung.test.ts
konTopicSuite({
  course: 'kon-umformteile',
  minCards: 4,
  minQuestions: 10,
  forbidden: [
    /darf direkt neben der Biegekante liegen/i,
    /zählt bis zu seiner Mitte/i,
    /so kurz sein, wie man will/i,
    /beliebig niedrig sein/i,
    /genau dort, wo das Blech schmaler wird/i,
    /unter jedem Winkel auf die Biegekante/i,
    /darf am Ende spitz auslaufen/i,
    /gibt das Blech in der Ecke von selbst nach/i,
    /überall genau gleich breit/i,
    /drehen, wie es gerade passt/i,
    /innen ganz scharf sein/i,
    /Biegungen kosten nichts/i,
    /jeder Bogen seinen eigenen Radius/i,
    /nur Platz bis zu seinem Zielwinkel/i,
    /mit engeren Toleranzen aus/i,
    /richtet man danach von Hand/i,
  ],
})
