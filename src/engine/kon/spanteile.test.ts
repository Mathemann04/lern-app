import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b); nachgerechnet wird in spanteileRechnung.test.ts, die
// Bausteine (Welle, Grundloch, Zentrierbohrung, Freistich) in turning.test.ts
konTopicSuite({
  course: 'kon-spanteile',
  minCards: 10,
  forbidden: [
    /dünner Abschnitt zwischen zwei dicken macht beim Drehen keine Mühe/i,
    /Umspannen kostet keine Zeit/i,
    /kommt an einem dickeren Abschnitt einfach vorbei/i,
    /genügt ein schmaler Rand/i,
    /dreht man am besten ganz aus dem Vollen/i,
    /dürfen bis direkt an den Bund reichen/i,
    /Gewinde reicht bis zum Grund/i,
    /hat unten einen ebenen Boden/i,
    /darf tiefer reichen als das Kernloch/i,
    /Kernloch bohrt man mit dem Nenndurchmesser/i,
    /zwei Namen für dieselbe Rille/i,
    /Jedes Drehteil braucht eine Zentrierbohrung/i,
    /Form A hat eine gewölbte/i,
    /In der Schutzsenkung läuft die Spitze/i,
    /desto größer muss die Zentrierbohrung/i,
    /Bei Form E werden Mantel und Schulter/i,
    /gehört an die Außenkante/i,
    /scharfe Ecke hält mehr aus/i,
    /ersetzt den Freistich/i,
    /dazu da, Öl zu speichern/i,
    /Jeder Absatz einer Welle bekommt/i,
  ],
})
