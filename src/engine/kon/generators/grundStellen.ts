import { PRINCIPLE_SPOTS, type PrincipleSpotId, principleSpotId, principleTilesId } from '../principleSpots.ts'
import type { KonGenerator } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Grundsätze am Bild (M15 Schritt 7): unter vier Bildern das gute finden (grund-bild), im Bild mit vier Stellen die ungünstige antippen und
// ändern, Klausurniveau zwei ungünstige (grund-stelle).

const CARD_OF: Readonly<Record<PrincipleSpotId, string>> = {
  langloch: 'kon-gs-spiel',
  schrauben: 'kon-gs-spiel',
  sitz: 'kon-gs-flaechen',
  auflage: 'kon-gs-flaechen',
  kleben: 'kon-gs-reparatur',
  ring: 'kon-gs-reparatur',
  sorten: 'kon-gs-reparatur',
  zeichen: 'kon-gs-reparatur',
  klotz: 'kon-gs-prinzipien',
}

export const GRUND_STELLEN_GENERATORS: readonly KonGenerator[] = spotGenerators({
  key: 'grund',
  part: 'stellen',
  spots: PRINCIPLE_SPOTS,
  cardOf: (x) => CARD_OF[x.id as PrincipleSpotId],
  baseCard: 'kon-gs-flaechen',
  pickCards: ['kon-gs-flaechen', 'kon-gs-reparatur'],
  oneId: (id, side) => principleSpotId(id, side),
  manyId: principleTilesId,
  weights: { pick: { 1: 2, 2: 1 }, find: { 1: 1.4, 2: 1.8, 3: 2.4 } },
  text: {
    pickTitle: 'Gute Gestaltung',
    pickQuestion: 'Welches Teil ist gut gestaltet?',
    pickHint: 'Such bei jedem Bild: Ist hier etwas genauer als nötig, kommt man nicht mehr heran, oder wird Werkstoff verschwendet?',
    pickInstruction: 'Grundsätze am Bild',
    imagine: 'Stell dir vor, du baust das Teil und nimmst es nach zehn Jahren auseinander',
    pickExplanation: 'Bei den anderen drei Bildern ist etwas unnötig teuer oder später ein Problem',
    pickShort: 'Bei den anderen drei Bildern ist etwas unnötig teuer oder später ein Problem.',
    whyQuestion: 'Warum ist diese Ausführung besser?',
    whyHint: 'Denk an Kosten, Zusammenbau, Reparatur und Recycling: Was davon wird dadurch besser?',
    findQuestion: 'Welche Stelle ist ungünstig gestaltet?',
    findHint: 'Geh jede Stelle durch: Wie viel wird bearbeitet, passt es beim Zusammenbauen, kommt man später heran, was wird am Ende daraus?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle besser?',
    fixHint: 'Ändere die Zeichnung so, dass das Problem gar nicht entstehen kann.',
    result: 'So ist es besser gestaltet:',
  },
})
