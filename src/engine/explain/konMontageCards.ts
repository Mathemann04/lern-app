import { type Plate, countPoses, plateOf } from '../kon/assembly.ts'
import { ALL_POSES, type Station, buildsFigureId, chamferFigureId, designsId, errorChainId, plateGameId, posesId, shiftId, stationsId, workplanId } from '../kon/assemblyFigures.ts'
import { countTex, euroTex, moneyNumber, numberTex, withUnit } from '../kon/format.ts'
import { type Design, EDGE_SHARE, assemblyCents, joinTime, operationById, pieceCents, planSeconds } from '../kon/joining.ts'
import { jointById, tilesId } from '../kon/joints.ts'
import { rat, ratDiv, ratSub, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Montagegerecht gestalten“ (M15 Schritt 3a). Lagen, Zeiten und Beträge rechnet die Engine (kon/assembly.ts,
// kon/joining.ts); alle Zahlen sind erfunden, nur die Anteile der Fügezeit (100, 70, 60 %) kommen aus der Vorlesung.

const MONTAGE = 'kon-montage'
const T = String.raw

const row = (id: string, count: number, seconds: number) => ({ operation: operationById(id)!, count, seconds })
const PLAN = [row('greifen', 4, 3), row('schrauben', 6, 7), row('schluessel', 2, 5), row('messen', 1, 20)]
const PLAN_SHORT = PLAN.filter((r) => !r.operation.side)
const sumLatex = (rows: typeof PLAN) => T`${rows.map((r) => T`${r.count} \cdot ${r.seconds}`).join(' + ')} = ${planSeconds(rows)}\,\text{s}`

const SPLIT: Design = { parts: 280, seconds: 120, tool: 0 }
const WHOLE: Design = { parts: 200, seconds: 0, tool: 16_000 }
const WAGE = 36
const euro = (cents: ReturnType<typeof rat>) => moneyNumber(ratDiv(cents, rat(100)), 2)
const SAVED = ratSub(pieceCents(SPLIT, WAGE), pieceCents(WHOLE, WAGE))
const LIMIT = (WHOLE.tool * 100) / ratToNumber(SAVED)

const SHARP = rat(5)
const sec = (r: ReturnType<typeof rat>) => T`${numberTex(ratToNumber(r))}\,\text{s}`

const lagen = (plate: Plate) => {
  const c = countPoses(plate)
  return `passend $${c.fit}$, davon falsch $${c.wrong}$`
}
const SQUARE = plateOf('quadrat', 'pfeil')
const RECT = plateOf('rechteck', 'pfeil')
const STATIONS: readonly Station[] = [
  { name: 'deckel', plate: plateOf('rechteck', 'pfeil') },
  { name: 'flansch', plate: plateOf('kreis4', 'egal') },
  { name: 'halter', pair: [{ distance: 36, screw: 6, height: 50 }, { distance: 36, screw: 6, height: 34 }] },
  { name: 'blende', plate: plateOf('seitlich', 'seite') },
]

export const KON_MONTAGE_CARDS: readonly Card[] = [
  {
    id: 'kon-montagekosten',
    topic: MONTAGE,
    title: 'Was Montage teuer macht',
    level: 1,
    figures: [workplanId(PLAN)],
    rules: [],
    formulas: [T`\text{Montagezeit} = \text{Summe aus Anzahl} \cdot \text{Zeit}`],
    memo: 'Bezahlt wird jede Sekunde: greifen, fügen, aber auch messen, wenden und Werkzeug wechseln.',
    note: 'Dazu kommen Vorrichtungen und das Beheben von Fehlern. Besonders teuer sind Fehler an Verbindungen, die sich nicht lösen lassen. Eine Minute hat $60$ Sekunden, eine Stunde $3600$.',
    examples: [
      { chemTask: 'Wie lange dauert die Montage nach dem Arbeitsplan im Bild?', lines: [{ label: 'Jede Zeile Anzahl mal Zeit, dann zusammenzählen:', latex: sumLatex(PLAN) }] },
      {
        chemTask: 'Alle Schrauben werden gleich, und ein Anschlag ersetzt das Messen. Was bleibt?',
        lines: [{ label: 'Zwei Zeilen fallen weg:', latex: sumLatex(PLAN_SHORT) }, { label: `Gespart sind ${withUnit(planSeconds(PLAN) - planSeconds(PLAN_SHORT), 's')} je Gerät, obwohl kein einziges Teil wegfällt.` }],
      },
    ],
    errors: ['kon-mis-mo-teile-egal', 'kon-mis-mo-messen', 'kon-mis-mo-loesbar', 'kon-montage-anzahl', 'kon-montage-neben', 'kon-zeit-minuten', 'kon-zeit-stunden'],
  },
  {
    id: 'kon-bauweisen',
    topic: MONTAGE,
    title: 'Drei Bauweisen',
    level: 1,
    figures: [buildsFigureId],
    rules: [],
    formulas: [],
    memo: 'Integral: mehrere Teile zu einem. Differential: ein Teil nach Aufgaben in mehrere. Baukasten: viele Ausführungen aus wenigen Grundteilen.',
    note: 'Integral spart Montage, braucht aber ein teures Werkzeug und nur einen Werkstoff. Differential erlaubt Kaufteile und den passenden Werkstoff an jeder Stelle, dafür gibt es mehr zu fügen.',
    when: 'Drei Fragen helfen beim Wählen: Wie viele gleiche Stücke? Genügt ein Werkstoff? Wie viele verschiedene Ausführungen?',
    examples: [
      { chemTask: 'Ein Klappdeckel für eine Flasche, $500\\,000$ Stück im Jahr, ein Kunststoff genügt. Welche Bauweise?', lines: [{ label: 'Viele gleiche Stücke und ein Werkstoff: Integralbauweise. Der Deckel hängt an einem dünnen Steg.' }] },
      { chemTask: 'Ein Hammer: Der Kopf muss hart sein, der Stiel leicht und griffig. Welche Bauweise?', lines: [{ label: 'Zwei Aufgaben, zwei Werkstoffe: Differentialbauweise. Der Preis ist ein Fügevorgang mehr.' }] },
      { chemTask: 'Eine Firma bietet Leitern in $24$ Längen und Breiten an. Welche Bauweise?', lines: [{ label: 'Viele Ausführungen aus denselben Holmen und Sprossen: Baukasten.' }] },
    ],
    errors: ['kon-mis-mo-bauweise', 'kon-mis-mo-baukasten', 'kon-mis-mo-werkstoff', 'kon-mis-mo-integral-immer'],
  },
  {
    id: 'kon-bauweisen-rechnen',
    topic: MONTAGE,
    title: 'Ab wann lohnt sich ein Teil?',
    level: 2,
    figures: [designsId(SPLIT, WHOLE, WAGE, true)],
    rules: [],
    formulas: [T`\text{Stückzahl} = \frac{\text{Preis des Werkzeugs}}{\text{Ersparnis je Stück}}`],
    memo: 'Das Werkzeug bezahlt sich aus dem, was jedes Stück spart. Zur Ersparnis zählt auch die Montage.',
    note: 'Liegt die geplante Menge darüber, ist ein Teil günstiger, sonst mehrere. Die Montagekosten je Stück sind Sekunden durch $3600$ mal Kosten einer Stunde.',
    examples: [
      {
        chemTask: 'Wie viel spart im Bild ein Stück, wenn es aus einem Teil besteht?',
        lines: [
          { label: 'Mehrere Teile, mit Montage, in Euro:', latex: T`${euro(rat(SPLIT.parts))} + ${euro(assemblyCents(SPLIT, WAGE))} = ${euro(pieceCents(SPLIT, WAGE))}` },
          { label: 'Unterschied zum einen Teil, in Euro:', latex: T`${euro(pieceCents(SPLIT, WAGE))} - ${euro(pieceCents(WHOLE, WAGE))} = ${euro(SAVED)}` },
        ],
      },
      { chemTask: `Das Werkzeug kostet ${euroTex(WHOLE.tool)}. Ab welcher Stückzahl ist es bezahlt?`, lines: [{ label: 'Preis durch Ersparnis je Stück:', latex: T`\frac{${numberTex(WHOLE.tool)}}{${euro(SAVED)}} = ${numberTex(LIMIT)}` }, { label: `Bei weniger als ${countTex(LIMIT)} bleiben mehrere Teile günstiger.` }] },
    ],
    errors: ['kon-bau-ohne-montage', 'kon-bau-summe', 'kon-bau-eine', 'kon-bau-seite'],
  },
  {
    id: 'kon-fuegezeit',
    topic: MONTAGE,
    title: 'Fase und Fügezeit',
    level: 1,
    figures: [chamferFigureId],
    rules: [],
    formulas: [T`t_\text{Stift} = ${numberTex(EDGE_SHARE.stift / 100)} \cdot t_\text{scharf}`, T`t_\text{Bohrung} = ${numberTex(EDGE_SHARE.bohrung / 100)} \cdot t_\text{scharf}`],
    memo: 'Eine Fase führt den Stift in die Bohrung, man muss nicht genau treffen. Am schnellsten geht es mit einer Fase am Stift.',
    note: `Verglichen mit scharfkantigen Teilen ($${EDGE_SHARE.scharf}\\,\\%$) braucht man mit angefaster Bohrung $${EDGE_SHARE.bohrung}\\,\\%$ und mit angefastem Stift $${EDGE_SHARE.stift}\\,\\%$ der Zeit. Die Zahl sagt, was bleibt, nicht, was wegfällt.`,
    examples: [
      { chemTask: `Mit scharfen Kanten dauert das Fügen ${withUnit(ratToNumber(SHARP), 's')}. Wie lange dauert es mit angefastem Stift?`, lines: [{ label: 'Anteil mal Zeit mit scharfen Kanten:', latex: T`${numberTex(EDGE_SHARE.stift / 100)} \cdot ${sec(SHARP)} = ${sec(joinTime(SHARP, 'stift'))}` }] },
      {
        chemTask: `Mit angefaster Bohrung dauert es ${withUnit(ratToNumber(joinTime(SHARP, 'bohrung')), 's')}. Wie lange wäre es mit angefastem Stift?`,
        lines: [
          { label: 'Erst zurück zu scharfen Kanten:', latex: T`\frac{${sec(joinTime(SHARP, 'bohrung'))}}{${numberTex(EDGE_SHARE.bohrung / 100)}} = ${sec(SHARP)}` },
          { label: 'Dann zum angefasten Stift:', latex: T`${numberTex(EDGE_SHARE.stift / 100)} \cdot ${sec(SHARP)} = ${sec(joinTime(SHARP, 'stift'))}` },
        ],
      },
    ],
    errors: ['kon-mis-mo-fase', 'kon-mis-mo-fase-seite', 'kon-fuegezeit', 'kon-fuege-abgezogen', 'kon-fuege-mal', 'kon-fuege-basis', 'kon-fuege-neu', 'kon-fuege-einer'],
  },
  {
    id: 'kon-fuegen',
    topic: MONTAGE,
    title: 'Eine Stelle nach der anderen',
    level: 1,
    figures: [tilesId([{ id: 'absatz', side: 'gut' }, { id: 'absatz', side: 'schlecht' }, { id: 'langloch', side: 'gut' }, { id: 'fuegeweg', side: 'gut' }])],
    rules: [],
    formulas: [],
    memo: 'Nie zwei Stellen zugleich fügen. Enge Sitze kurz und Wege gerade halten.',
    note: 'Zwei Stellen trifft man nicht im selben Augenblick. Abhilfe: einen Absatz verlängern, damit er zuerst greift. Bei zwei festen Stiften wird eine Bohrung zum Langloch. Im Bild zeigen $1$ und $2$ denselben Bolzen, erst gut, dann ungünstig, $3$ das Langloch und $4$ einen Sitz, der nur kurz eng ist.',
    examples: [
      { chemTask: 'Ein Bolzen hat zwei Sitze, beide erreichen ihre Bohrung zugleich. Was änderst du?', lines: [{ label: `${jointById('absatz')!.fix}. ${jointById('absatz')!.reason}.` }] },
      { chemTask: 'Ein Bolzen sitzt auf ganzer Länge eng. Was änderst du?', lines: [{ label: `${jointById('fuegeweg')!.fix}. ${jointById('fuegeweg')!.reason}.` }] },
    ],
    errors: ['kon-mis-mo-gleichzeitig', 'kon-mis-mo-fuegeweg'],
  },
  {
    id: 'kon-montageregeln',
    topic: MONTAGE,
    title: 'Fünf weitere Regeln',
    level: 1,
    figures: [tilesId([{ id: 'schluessel', side: 'gut' }, { id: 'schrauben', side: 'gut' }, { id: 'dichtring', side: 'gut' }, { id: 'anschlag', side: 'gut' }])],
    rules: [],
    formulas: [],
    memo: 'Platz für den Schlüssel lassen, wenige Schraubengrößen, einpressen, wo es genügt, Dichtring in die Welle, Ösen an schwere Teile.',
    note: 'Hinter jeder Regel steckt ein Handgriff, der leichter wird. Nenne in der Antwort immer Regel und Grund. Im Bild: $1$ Abstand zur Wand, $2$ gleiche Schrauben, $3$ Dichtring in der Welle, $4$ Ösen.',
    examples: [
      { chemTask: 'Drei verschiedene Schrauben halten einen Deckel. Was rätst du?', lines: [{ label: `${jointById('schrauben')!.fix}. ${jointById('schrauben')!.reason}.` }] },
      { chemTask: 'Ein Dichtring liegt in einer Nut in der Bohrung. Was rätst du?', lines: [{ label: `${jointById('dichtring')!.fix}. ${jointById('dichtring')!.reason}.` }] },
      { chemTask: 'Vier Schrauben halten eine Buchse, die kaum belastet ist und nie ausgebaut wird. Was rätst du?', lines: [{ label: `${jointById('einpressen')!.fix}. ${jointById('einpressen')!.reason}.` }] },
    ],
    errors: ['kon-mis-mo-schrauben', 'kon-mis-mo-werkzeugplatz', 'kon-mis-mo-einpressen', 'kon-mis-mo-innennut', 'kon-mis-mo-anschlagpunkt'],
  },
  {
    id: 'kon-poka-yoke',
    topic: MONTAGE,
    title: 'Poka Yoke',
    level: 1,
    figures: [shiftId('quadrat', 16, 0)],
    rules: [],
    formulas: [],
    memo: 'Teile so gestalten, dass man sie gar nicht falsch einbauen kann. Die Form verhindert den Fehler, nicht die Sorgfalt.',
    note: 'Drei Regeln: Symmetrisch nur, wo jede Lage richtig ist. Sonst so unsymmetrisch, dass nur die richtige Lage passt. Bleibt doch ein Fehler möglich, fällt er beim nächsten Teil auf.',
    when: 'Zu jeder Lösung gehört ihr Preis, meist weniger Gleichteile oder ein teureres Teil.',
    examples: [
      { chemTask: 'Ein Deckel mit Pfeil hat vier Bohrungen im Quadrat. Reicht ein Aufkleber „oben“?', lines: [{ label: 'Nein. Der Deckel passt trotzdem falsch, wenn niemand liest.' }, { label: 'Besser: eine Bohrung in Deckel und Gehäuse zur Seite versetzen. Preis: Der Deckel passt nicht mehr an andere Gehäuse.' }] },
      { chemTask: 'Ein Zahnrad lässt sich falsch herum aufschieben, und das lässt sich nicht ändern. Was hilft?', lines: [{ label: 'Das nächste Teil so gestalten, dass es dann nicht mehr passt. So fällt der Fehler sofort auf.' }] },
    ],
    errors: ['kon-mis-mo-beschriften', 'kon-mis-mo-endpruefung', 'kon-mis-mo-sorgfalt', 'kon-mis-mo-ohne-preis'],
  },
  {
    id: 'kon-lagen',
    topic: MONTAGE,
    title: 'Falsche Lagen zählen',
    level: 1,
    figures: [plateGameId('quadrat'), posesId(RECT, ALL_POSES, true)],
    rules: [],
    formulas: [T`\text{falsche} = \text{passende} - \text{richtige}`],
    memo: 'Erst alle Lagen suchen, in denen jede Bohrung über einem Gewinde liegt: drehen, wenden, wenden und drehen. Dann die richtigen abziehen.',
    note: 'Gefährlich ist, was passt und trotzdem falsch ist. Was nicht passt, fällt beim Anschrauben sofort auf.',
    examples: [
      { chemTask: 'Vier Bohrungen im Quadrat, richtig ist nur eine Lage. Wie viele falsche Lagen passen?', lines: [{ label: `Vier durch Drehen, vier gewendet: ${lagen(SQUARE)}.` }] },
      { chemTask: 'Vier Bohrungen im Rechteck, richtig ist nur eine Lage. Wie viele falsche Lagen passen?', lines: [{ label: `Nur halbe Drehungen passen, dazu dasselbe gewendet: ${lagen(RECT)}.` }] },
      { chemTask: 'Und wenn die obere rechte Bohrung im Quadrat zur Seite versetzt ist?', lines: [{ label: `Keine Drehung und kein Wenden trifft mehr alle Gewinde: ${lagen(plateOf('seitlich', 'pfeil'))}.` }] },
    ],
    errors: ['kon-mis-mo-passt-richtig', 'kon-mis-mo-passt-nicht', 'kon-mis-mo-wenden', 'kon-lagen-wenden', 'kon-lagen-drehen', 'kon-lagen-alle', 'kon-lagen-eine', 'kon-lagen-richtige', 'kon-lagen-merkmal'],
  },
  {
    id: 'kon-symmetrie',
    topic: MONTAGE,
    title: 'Symmetrisch oder nicht?',
    level: 2,
    figures: [posesId(plateOf('schraeg', 'pfeil'), ALL_POSES, true), plateGameId('schraeg')],
    rules: [],
    formulas: [],
    memo: 'Jede Lage richtig: ganz symmetrisch. Eine Lage falsch: deutlich unsymmetrisch.',
    note: 'Eine Bohrung zu versetzen hilft nur, wenn danach auch gewendet nichts mehr passt. Genau auf der Diagonale verschoben, bleibt ein Quadrat spiegelgleich. Und die Verschiebung muss deutlich größer sein als das Spiel der Schrauben.',
    examples: [
      { chemTask: 'Eine glatte Zwischenplatte darf in jeder Lage sitzen. Welches Bohrbild ist gut?', lines: [{ label: 'Vier gleiche Bohrungen im Quadrat: Die Platte passt immer sofort, niemand muss suchen.' }] },
      { chemTask: 'Eine Platte mit Pfeil hat eine schräg zur Mitte versetzte Bohrung. Ist sie sicher?', lines: [{ label: `Nein, ${lagen(plateOf('schraeg', 'pfeil'))}: Um die Diagonale gewendet liegen alle Bohrungen wieder richtig.` }, { label: 'Besser: die Bohrung zur Seite versetzen.' }] },
    ],
    errors: ['kon-mis-mo-symmetrie-gut', 'kon-mis-mo-symmetrie-schlecht', 'kon-mis-mo-versetzt'],
  },
  {
    id: 'kon-baugruppe',
    topic: MONTAGE,
    title: 'Eine Baugruppe prüfen',
    level: 2,
    figures: [stationsId(STATIONS)],
    rules: [],
    formulas: [],
    memo: 'Jedes Teil in Gedanken drehen, wenden und mit ähnlichen vertauschen. Passt es noch, ist ein Fehler möglich.',
    note: 'Eine volle Antwort hat drei Teile: der mögliche Fehler, die Abhilfe durch die Form und ihr Preis.',
    examples: [
      { chemTask: 'Der Deckel im Bild hat vier Bohrungen im Rechteck, sein Pfeil muss nach oben zeigen.', lines: [{ label: 'Fehler: verdreht und auch gewendet falsch montierbar.' }, { label: 'Abhilfe: eine Bohrung in Deckel und Gehäuse versetzen.' }, { label: 'Preis: Der Deckel passt nicht mehr an andere Geräte.' }] },
      { chemTask: 'Der hohe und der niedrige Halter haben denselben Lochabstand.', lines: [{ label: 'Fehler: Die beiden lassen sich vertauschen.' }, { label: 'Abhilfe: verschiedene Lochabstände.' }, { label: 'Preis: ein Bohrbild mehr.' }] },
    ],
    errors: ['kon-mis-mo-vertauschen'],
  },
  {
    id: 'kon-fehlerkette',
    topic: MONTAGE,
    title: 'Fehlerkette',
    level: 1,
    figures: [errorChainId],
    rules: [],
    formulas: [],
    memo: 'Quelle, Handlung, Fehler, Folge: Je früher man eingreift, desto besser.',
    note: 'Die Quelle liegt meist in der Konstruktion: Das Teil passt auch falsch. Wer sie beseitigt, braucht keinen Hinweis und keine Prüfung mehr.',
    examples: [
      { chemTask: 'Zwei Schläuche haben denselben Anschluss, einer wird falsch aufgesteckt, Wasser läuft aus. Was ist was?', lines: [{ label: 'Quelle: gleiche Anschlüsse. Handlung: Griff zum falschen Schlauch.' }, { label: 'Fehler: Die Schläuche sind vertauscht. Folge: Wasser läuft aus.' }] },
      { chemTask: 'Wo greift man am besten ein?', lines: [{ label: 'An der Quelle: zwei verschieden große Anschlüsse. Dann ist der Fehler gar nicht mehr möglich.' }] },
    ],
    errors: ['kon-mis-mo-kette'],
  },
]
