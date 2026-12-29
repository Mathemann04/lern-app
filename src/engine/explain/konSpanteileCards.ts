import { type Cut, centreD1, cutForce, nextSize } from '../kon/centre.ts'
import { moneyNumber, moneyTex, numberTex, withUnit } from '../kon/format.ts'
import { type Shaft, chipShare, keptShare, lengthOf, thickest } from '../kon/shaft.ts'
import { coneHeight, coreDepth, fullDepth, maxThread, metricOf } from '../kon/thread.ts'
import { centreLoadId, centresId, collarId, holeId, holePlayId, shaftId, shoulderPlayId, shouldersId } from '../kon/turnFigures.ts'
import { turnSpotById, turnTilesId } from '../kon/turnSpots.ts'
import { rat, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b). Anteile, Tiefen und Durchmesser rechnet die Engine (kon/shaft.ts,
// kon/thread.ts, kon/centre.ts); alle Zahlen der Beispiele sind erfunden (dieselben wie in kon/errorRulesSpanteile.ts).

const SPAN = 'kon-spanteile'
const T = String.raw
const num = numberTex
const advice = (id: string) => `${turnSpotById(id)!.fix}. ${turnSpotById(id)!.reason}.`

const STAIRS: Shaft = [{ d: 52, l: 24 }, { d: 40, l: 24 }, { d: 30, l: 28 }, { d: 20, l: 24 }]
const VALLEY: Shaft = [{ d: 44, l: 24 }, { d: 24, l: 24 }, { d: 36, l: 24 }]

// Welle mit Bund aus dem Vollen
const COLLAR: Shaft = [{ d: 80, l: 20 }, { d: 40, l: 180 }]
const [BIG, LONG] = [thickest(COLLAR), lengthOf(COLLAR)]
const kept = ratToNumber(keptShare(COLLAR))
const chips = ratToNumber(chipShare(COLLAR))
const [STOCK_KG, STEEL, CUTTING, RING] = [7.9, 1.6, 2.2, 9]
const WASTE = Math.round(chips * STOCK_KG * 100) / 100

// Gewindegrundloch M10
const M10 = metricOf(10)!
const THREAD = rat(20)
const WALL = 36
const core = ratToNumber(coreDepth(THREAD, M10.runout))
const cone = ratToNumber(coneHeight(M10.core))
const full = ratToNumber(fullDepth(THREAD, M10))
const REST = 5
const longest = ratToNumber(maxThread(WALL, REST, M10))
const D_CORE = num(ratToNumber(M10.core))

// Zentrierbohrung
const CUT: Cut = { a: rat(2), f: rat(3, 10), rm: 600 }
const WEIGHT = 640
const HALF = WEIGHT / 2
const cutting = ratToNumber(cutForce(CUT))
const d1 = ratToNumber(centreD1(rat(HALF), CUT))
// dieselbe Welle, doppelter Vorschub
const FAST: Cut = { ...CUT, f: rat(6, 10) }
const cuttingFast = ratToNumber(cutForce(FAST))
const d1Fast = ratToNumber(centreD1(rat(HALF), FAST))

export const KON_SPANTEILE_CARDS: readonly Card[] = [
  {
    id: 'kon-aufspannung',
    topic: SPAN,
    title: 'Welle in einer Aufspannung',
    level: 1,
    figures: [shaftId(STAIRS, { clamp: 'links' }), shaftId(VALLEY)],
    rules: [],
    formulas: [],
    memo: 'Durchmesser nur nach einer Seite abfallen lassen. Geht das nicht, dann von der dicksten Stelle zu beiden Enden hin.',
    note: 'Der Meißel kommt vom freien Ende her und kann nur, was kein dickerer Abschnitt verdeckt. Jedes Umspannen kostet Zeit und verschiebt die Achse ein wenig. Am schlechtesten ist eine dünne Stelle zwischen zwei dicken: Dort hilft auch das Umspannen nicht, man braucht einen schmalen Stechmeißel.',
    examples: [
      { chemTask: 'Die obere Welle ist links eingespannt. Was dreht man in dieser Aufspannung?', lines: [{ label: 'Von rechts nach links wird jeder Abschnitt dicker, keiner verdeckt den nächsten. Also alle drei freien Abschnitte.' }] },
      { chemTask: 'Was ist an der unteren Welle ungünstig?', lines: [{ label: `Der Abschnitt mit ${withUnit(VALLEY[1].d, 'mm')} liegt zwischen ${withUnit(VALLEY[0].d, 'mm')} und ${withUnit(VALLEY[2].d, 'mm')}. Er ist von beiden Seiten verdeckt.` }, { label: `Besser geordnet: ${[...VALLEY].sort((a, b) => b.d - a.d).map((s) => `$${s.d}$`).join(', ')}.` }] },
    ],
    errors: ['kon-mis-sp-taille', 'kon-mis-sp-umspannen', 'kon-mis-sp-seite'],
  },
  {
    id: 'kon-drehregeln',
    topic: SPAN,
    title: 'Regeln für Drehteile',
    level: 1,
    figures: [turnTilesId([{ id: 'fase', side: 'gut' }, { id: 'innenradius', side: 'gut' }, { id: 'konus', side: 'gut' }, { id: 'spannen', side: 'gut' }])],
    rules: [],
    formulas: [],
    memo: 'Außen Fase, innen Radius. Konus und Gewinde frei auslaufen lassen. Breit spannen. Gleiche Maße für gleiche Aufgaben.',
    note: 'Ein Bund ist ein kurzer, dicker Abschnitt der Welle. Hinter jeder Regel steckt das Werkzeug: Seine Spitze ist leicht gerundet, es braucht Platz zum Herausfahren, und jeder Wechsel kostet Zeit. Im Bild: $1$ Fase, $2$ kleiner Radius, $3$ Konus mit freiem Auslauf, $4$ breite Spannfläche.',
    examples: [
      { chemTask: 'Ein Gewinde reicht bis direkt an einen Bund. Was rätst du?', lines: [{ label: advice('gewindeende') }] },
      { chemTask: 'Eine Welle hat drei verschieden breite Einstiche. Was rätst du?', lines: [{ label: advice('gleich') }] },
      { chemTask: 'Eine Außenkante ist als Bogen gezeichnet. Was rätst du?', lines: [{ label: advice('fase') }] },
    ],
    errors: ['kon-mis-sp-spannflaeche', 'kon-mis-sp-aussen-rund', 'kon-mis-sp-innen-scharf', 'kon-mis-sp-auslauf', 'kon-mis-sp-verschieden', 'kon-mis-sp-sorgfalt'],
  },
  {
    id: 'kon-spaene',
    topic: SPAN,
    title: 'Großer Bund: Späne kosten Geld',
    level: 2,
    figures: [collarId(COLLAR[0], COLLAR[1])],
    rules: [],
    formulas: [T`\text{Anteil der Späne} = 1 - \frac{\text{Volumen fertig}}{\text{Volumen Rohteil}}`],
    memo: 'Eine dünne Welle mit großem Bund nicht aus dem Vollen drehen, sondern den Bund als Ring oder Rohrstück aufsetzen.',
    note: 'Das Volumen eines Zylinders wächst mit $d^2$. Beim Vergleich steht $\\frac{\\pi}{4}$ oben und unten und kürzt sich. Ein Kilogramm Späne ist doppelt bezahlt: als Stahl und beim Zerspanen. Der Ring kostet dafür ein weiteres Teil und das Fügen.',
    examples: [
      {
        chemTask: `Eine Welle Ø\u00a0${withUnit(COLLAR[1].d, 'mm')} ist ${withUnit(LONG, 'mm')} lang, davon sind ${withUnit(COLLAR[0].l, 'mm')} Bund mit Ø\u00a0${withUnit(BIG, 'mm')}. Wie viel vom Rundstahl Ø\u00a0${withUnit(BIG, 'mm')} wird zu Spänen?`,
        lines: [
          { label: 'Stehen bleibt:', latex: T`\frac{${BIG}^2 \cdot ${COLLAR[0].l} + ${COLLAR[1].d}^2 \cdot ${COLLAR[1].l}}{${BIG}^2 \cdot ${LONG}} = ${num(kept, 3)}` },
          { label: 'Der Rest sind Späne:', latex: T`1 - ${num(kept, 3)} = ${num(chips, 3)}` },
          { label: `Also ${withUnit(chips * 100, '%', 1)}.` },
        ],
      },
      {
        chemTask: `Das Rohteil wiegt ${withUnit(STOCK_KG, 'kg')}. Stahl kostet ${moneyTex(STEEL)}, das Zerspanen ${moneyTex(CUTTING)} je Kilogramm. Ein aufgesetzter Ring kostet ${moneyTex(RING)} mehr. Lohnt er sich?`,
        lines: [
          { label: 'Späne je Welle:', latex: T`${num(chips, 3)} \cdot ${num(STOCK_KG)} \approx ${num(WASTE)}\,\text{kg}` },
          { label: 'Preis je Kilogramm Späne in Euro:', latex: T`${moneyNumber(STEEL)} + ${moneyNumber(CUTTING)} = ${moneyNumber(STEEL + CUTTING)}` },
          { label: 'Kosten je Welle in Euro:', latex: T`${num(WASTE)} \cdot ${moneyNumber(STEEL + CUTTING)} \approx ${moneyNumber(WASTE * (STEEL + CUTTING), 2)}` },
          { label: 'Das ist mehr, als der Ring kostet. Er lohnt sich.' },
        ],
      },
    ],
    errors: ['kon-mis-sp-vollem', 'kon-span-durchmesser', 'kon-span-rest', 'kon-span-laenge', 'kon-span-basis', 'kon-span-rohteil', 'kon-span-kosten'],
  },
  {
    id: 'kon-grundloch',
    topic: SPAN,
    title: 'Gewinde im Grundloch',
    level: 1,
    figures: [holePlayId()],
    rules: [],
    formulas: [],
    memo: 'Das Kernloch reicht tiefer als das Gewinde und endet in einem Kegel. Noch besser ist ein Durchgangsloch.',
    note: 'Ein Gewindebohrer ist vorn angeschrägt, das nennt man Anschnitt. Dort schneidet er keine vollen Gänge. Darum lässt man unter dem Gewinde einen Auslauf frei. Das Kernloch ist enger als der Nenndurchmesser, sonst fehlt der Werkstoff für die Gänge. Der Kegel kommt von der Spitze des Spiralbohrers.',
    when: 'Ein Durchgangsloch geht nur, wenn die Rückseite frei ist und nichts auslaufen kann.',
    examples: [
      { chemTask: 'In einer Zeichnung reicht das Gewinde bis zum ebenen Boden des Lochs. Was fehlt?', lines: [{ label: 'Der Auslauf: Das Kernloch muss tiefer sein als das Gewinde.' }, { label: 'Der Kegel: Ein gebohrtes Loch hat keinen ebenen Boden.' }] },
      { chemTask: 'Warum ist ein Durchgangsloch einfacher?', lines: [{ label: 'Späne fallen durch, der Gewindebohrer läuft hinten heraus, und niemand muss auf die Tiefe achten.' }] },
    ],
    errors: ['kon-mis-sp-grund', 'kon-mis-sp-flach', 'kon-mis-sp-tiefer', 'kon-mis-sp-durchgang', 'kon-mis-sp-kernloch'],
  },
  {
    id: 'kon-grundlochtiefe',
    topic: SPAN,
    title: 'Tiefe eines Grundlochs rechnen',
    level: 1,
    figures: [holeId(10, 20, WALL, 'gut', 'masse')],
    rules: [],
    formulas: [T`\text{Kernlochtiefe} = \text{Gewindelänge} + \text{Auslauf}`, T`\text{Kegelhöhe} \approx 0{,}3 \cdot \text{Kernlochdurchmesser}`],
    memo: 'Von oben nach unten: Gewinde, Auslauf, Kegel. Die Kernlochtiefe endet, wo der Kegel beginnt.',
    note: 'Den Auslauf nennt die Aufgabe. Ob die Wand dick genug ist, entscheidet erst die Spitze des Kegels.',
    examples: [
      {
        chemTask: `M10, ${withUnit(20, 'mm')} nutzbares Gewinde, Auslauf ${withUnit(M10.runout, 'mm')}, Kernloch Ø\u00a0$${D_CORE}\\,\\text{mm}$. Wie tief reicht die Bohrspitze?`,
        lines: [
          { label: 'Kernlochtiefe:', latex: T`20 + ${M10.runout} = ${num(core)}\,\text{mm}` },
          { label: 'Kegel:', latex: T`0{,}3 \cdot ${D_CORE} = ${num(cone)}\,\text{mm}` },
          { label: 'Zusammen:', latex: T`${num(core)} + ${num(cone)} = ${num(full)}\,\text{mm}` },
        ],
      },
      {
        chemTask: `Die Wand ist ${withUnit(WALL, 'mm')} dick, unter der Spitze sollen ${withUnit(REST, 'mm')} stehen bleiben. Wie lang darf das Gewinde höchstens werden?`,
        lines: [{ label: 'Alles abziehen, was kein Gewinde ist:', latex: T`${WALL} - ${REST} - ${num(cone)} - ${M10.runout} = ${num(longest)}\,\text{mm}` }],
      },
    ],
    errors: ['kon-loch-ohne-auslauf', 'kon-loch-abgezogen', 'kon-loch-kegel-dabei', 'kon-loch-kegel-vergessen', 'kon-loch-kegel-nenn', 'kon-loch-kegel-halb', 'kon-loch-kegel-ganz', 'kon-loch-wand', 'kon-loch-tiefe-rest'],
  },
  {
    id: 'kon-zentrierformen',
    topic: SPAN,
    title: 'Zentrierbohrung: wann und welche Form',
    level: 1,
    figures: [centresId()],
    rules: [],
    formulas: [],
    memo: 'Nötig, wenn ein Teil zwischen zwei Spitzen genau laufen soll. R ist gewölbt, A gerade, B und C sind gerade mit Schutzsenkung.',
    note: 'Auf der Lauffläche sitzt die Spitze der Maschine. Bekommt sie eine Delle, läuft das Teil unrund. Bei B und C liegt sie hinter einer Senkung, ein Stoß trifft dann nur den Rand.',
    examples: [
      { chemTask: 'Eine lange Welle wird gedreht, verschickt und später zwischen Spitzen geschliffen. Was siehst du vor?', lines: [{ label: 'Zentrierbohrungen an beiden Enden, und zwar mit Schutzsenkung. Ihre Laufflächen werden nach dem Transport noch gebraucht.' }] },
      { chemTask: 'Eine kurze Buchse wird im Drehfutter fertig gedreht. Braucht sie Zentrierbohrungen?', lines: [{ label: 'Nein. Keine Spitze würde sie benutzen, sie wären nur ein Arbeitsgang mehr.' }] },
    ],
    errors: ['kon-mis-sp-zentr-immer', 'kon-mis-sp-zentr-form', 'kon-mis-sp-schutz'],
  },
  {
    id: 'kon-zentrierrechnung',
    topic: SPAN,
    title: 'Größe einer Zentrierbohrung',
    level: 1,
    figures: [centreLoadId],
    rules: [],
    formulas: [T`d_1 \approx 1{,}15 \cdot \sqrt{(F_{G1} + 2{,}5 \cdot a \cdot f \cdot R_m) \cdot \frac{2{,}9}{R_m}}`],
    memo: 'Halbes Gewicht einsetzen, Schnittkraft dazuzählen, Wurzel ziehen, zur nächsten Größe aufrunden.',
    note: '$F_{G1}$ ist die Gewichtskraft an einer Spitze in $\\text{N}$, $a$ die Schnitttiefe und $f$ der Vorschub in $\\text{mm}$, $R_m$ die Zugfestigkeit in $\\text{N/mm}^2$. Mehr Gewicht, Schnitttiefe oder Vorschub verlangen eine größere Bohrung, ein festerer Werkstoff erlaubt eine kleinere.',
    examples: [
      {
        chemTask: `Eine Welle hat ${withUnit(WEIGHT, 'N')} Gewichtskraft, $a = 2\\,\\text{mm}$, $f = 0{,}3\\,\\text{mm}$, $R_m = ${CUT.rm}\\,\\text{N/mm}^2$. Vorrätig sind $2{,}5$, $3{,}15$ und $4\\,\\text{mm}$.`,
        lines: [
          { label: 'Zwei Spitzen teilen sich das Gewicht:', latex: T`F_{G1} = \frac{${WEIGHT}}{2} = ${HALF}\,\text{N}` },
          { label: 'Schnittkraft in der Klammer:', latex: T`2{,}5 \cdot 2 \cdot 0{,}3 \cdot ${CUT.rm} = ${num(cutting)}\,\text{N}` },
          { label: 'Einsetzen:', latex: T`d_1 \approx 1{,}15 \cdot \sqrt{(${HALF} + ${num(cutting)}) \cdot \frac{2{,}9}{${CUT.rm}}} \approx ${num(d1)}\,\text{mm}` },
          { label: `Die nächste Größe darüber ist ${withUnit(nextSize(d1)!, 'mm')}.` },
        ],
      },
      {
        chemTask: 'Dieselbe Welle wird mit doppeltem Vorschub gedreht. Reicht die Bohrung noch?',
        lines: [
          { label: 'Die Schnittkraft verdoppelt sich, das Gewicht bleibt:', latex: T`d_1 \approx 1{,}15 \cdot \sqrt{(${HALF} + ${num(cuttingFast)}) \cdot \frac{2{,}9}{${CUT.rm}}} \approx ${num(d1Fast)}\,\text{mm}` },
          { label: `Nein, jetzt sind ${withUnit(nextSize(d1Fast)!, 'mm')} nötig.` },
        ],
      },
    ],
    errors: ['kon-mis-sp-zentr-klein', 'kon-mis-sp-zentr-last', 'kon-zentrier-gewicht', 'kon-zentrier-masse', 'kon-zentrier-faktor', 'kon-zentrier-schnitt', 'kon-zentrier-nur-gewicht', 'kon-zentrier-wurzel', 'kon-zentrier-quadrat', 'kon-zentrier-abrunden', 'kon-zentrier-gross'],
  },
  {
    id: 'kon-freistich',
    topic: SPAN,
    title: 'Freistich: drei Gründe',
    level: 1,
    figures: [shoulderPlayId()],
    rules: [],
    formulas: [],
    memo: 'Kleine Rille in der Innenecke eines Wellenabsatzes. Die Scheibe läuft frei aus, die Kerbwirkung sinkt, das Gegenstück liegt an.',
    note: 'Kerbwirkung heißt: In einer scharfen Ecke häuft sich die Spannung, und Risse beginnen. Die scharfe Ecke hält also nicht mehr aus, sondern weniger. Eine große Rundung wäre zwar weich, aber der aufgeschobene Ring bliebe daran hängen.',
    when: 'Nur dort, wo geschliffen wird oder ein Teil genau an der Schulter anliegen muss. An die Außenkante gehört er nie.',
    examples: [
      { chemTask: 'Ein Lager sitzt schief, weil sein Innenring auf einer Rundung aufsitzt. Was hilft?', lines: [{ label: 'Ein Freistich statt der Rundung. Dann kommt der Ring bis an die Schulter.' }] },
      { chemTask: 'Ein Kollege lässt den Freistich weg, weil die Rille Querschnitt kostet. Was sagst du?', lines: [{ label: 'Der Querschnitt sinkt nur wenig. In der scharfen Ecke steigt die Spannung viel mehr an, und die Scheibe käme nicht bis ans Ende.' }] },
    ],
    errors: ['kon-mis-sp-ort', 'kon-mis-sp-schwaecht', 'kon-mis-sp-rundung', 'kon-mis-sp-zweck', 'kon-mis-sp-immer'],
  },
  {
    id: 'kon-freistichform',
    topic: SPAN,
    title: 'Form E, Form F und Gewindefreistich',
    level: 1,
    figures: [shouldersId],
    rules: [],
    formulas: [],
    memo: 'Form E: nur der Mantel wird geschliffen. Form F: Mantel und Schulter. Am Ende eines Gewindes steht eine andere Rille.',
    note: 'Der Mantel ist die runde Außenfläche, die Schulter die flache Stirnfläche am Absatz. Der Freistich nach DIN 509 gehört zum Schleifen. Der Gewindefreistich nach DIN 76 gehört zum Gewinde, außen in Form A und B, innen in Form C und D. Mehr Rille als nötig ist kein Vorteil.',
    examples: [
      { chemTask: 'Ein Lager liegt an einer geschliffenen Schulter an. Welche Form?', lines: [{ label: 'Zwei Flächen werden geschliffen, also Form F.' }] },
      { chemTask: 'Auf dem geschliffenen Zapfen läuft ein Dichtring, die Schulter bleibt gedreht. Welche Form?', lines: [{ label: 'Nur der Mantel wird geschliffen, also Form E.' }] },
    ],
    errors: ['kon-mis-sp-ef', 'kon-mis-sp-din76'],
  },
  {
    id: 'kon-schleifen',
    topic: SPAN,
    title: 'Schleifflächen: vorstehend und zugänglich',
    level: 2,
    figures: [turnTilesId([{ id: 'vorstehen', side: 'gut' }, { id: 'vorstehen', side: 'schlecht' }, { id: 'zugang', side: 'gut' }, { id: 'zugang', side: 'schlecht' }])],
    rules: [],
    formulas: [],
    memo: 'Was geschliffen wird, steht etwas vor und ist auf einer Seite offen. Dann genügt eine große, billige Scheibe.',
    note: 'Eine Schleifscheibe ist breit und groß. Steht die Fläche vor, darf die Scheibe an beiden Seiten überstehen und berührt nichts anderes. Liegt der Sitz eng zwischen zwei Bunden, braucht man eine schmale Sonderscheibe. Im Bild ist je links die gute und rechts die ungünstige Ausführung.',
    examples: [
      { chemTask: 'Auf einer glatten Welle soll nur ein kurzes Stück geschliffen werden. Was rätst du?', lines: [{ label: advice('vorstehen') }] },
      { chemTask: 'Ein geschliffener Sitz liegt zwischen zwei hohen Bunden. Was rätst du?', lines: [{ label: advice('zugang') }] },
    ],
    errors: ['kon-mis-sp-buendig', 'kon-mis-sp-zugang'],
  },
]
