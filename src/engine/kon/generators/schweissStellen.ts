import { WELD_SPOTS, type WeldSpotId, weldSpotId, weldTilesId } from '../weldSpots.ts'
import type { KonGenerator } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Schweißteile gestalten (M15 Schritt 6): unter vier Bildern das gute finden (schweiss-bild), im Bild mit vier Stellen die ungünstige antippen
// und ändern, Klausurniveau zwei ungünstige (schweiss-stelle).

const CARD_OF: Readonly<Record<WeldSpotId, string>> = {
  rippe: 'kon-schweiss-naehte',
  kreuzung: 'kon-schweiss-naehte',
  gegenueber: 'kon-schweiss-waerme',
  dicke: 'kon-schweiss-waerme',
  hohlraum: 'kon-schweiss-waerme',
  zugang: 'kon-schweiss-naehte',
  flaeche: 'kon-schweiss-naehte',
  kante: 'kon-schweiss-halbzeug',
  absatz: 'kon-schweiss-halbzeug',
  halbzeug: 'kon-schweiss-halbzeug',
  naht: 'kon-naht-duenn',
  symmetrie: 'kon-verzug-verringern',
}

export const SCHWEISS_STELLEN_GENERATORS: readonly KonGenerator[] = spotGenerators({
  key: 'schweiss',
  part: 'naehte',
  spots: WELD_SPOTS,
  cardOf: (x) => CARD_OF[x.id as WeldSpotId],
  baseCard: 'kon-schweiss-naehte',
  pickCards: ['kon-schweiss-naehte', 'kon-schweiss-halbzeug'],
  oneId: (id, side) => weldSpotId(id, side),
  manyId: weldTilesId,
  weights: { pick: { 1: 9, 2: 4 }, find: { 1: 6, 2: 7, 3: 9 } },
  text: {
    pickTitle: 'Gute Gestaltung',
    pickQuestion: 'Welches Teil ist gut für das Schweißen gestaltet?',
    pickHint: 'Stell dir vor, du ziehst die Nähte: Wo wird es zu heiß, wo kommst du nicht hin, wo ist eine Naht oder ein Arbeitsgang zu viel?',
    pickInstruction: 'Schweißgerecht gestalten',
    imagine: 'Stell dir vor, du schweißt das Teil',
    pickExplanation: 'Bei den anderen drei Bildern gibt es beim Schweißen ein Problem',
    pickShort: 'Bei den anderen drei Bildern gibt es beim Schweißen ein Problem.',
    whyQuestion: 'Warum ist diese Ausführung besser?',
    whyHint: 'Denk an Wärme, Platz und Arbeit: Was davon wird dadurch besser?',
    findQuestion: 'Welche Stelle ist ungünstig gestaltet?',
    findHint: 'Geh jede Stelle durch: Wie viele Nähte treffen sich, wohin fließt die Wärme, kommt der Brenner hin, ist jede Arbeit nötig?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle besser?',
    fixHint: 'Ändere die Zeichnung so, dass das Problem gar nicht entstehen kann.',
    result: 'So wird es schweißgerecht:',
  },
})
