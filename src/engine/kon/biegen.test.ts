import { konTopicSuite } from './topicSuite.ts'

// Prüfung des Themas „Biegen“ (M15 Schritt 5); nachgerechnet wird in biegenRechnung.test.ts, die Bausteine (Radius, Rückfederung, Zuschnitt)
// in bending.test.ts
konTopicSuite({
  course: 'kon-biegen',
  minCards: 7,
  minQuestions: 12,
  forbidden: [
    /Außen am Bogen wird das Blech gestaucht/i,
    /an jeder Stelle bleibend/i,
    /an der das Blech am stärksten gedehnt wird/i,
    /mit jedem noch so kleinen Radius/i,
    /verträgt einen engeren Bogen als dünnes/i,
    /zur Walzrichtung liegt, spielt keine Rolle/i,
    /längs zur Walzrichtung, darf der Bogen enger/i,
    /genau den Winkel, den das Werkzeug ihm gibt/i,
    /von selbst noch ein Stück weiter/i,
    /Radius am Werkzeug ist genauso groß/i,
    /Weiches Blech federt stärker/i,
    /Je größer der E-Modul, desto stärker/i,
    /enger Bogen in dickem Blech federt am stärksten/i,
    /Biegewinkel ist der Winkel zwischen den beiden Schenkeln/i,
    /so lang wie alle Außenmaße zusammen/i,
    /etwas mehr Länge als die Außenmaße/i,
    /ändert am Teil nichts/i,
    /für die Form des Teils egal/i,
  ],
})
