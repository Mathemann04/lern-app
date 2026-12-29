import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Montagegerecht gestalten“ (M15 Schritt 3a); nachgerechnet wird in montageRechnung.test.ts, die Lagen in assembly.test.ts
konTopicSuite({
  course: 'kon-montage',
  minCards: 10,
  forbidden: [
    /spielt für die Kosten der Montage keine Rolle/i,
    /Integralbauweise ist immer die billigste/i,
    /Bei der Integralbauweise wird ein Teil in mehrere zerlegt/i,
    /Bei der Integralbauweise bekommt jede Stelle/i,
    /Fase dient nur dem Aussehen/i,
    /wenn nur die Bohrung angefast ist/i,
    /zwei Stellen im selben Augenblick, spart/i,
    /Je länger der enge Sitz, desto schneller/i,
    /an jeder Stelle eine andere Schraube zu verwenden/i,
    /Symmetrische Teile sind für die Montage immer schlecht/i,
    /Poka Yoke ist eine Prüfung/i,
    /dann sitzt es auch richtig/i,
    /verhindert einen Montagefehler genauso sicher/i,
    /hat keine Nachteile und kostet nichts/i,
  ],
})
