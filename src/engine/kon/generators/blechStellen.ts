import { BEND_SPOTS, type BendSpotId, bendSpotId, bendTilesId } from '../bendSpots.ts'
import type { KonGenerator } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Biegeteile gestalten (M15 Schritt 5): Stellen, die es gut und ungünstig gezeichnet gibt. Unter vier Bildern das gute finden (blech-bild), im
// Bild mit vier Stellen die ungünstige antippen und ändern, Klausurniveau zwei ungünstige (blech-stelle).

const CARD_OF: Readonly<Record<BendSpotId, string>> = {
  loch: 'kon-blech-loch',
  schenkel: 'kon-blech-mindestmasse',
  stufe: 'kon-blech-mindestmasse',
  absatz: 'kon-blech-kanten',
  kontur: 'kon-blech-kanten',
  ecke: 'kon-blech-kanten',
  spitz: 'kon-blech-kanten',
  wulst: 'kon-blech-kanten',
  ueberbiegen: 'kon-blech-werkzeuge',
  biegungen: 'kon-blech-werkzeuge',
  radius: 'kon-blech-werkzeuge',
  scharf: 'kon-blech-werkzeuge',
}

export const BLECH_STELLEN_GENERATORS: readonly KonGenerator[] = spotGenerators({
  key: 'blech',
  part: 'biegeteile',
  spots: BEND_SPOTS,
  cardOf: (x) => CARD_OF[x.id as BendSpotId],
  baseCard: 'kon-blech-kanten',
  pickCards: ['kon-blech-kanten', 'kon-blech-werkzeuge'],
  oneId: (id, side) => bendSpotId(id as BendSpotId, side),
  manyId: bendTilesId,
  weights: { pick: { 1: 8, 2: 5 }, find: { 1: 6, 2: 8, 3: 9 } },
  text: {
    pickTitle: 'Gute Gestaltung',
    pickQuestion: 'Welches Teil ist gut für das Biegen gestaltet?',
    pickHint: 'Stell dir vor, wie das Werkzeug das Blech an dieser Stelle fasst: Wird etwas gequetscht, eingerissen oder unnötig oft gebogen?',
    pickInstruction: 'Biegegerecht gestalten',
    imagine: 'Stell dir vor, du biegst das Teil',
    pickExplanation: 'Bei den anderen drei Bildern gibt es beim Biegen ein Problem',
    pickShort: 'Bei den anderen drei Bildern gibt es beim Biegen ein Problem.',
    whyQuestion: 'Warum ist diese Ausführung besser?',
    whyHint: 'Denk an das Biegen selbst: Was geht dadurch nicht mehr schief?',
    findQuestion: 'Welche Stelle ist ungünstig gestaltet?',
    findHint: 'Geh jede Stelle durch: Liegt das Blech auf, hat es Platz, verformt sich nur, was sich verformen soll?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle besser?',
    fixHint: 'Ändere die Zeichnung so, dass der Fehler gar nicht entstehen kann.',
    result: 'So wird es biegegerecht:',
  },
})
