import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Additive Fertigungsverfahren“ (M15 Schritt 9); nachgerechnet wird in druckRechnung.test.ts
konTopicSuite({
  course: 'kon-additiv',
  minCards: 7,
  minQuestions: 10,
  quiet: [],
  forbidden: [
    /in jedem Pulverbett wird das Pulver geschmolzen/i,
    /steht das Teil immer in einem Becken/i,
    /immer um Materialextrusion/i,
    /alle 3D-Drucker schmelzen/i,
    /jedes Druckverfahren braucht Stützen/i,
    /Stützen gibt es dort nie/i,
    /gehört der 3D-Druck zum Fügen/i,
    /einen Zwischenschritt braucht es nicht/i,
    /direkt aus dem Drucker einbaufertig/i,
    /je größer die Serie, desto mehr/i,
    /entscheidet allein die Größe/i,
    /in jeder Richtung gleich viel aus/i,
    /sind Hochleistungskunststoffe\.$/i,
    /amorph heißt, dass die Ketten geordnet/i,
    /desto kälter darf die Düse/i,
    /der teuerste Kunststoff ist für jedes Teil/i,
    /sinken die Kosten je Stück mit der Menge stark/i,
    /schon bei wenigen Stücken das billigste/i,
    /machen das Teil besser und kosten nichts/i,
    /mit dünneren Schichten ist der Druck schneller/i,
    /die Stufen an einer Schräge größer/i,
    /passen ohne Spiel und ohne Nacharbeit genau/i,
  ],
})
