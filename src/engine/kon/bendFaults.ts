import type { Explanation } from '../quiz/types.ts'

// Biegefehler (M15 Schritt 5, Vorlesung FGK 194–204 und 213–215): Woran man sie erkennt, woher sie kommen und was hilft. Bilder, Aufgaben und
// Karten lesen dieselben Daten; gezeichnet in ui/kon/BendFaultView.tsx.

export type BendFaultId = 'riss' | 'winkel' | 'radius' | 'abdruck' | 'laenge' | 'wulst' | 'loch'
export type BendFault = {
  readonly id: BendFaultId
  readonly name: string
  // Woran man ihn erkennt, als Satz mit dem Namen (für „Warum falsch“)
  readonly look: string
  // Was man sieht (Vorlesehilfen), ohne den Fehler zu nennen
  readonly seen: string
  readonly cause: string
  readonly remedy: string
  readonly why: Explanation
  // Fehler, deren Ursache oder Abhilfe hier auch passen könnte: kommen nie zusammen vor
  readonly also: readonly BendFaultId[]
}

export const BEND_FAULTS: readonly BendFault[] = [
  {
    id: 'riss',
    name: 'Riss an der Biegekante',
    look: 'Bei einem Riss klafft außen am Bogen ein Spalt',
    seen: 'Ein gebogenes Blech, außen am Bogen ist es aufgebrochen.',
    cause: 'Das Blech wurde zu eng gebogen',
    remedy: 'Einen größeren Biegeradius wählen',
    why: { detailed: 'Außen wird das Blech gedehnt, und zwar umso stärker, je enger der Bogen ist. Hält der Werkstoff die Dehnung nicht aus, bricht er dort auf.', short: 'Je enger der Bogen, desto stärker die Dehnung außen.' },
    also: ['wulst', 'radius'],
  },
  {
    id: 'winkel',
    name: 'Falscher Winkel',
    look: 'Beim Winkelfehler steht der Schenkel schief zur gestrichelten Soll-Lage',
    seen: 'Ein gebogenes Blech, sein Schenkel steht flacher als die gestrichelte Soll-Lage.',
    cause: 'Das Blech ist nach dem Loslassen zurückgefedert',
    remedy: 'Im Werkzeug über den Zielwinkel hinaus biegen',
    why: { detailed: 'In der Mitte des Blechs bleibt ein Kern, der sich nur elastisch verformt. Lässt das Werkzeug los, dreht er den Schenkel ein Stück zurück.', short: 'Der elastische Kern dreht den Schenkel ein Stück zurück.' },
    also: ['radius'],
  },
  {
    id: 'radius',
    name: 'Falscher Radius',
    look: 'Beim Radiusfehler ist nur der Bogen weiter als gestrichelt, die Schenkel liegen richtig',
    seen: 'Ein gebogenes Blech, sein Bogen ist weiter als der gestrichelte, die Schenkel liegen richtig.',
    cause: 'Das Werkzeug hatte genau den Radius, den das Teil haben soll',
    remedy: 'Ein Werkzeug mit etwas kleinerem Radius nehmen',
    why: { detailed: 'Beim Zurückfedern geht der Bogen auf, sein Radius wächst. Wer genau mit dem Zielradius biegt, bekommt deshalb einen zu großen.', short: 'Beim Zurückfedern wächst der Radius.' },
    // „zu eng gebogen“ ergäbe auch einen falschen Radius
    also: ['winkel', 'riss'],
  },
  {
    id: 'abdruck',
    name: 'Abdrücke auf der Oberfläche',
    look: 'Abdrücke sind Rillen und Kratzer neben dem Bogen',
    seen: 'Ein gebogenes Blech, neben dem Bogen laufen Rillen über den Schenkel.',
    cause: 'Eine Kante des Werkzeugs hat sich ins Blech gedrückt',
    remedy: 'Eine Folie zwischen Blech und Werkzeug legen',
    why: { detailed: 'Das Blech gleitet beim Biegen mit viel Druck über die Kanten des Werkzeugs. Harte Kanten hinterlassen dabei Spuren.', short: 'Das Blech gleitet mit viel Druck über die Kanten des Werkzeugs.' },
    also: [],
  },
  {
    id: 'laenge',
    name: 'Falsche Schenkellänge',
    look: 'Beim Maßfehler am Schenkel ragt das Blech über die gestrichelte Soll-Länge hinaus',
    seen: 'Ein gebogenes Blech, ein Schenkel ragt über das gestrichelte Ende hinaus.',
    cause: 'Der Zuschnitt war zu lang berechnet',
    remedy: 'Je Biegung den Ausgleichswert abziehen',
    why: { detailed: 'Wer nur die Außenmaße zusammenzählt, zählt die Ecke doppelt. Der Zuschnitt wird zu lang, und das Übermaß landet im Schenkel.', short: 'Nur die Außenmaße zusammengezählt, das wird zu lang.' },
    also: [],
  },
  {
    id: 'wulst',
    name: 'Wulst an den Enden der Kante',
    look: 'Bei einem Wulst steht das Blech an den Enden der Biegekante seitlich über',
    seen: 'Blick von vorn auf die Biegekante, an beiden Enden steht das Blech seitlich über.',
    cause: 'Innen wird das Blech gestaucht und weicht zur Seite aus',
    remedy: 'Das Blech an den Enden der Kante schmaler zuschneiden',
    why: { detailed: 'Was innen zusammengedrückt wird, muss irgendwohin. An den Enden der Kante ist zur Seite hin Platz, dort quillt das Blech heraus.', short: 'Gestauchtes Blech weicht zur freien Seite aus.' },
    also: ['riss'],
  },
  {
    id: 'loch',
    name: 'Verzogenes Loch',
    look: 'Bei diesem Fehler ist das Loch oval statt rund',
    seen: 'Ein gebogenes Blech von oben, dicht neben der Biegekante liegt ein ovales Loch.',
    cause: 'Das Loch liegt zu dicht an der Biegung',
    remedy: 'Das Loch weiter weg setzen oder erst nach dem Biegen bohren',
    why: { detailed: 'Dicht an der Biegekante wird das Blech mitgedehnt. Ein Loch dort wird mit in die Länge gezogen.', short: 'Neben der Biegekante wird das Blech mitgedehnt.' },
    also: [],
  },
]
export const bendFaultById = (id: string) => BEND_FAULTS.find((f) => f.id === id)
export const bendFaultId = (id: BendFaultId) => `kon-biegefehler:${id}`
