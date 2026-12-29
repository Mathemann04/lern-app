import { assetId, costLinesId, costPlayId, machinesId, piecesId } from '../kon/costFigures.ts'
import { EXAMPLE, EXAMPLE_LINES, type Machine, crossover, depreciation, fixedCosts, interest, lineOf, perPiece, unitCents, yearlyCents } from '../kon/costs.ts'
import { centNumber, centTex, countTex, euroTex, moneyNumber, moneyTex, numberTex, pieceTex } from '../kon/format.ts'
import { isInteger, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2), Wissenskarten mit durchgerechnetem Beispiel. Alle Zahlen rechnet die
// Engine (kon/costs.ts, Beispielpaar EXAMPLE). Formeln wie in der Vorlesung (GL 16, 17), jedes Zeichen erklärt; „FK“ und „VK“ stehen nur in
// der Formel der Grenzstückzahl, im Text immer ausgeschrieben.

const KOSTEN = 'kon-kosten'
const T = String.raw
const { a: A, b: B, rate } = EXAMPLE
const { a, b } = EXAMPLE_LINES
const LIMIT = crossover(a, b)!
const limitCount = countTex(LIMIT)

const afaLatex = (m: Machine) => T`\frac{${numberTex(m.price)}}{${m.years}} = ${numberTex(depreciation(m))}`
const zinsLatex = (m: Machine, r = rate) => T`${numberTex(r / 100)} \cdot \frac{${numberTex(m.price)}}{2} = ${numberTex(interest(m, r))}`
const fixLatex = (m: Machine, r = rate) => T`${numberTex(depreciation(m))} + ${numberTex(interest(m, r))} + ${numberTex(m.other)} = ${numberTex(fixedCosts(m, r))}`
const limitLatex = (x: typeof a, y: typeof b) => T`\frac{${numberTex(y.fixed)} - ${numberTex(x.fixed)}}{${centNumber(x.unit)} - ${centNumber(y.unit)}} ${isInteger(crossover(x, y)!) ? '=' : '\\approx'} ${numberTex(ratToNumber(crossover(x, y)!), 0)}`
const pieceLatex = (line: typeof a, count: number) => T`\frac{${numberTex(line.fixed)}}{${numberTex(count)}} + ${centNumber(line.unit)} \approx ${moneyNumber(perPiece(line, count), 2)}`
const total = (line: typeof a, count: number) => euroTex(yearlyCents(line, count) / 100)

// Löhne um 10 % höher
const dearer = (m: Machine): Machine => ({ ...m, labour: (m.labour * 11) / 10 })
const [a10, b10] = [lineOf(dearer(A), rate), lineOf(dearer(B), rate)]

export const KON_KOSTEN_CARDS: readonly Card[] = [
  {
    id: 'kon-kostenarten',
    topic: KOSTEN,
    title: 'Fixkosten und variable Kosten',
    level: 1,
    figures: [],
    rules: [],
    formulas: [T`\text{Fixkosten} = \text{Abschreibung} + \text{Zins} + \text{sonstige}`, T`\text{variable Kosten} = \text{Lohn} + \text{Material} + \text{Energie}`],
    memo: 'Fix ist, was im Jahr auch bei Stillstand anfällt. Variabel ist, was mit jedem Stück dazukommt.',
    note: 'Fixkosten stehen in Euro im Jahr, variable Kosten in Euro je Stück. Die beiden darf man nie direkt addieren.',
    examples: [
      {
        chemTask: 'Eine Maschine steht einen Monat still. Was kostet sie trotzdem?',
        lines: [{ label: 'Es laufen weiter: Abschreibung, Zins, Miete der Halle, Versicherung' }, { label: 'Es fallen weg: Material, Energie und Lohn für die Teile' }],
      },
      {
        chemTask: `Maschine A braucht je Stück ${centTex(A.labour)} Lohn, ${centTex(A.material)} Material und ${centTex(A.energy)} Energie. Wie hoch sind ihre variablen Kosten?`,
        lines: [{ label: 'Alles zusammenzählen, in Euro je Stück:', latex: T`${centNumber(A.labour)} + ${centNumber(A.material)} + ${centNumber(A.energy)} = ${centNumber(unitCents(A))}` }],
      },
    ],
    errors: ['kon-mis-ko-fix-variabel', 'kon-mis-ko-variabel-fix', 'kon-fix-teil', 'kon-var-teil'],
  },
  {
    id: 'kon-abschreibung',
    topic: KOSTEN,
    title: 'Abschreibung',
    level: 1,
    figures: [assetId(B.price, B.years)],
    rules: [],
    formulas: [T`\text{Abschreibung} = \frac{\text{Kaufpreis}}{\text{Nutzungsdauer}}`],
    memo: 'Der Kaufpreis wird gleichmäßig auf alle Jahre verteilt, in denen die Maschine arbeitet.',
    note: 'Bezahlt wird die Maschine beim Kauf. Die Abschreibung ist keine Zahlung, sie steht nur in der Rechnung des Betriebs. Je länger die Nutzungsdauer, desto kleiner der Betrag im Jahr.',
    examples: [
      {
        chemTask: `Maschine B kostet ${euroTex(B.price)} und arbeitet $${B.years}$ Jahre. Wie hoch ist die Abschreibung im Jahr?`,
        lines: [{ label: 'Kaufpreis durch Nutzungsdauer, in Euro im Jahr:', latex: afaLatex(B) }],
      },
      {
        chemTask: `Und wenn dieselbe Maschine $${B.years + 2}$ Jahre arbeitet?`,
        lines: [{ label: 'Mehr Jahre, kleinere Portionen:', latex: afaLatex({ ...B, years: B.years + 2 }) }],
      },
    ],
    errors: ['kon-abschreibung-halb', 'kon-abschreibung-zinssatz', 'kon-anschaffung-ganz', 'kon-mis-ko-abschreibung-zahlung', 'kon-mis-ko-dauer'],
  },
  {
    id: 'kon-zins',
    topic: KOSTEN,
    title: 'Kalkulatorischer Zins',
    level: 1,
    figures: [assetId(B.price, B.years)],
    rules: [],
    formulas: [T`Z = i \cdot \frac{\text{Kaufpreis}}{2}`],
    memo: 'Zinssatz mal halber Kaufpreis, denn im Mittel steckt nur die Hälfte des Geldes in der Maschine.',
    note: 'Am Anfang steckt der ganze Kaufpreis in der Maschine, am Ende nichts mehr. $Z$ ist der Zins im Jahr, $i$ der Zinssatz als Dezimalzahl ($8\\,\\% = 0{,}08$). Den Zins rechnet man auch, wenn die Maschine aus eigenem Geld bezahlt ist: Anderswo hätte das Geld Ertrag gebracht.',
    examples: [
      {
        chemTask: `Maschine B kostet ${euroTex(B.price)}, der Zinssatz beträgt $${rate}\\,\\%$. Wie hoch ist der kalkulatorische Zins im Jahr?`,
        lines: [{ label: 'Zinssatz mal halber Kaufpreis, in Euro im Jahr:', latex: zinsLatex(B) }],
      },
      {
        chemTask: `Wie hoch sind alle Fixkosten von B, wenn noch ${euroTex(B.other)} sonstige dazukommen?`,
        lines: [{ label: 'Abschreibung, Zins und sonstige, in Euro im Jahr:', latex: fixLatex(B) }],
      },
    ],
    errors: ['kon-zins-voll', 'kon-zins-dauer', 'kon-zins-abschreibung', 'kon-mis-ko-zins-kredit', 'kon-mis-ko-wert-bleibt'],
  },
  {
    id: 'kon-stueckkosten',
    topic: KOSTEN,
    title: 'Kosten im Jahr und je Stück',
    level: 1,
    figures: [piecesId(a, [5000, 10_000, 20_000])],
    rules: [],
    formulas: [
      T`\begin{aligned}\text{Kosten im Jahr} &= \text{Fixkosten}\\ &\quad + n \cdot \text{variable Kosten}\end{aligned}`,
      T`\begin{aligned}\text{Kosten je Stück} &= \frac{\text{Fixkosten}}{n}\\ &\quad + \text{variable Kosten}\end{aligned}`,
    ],
    memo: 'Mehr Stück machen das einzelne Stück billiger, weil sich die Fixkosten auf mehr Teile verteilen.',
    note: '$n$ ist die Stückzahl im Jahr, die variablen Kosten zählen je Stück. Lohn, Material und Energie bleiben für jedes Stück gleich. Unter die variablen Kosten sinken die Kosten je Stück deshalb nie.',
    examples: [
      {
        chemTask: `A hat Fixkosten von ${euroTex(a.fixed)} im Jahr und variable Kosten von ${centTex(a.unit)} je Stück. Was kosten $20\\,000$ Stück im Jahr?`,
        lines: [{ label: 'Fixkosten einmal, variable Kosten für jedes Stück, in Euro:', latex: T`${numberTex(a.fixed)} + 20\,000 \cdot ${centNumber(a.unit)} = ${numberTex(yearlyCents(a, 20_000) / 100)}` }],
      },
      {
        chemTask: 'Was kostet dann ein Stück? Und bei $40\\,000$ Stück?',
        lines: [{ label: 'Bei $20\\,000$ Stück, in Euro:', latex: pieceLatex(a, 20_000) }, { label: 'Bei $40\\,000$ Stück, in Euro:', latex: pieceLatex(a, 40_000) }, { label: `Nur der Anteil der Fixkosten hat sich halbiert, die ${centTex(a.unit)} bleiben.` }],
      },
    ],
    errors: ['kon-ohne-fix', 'kon-ohne-var', 'kon-ohne-menge', 'kon-fix-mal', 'kon-stueck-kehrwert', 'kon-stueck-alles-teilt', 'kon-mis-ko-fix-sinkt', 'kon-mis-ko-var-sinkt', 'kon-mis-ko-stueck-fest'],
  },
  {
    id: 'kon-kostengeraden',
    topic: KOSTEN,
    title: 'Kostengeraden lesen',
    level: 1,
    figures: [costLinesId([a, b])],
    rules: [],
    formulas: [],
    memo: 'Anfang der Geraden = Fixkosten. Steigung = variable Kosten je Stück. Die tiefere Gerade ist billiger.',
    note: 'Nach rechts steht die Stückzahl, nach oben stehen die Kosten im Jahr. Eine Kostengerade beginnt nie bei $0$, denn Fixkosten fallen auch ohne ein einziges Teil an. Hohe Fixkosten heißen nicht steil.',
    examples: [
      {
        chemTask: 'B beginnt höher als A, steigt aber flacher. Was sagt das über B?',
        lines: [{ label: 'Höherer Anfang: B hat die größeren Fixkosten' }, { label: 'Flacher: B hat die kleineren variablen Kosten' }],
      },
      {
        chemTask: 'Zwei Geraden sind gleich steil. Wo schneiden sie sich?',
        lines: [{ label: 'Nirgends: Je Stück kostet beides gleich viel, der Unterschied der Fixkosten bleibt immer' }],
      },
    ],
    errors: ['kon-mis-ko-gerade-null', 'kon-mis-ko-steigung', 'kon-mis-ko-diagramm'],
  },
  {
    id: 'kon-grenzstueckzahl',
    topic: KOSTEN,
    title: 'Grenzstückzahl',
    level: 1,
    figures: [costPlayId(a, b)],
    rules: [],
    formulas: [T`S_G = \frac{FK_1 - FK_2}{VK_2 - VK_1}`],
    memo: 'Mehrkosten im Jahr durch Ersparnis je Stück. So viele Teile braucht es, bis sich die teurere Maschine lohnt.',
    note: '$S_G$ ist die Grenzstückzahl in Stück im Jahr. $FK$ sind die Fixkosten im Jahr, $VK$ die variablen Kosten je Stück, $1$ und $2$ die beiden Maschinen. Oben und unten steht die Reihenfolge umgekehrt, sonst wird das Ergebnis negativ. Die Grenzstückzahl sagt nichts über den Gewinn, denn der Verkaufspreis kommt nicht vor.',
    examples: [
      {
        chemTask: `A: Fixkosten ${euroTex(a.fixed)} im Jahr, variabel ${centTex(a.unit)} je Stück. B: ${euroTex(b.fixed)} im Jahr, ${centTex(b.unit)} je Stück. Ab welcher Menge lohnt sich B?`,
        lines: [{ label: `Mehrkosten von B im Jahr: ${euroTex(b.fixed - a.fixed)}` }, { label: `Ersparnis von B je Stück: ${centTex(a.unit - b.unit)}` }, { label: 'Geteilt, in Stück im Jahr:', latex: limitLatex(a, b) }],
      },
      {
        chemTask: 'Warum ist das Ergebnis kein Geldbetrag?',
        lines: [{ label: 'Euro im Jahr geteilt durch Euro je Stück: Der Euro kürzt sich weg', latex: T`\frac{\text{Euro/Jahr}}{\text{Euro/Stück}} = \frac{\text{Stück}}{\text{Jahr}}` }],
      },
    ],
    errors: ['kon-grenz-einheit', 'kon-grenz-summe', 'kon-grenz-fixsumme', 'kon-grenz-eine', 'kon-grenz-vorzeichen', 'kon-grenz-mal', 'kon-rueck-ohne', 'kon-mis-ko-gewinn'],
  },
  {
    id: 'kon-maschinenwahl',
    topic: KOSTEN,
    title: 'Maschine empfehlen',
    level: 1,
    figures: [costLinesId([lineOf(A, rate), lineOf(B, rate)], 20_000)],
    rules: [],
    formulas: [],
    memo: 'Unter der Grenzstückzahl gewinnen kleine Fixkosten, darüber kleine variable Kosten. Danach die Kapazität prüfen.',
    note: 'Liegt die Menge dicht an der Grenzstückzahl, kosten beide fast gleich viel. Dann zählt die Begründung: Wächst die Menge, spricht das für die Maschine mit den kleinen variablen Kosten. Sinkt sie, für die andere.',
    when: 'Von Hand bedient für kleine Mengen, automatisiert für große.',
    examples: [
      {
        chemTask: `Die Grenzstückzahl liegt bei ${limitCount} im Jahr, geplant sind $20\\,000$. A schafft im Jahr ${countTex(A.capacity)}, B ${countTex(B.capacity)}. Was empfiehlst du?`,
        lines: [{ label: 'Die Menge liegt über der Grenzstückzahl, also ist B billiger' }, { label: `Probe: A ${total(a, 20_000)}, B ${total(b, 20_000)} im Jahr` }, { label: 'B schafft die Menge auch, also B' }],
      },
      {
        chemTask: `Geplant sind $15\\,000$ Stück, aber A schafft im Jahr nur $12\\,000$. Und jetzt?`,
        lines: [{ label: 'A wäre billiger, denn die Menge liegt unter der Grenzstückzahl' }, { label: 'A schafft sie aber nicht, also bleibt B' }],
      },
    ],
    errors: ['kon-mis-ko-seite', 'kon-kapazitaet', 'kon-mis-ko-kaufpreis', 'kon-mis-ko-automat', 'kon-mis-ko-knapp'],
  },
  {
    id: 'kon-grenze-verschieben',
    topic: KOSTEN,
    title: 'Was verschiebt die Grenzstückzahl?',
    level: 2,
    figures: [machinesId('fv', 0, a10, b10)],
    rules: [],
    formulas: [],
    memo: 'Es zählen nur Unterschiede. Was beide Maschinen gleich trifft, ändert die Grenzstückzahl nicht.',
    note: 'A wird von Hand bedient, B arbeitet automatisch. Höhere Löhne treffen A stärker: B spart je Stück mehr und lohnt sich schon bei weniger Teilen. Ein höherer Zinssatz oder Kaufpreis trifft B stärker: Sie lohnt sich erst bei mehr Teilen. Die geplante Menge ändert an der Grenzstückzahl nichts.',
    examples: [
      {
        chemTask: `Alle Löhne steigen um $10\\,\\%$. Bisher lag die Grenzstückzahl bei ${limitCount} im Jahr. Die Tabelle zeigt die neuen Kosten.`,
        lines: [{ label: `Ersparnis je Stück vorher ${centTex(a.unit - b.unit)}, jetzt ${pieceTex((a10.unit - b10.unit) / 100)}` }, { label: 'Neue Grenzstückzahl, in Stück im Jahr:', latex: limitLatex(a10, b10) }],
      },
      {
        chemTask: `Das Material wird für beide um ${moneyTex(0.2)} je Stück teurer. Was passiert?`,
        lines: [{ label: `Vorher ${centTex(a.unit)} und ${centTex(b.unit)}, jetzt ${centTex(a.unit + 20)} und ${centTex(b.unit + 20)}` }, { label: `Der Unterschied bleibt ${centTex(a.unit - b.unit)}, also bleibt auch die Grenzstückzahl` }],
      },
    ],
    errors: ['kon-mis-ko-verschieben', 'kon-mis-ko-gemeinsam'],
  },
]
