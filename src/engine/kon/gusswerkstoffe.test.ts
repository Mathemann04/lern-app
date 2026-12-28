import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 1b); nachgerechnet wird in gussRechnung.test.ts
konTopicSuite({
  course: 'kon-gusswerkstoffe',
  minCards: 8,
  forbidden: [
    /Lamellengraphit hält Stöße/i,
    /Stahlguss dämpft Schwingungen besser/i,
    /Gusseisen lässt sich so gut schweißen/i,
    /Heißere Schmelze fließt weniger weit/i,
    /breitem Erstarrungsbereich fließen am weitesten/i,
    /Metall dehnt sich beim Erstarren aus/i,
    /Lunker entstehen dort, wo die Wand am dünnsten/i,
    /Lunker ist eine runde Blase/i,
    /Festes Metall nimmt mehr Gas auf/i,
  ],
})
