import { AM_CATEGORIES, AM_OFFERS, PLASTICS, type PrintJob, amCategory, amProcess, layerCount, layerRange, limitLength, printCost, printTime, shareOf, structure, tier, tolerance, toolLimit } from '../kon/additive.ts'
import { curvesId, principleRunId, pyramidId, slopePlayId, toolCostsId, wayId } from '../kon/amFigures.ts'
import { moneyNumber, numberTex } from '../kon/format.ts'
import { type Rational, rat, ratToNumber } from '../rational.ts'
import type { Card } from './cards.ts'

// Lernkarten „Additive Fertigungsverfahren“ (M15 Schritt 9). Schichten, Zeiten, Toleranzen und Kosten rechnet die Engine (kon/additive.ts); alle
// Zahlen sind erfunden (dieselben wie in kon/errorRulesDruck.ts).

const TOPIC = 'kon-additiv'
const T = String.raw
const num = (x: Rational | number, digits = 3) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)

// Teil 36 mm hoch, Schicht 0,2 mm; Druck 45 min bei 0,2 mm; Düse 0,4 mm
const [H, LAYER, T0, NOZZLE] = [36, 0.2, 45, 0.4]
const range = layerRange(NOZZLE)
// Toleranz ±0,3 %, mindestens ±0,3 mm
const [P, LEAST] = [0.3, 0.3]
const JOB: PrintJob = { hours: 2.5, rate: 20, grams: 40, perKilo: 30 }
const [TOOL, MOULDED, PRINT] = [6000, 2, 14]
const limit = toolLimit(TOOL, rat(PRINT), MOULDED)

export const KON_ADDITIV_CARDS: readonly Card[] = [
  {
    id: 'kon-druck-ablauf',
    topic: TOPIC,
    title: 'Vom Modell zum gedruckten Teil',
    level: 1,
    figures: [wayId()],
    rules: [],
    formulas: [],
    memo: 'Additiv heißt: Das Teil wächst Schicht für Schicht. Es gehört zum Urformen, denn vorher gibt es nur formlosen Stoff.',
    note: 'Die Zeichnung wird als Netz aus Dreiecken gespeichert (STL). Der Slicer schneidet es in Schichten und schreibt die Wege der Düse auf. Nach dem Druck kommen Stützen, Pulver- oder Harzreste ab, genaue Flächen bearbeitet man nach.',
    examples: [
      { chemTask: 'Wo entscheidet sich, wie dick eine Schicht wird?', lines: [{ label: 'Die Zeichnung legt nur die Form fest' }, { label: 'Der Slicer teilt sie in Schichten und legt dabei die Dicke fest' }] },
      { chemTask: 'Warum ist 3D-Druck kein Fügen?', lines: [{ label: 'Fügen verbindet Teile, die es schon gibt' }, { label: 'Hier beginnt man mit Draht, Pulver oder Harz: Urformen' }] },
    ],
    errors: ['kon-mis-ad-ablauf', 'kon-mis-ad-gruppe', 'kon-mis-ad-fertig'],
  },
  {
    id: 'kon-druck-verfahren',
    topic: TOPIC,
    title: 'Sechs Arten zu drucken',
    level: 1,
    figures: AM_CATEGORIES.map((c) => principleRunId(c.id)),
    rules: [],
    formulas: [],
    memo: 'Zwei Fragen genügen: Womit beginnt es (Draht, Harz, Pulver), und was macht den Werkstoff fest (Abkühlen, Licht, Klebstoff)?',
    note: AM_CATEGORIES.map((c) => `${c.name}: ${c.does}.`).join('\n'),
    examples: [
      { chemTask: 'Ein Pulverbett, darüber ein Druckkopf mit Bindemittel. Welche Kategorie?', lines: [{ label: 'Beginnt mit Pulver: PBF oder Binder Jetting' }, { label: 'Fest wird es durch Klebstoff, nicht durch Wärme' }, { label: `Also ${amCategory('bjt').name}` }] },
      { chemTask: 'Wozu gehören SLA und Polyjet?', lines: [{ label: 'Beide beginnen mit Harz und härten es mit UV-Licht' }, { label: `SLA: Harz im Becken, ${amCategory(amProcess('sla').category).name}` }, { label: `Polyjet: Harz in Tropfen, ${amCategory(amProcess('polyjet').category).name}` }] },
    ],
    errors: ['kon-mis-ad-pulver', 'kon-mis-ad-harz', 'kon-mis-ad-duese', 'kon-mis-ad-prinzip'],
  },
  {
    id: 'kon-druck-wahl',
    topic: TOPIC,
    title: 'Welches Verfahren wofür?',
    level: 2,
    figures: [principleRunId('pbf')],
    rules: [],
    formulas: [],
    memo: 'Streiche zuerst, was das Verfahren nicht kann. Stützen braucht man überall dort, wo unter dem Überhang nichts trägt.',
    note: `${Object.values(AM_OFFERS).map((o) => `${o.name}: ${o.plus}.`).join('\n')}\nOhne Stützen: Kunststoffpulver und Sand, denn sie tragen das Teil. Mit Stützen: FDM, SLA und Metall im Pulverbett. Heißes Metall verzieht sich, die Stützen halten es fest und leiten Wärme ab.\nFDM-Teile sind quer zu den Schichten schwächer.`,
    examples: [
      { chemTask: 'Ein verschlungener Luftkanal aus Polyamid. Welches Verfahren?', lines: [{ label: 'Innen kommt man nicht mehr hin, also darf es keine Stützen geben' }, { label: 'Zäher Kunststoff im Pulverbett: SLS' }] },
      { chemTask: 'An einer großen Stahlwelle fehlt Werkstoff. Welches Verfahren?', lines: [{ label: 'Es soll auf ein vorhandenes Teil aufgetragen werden' }, { label: 'Metall direkt am Teil schmelzen: Auftragschweißen (DED)' }] },
    ],
    errors: ['kon-mis-ad-stuetzen', 'kon-mis-ad-metall', 'kon-mis-ad-wahl', 'kon-mis-ad-richtung'],
  },
  {
    id: 'kon-druck-kunststoffe',
    topic: TOPIC,
    title: 'Kunststoffe für den Strangdruck',
    level: 1,
    figures: [pyramidId()],
    rules: [],
    formulas: [],
    memo: 'Unten PLA und ABS, in der Mitte PA und PC, oben PEEK und PEI. Links teilkristallin, rechts amorph.',
    note: 'Nach oben halten die Kunststoffe mehr Hitze und Last aus und werden teurer: Schon der Draht kostet mehr, und er wird erst bei höherer Temperatur weich genug, das braucht eine bessere Maschine. Amorph heißt, die Ketten liegen ungeordnet; teilkristallin heißt, ein Teil davon liegt geordnet. Nimm die niedrigste Stufe, die reicht.',
    examples: [
      { chemTask: 'Ordne PC ein.', lines: [{ label: `Stufe: ${tier('technisch').name}` }, { label: `Aufbau: ${structure('amorph').name}, wie ${PLASTICS.filter((p) => p.structure === 'amorph' && p.id !== 'pc').map((p) => p.name).join(' und ')}` }] },
      { chemTask: 'Eine Klammer sitzt direkt am heißen Auspuff. PLA oder PEEK?', lines: [{ label: 'PLA wird schon bei wenig Wärme weich' }, { label: 'PEEK hält große Hitze aus, hier lohnt sich der Preis' }] },
    ],
    errors: ['kon-mis-ad-stufe', 'kon-mis-ad-amorph', 'kon-mis-ad-temperatur', 'kon-mis-ad-teuer', 'kon-mis-ad-besser'],
  },
  {
    id: 'kon-druck-kosten',
    topic: TOPIC,
    title: 'Was kostet ein Druck?',
    level: 2,
    figures: [curvesId(), toolCostsId(TOOL, MOULDED, PRINT, true)],
    rules: [],
    formulas: [T`\text{Kosten} = \text{Maschine} + \text{Werkstoff}`, T`\text{Maschine} = \text{Zeit} \cdot \text{Preis je Stunde}`, T`\text{Werkstoff} = \text{Masse} \cdot \text{Preis je Kilogramm}`, T`\text{gleich teuer bei} \quad n = \frac{\text{Werkzeug}}{\text{Ersparnis je Stück}}`],
    memo: 'Ohne Werkzeug kostet jedes gedruckte Stück fast gleich viel. Spritzgießen lohnt sich, sobald die Ersparnis je Stück das Werkzeug bezahlt hat.',
    note: 'Die Zeit auf der Maschine ist meist der größte Posten. Rechne Minuten in Stunden um und Gramm in Kilogramm.',
    examples: [
      {
        chemTask: T`Ein Druck dauert $2\,\text{h}$ $30\,\text{min}$ zu $20$ € je Stunde und braucht $40\,\text{g}$ zu $30$ € je Kilogramm.`,
        lines: [{ label: 'Zeit und Masse umrechnen', latex: T`2\,\text{h}\;30\,\text{min} = ${num(JOB.hours)}\,\text{h}, \quad 40\,\text{g} = ${num(JOB.grams / 1000)}\,\text{kg}` }, { label: 'Beide Posten in Euro', latex: T`${num(JOB.hours)} \cdot ${JOB.rate} + ${num(JOB.grams / 1000)} \cdot ${JOB.perKilo} = ${moneyNumber(printCost(JOB))}` }],
      },
      {
        chemTask: T`Gedruckt kostet ein Teil $${PRINT}$ €, gespritzt $${MOULDED}$ € und dazu einmal $${TOOL}$ € für das Werkzeug. Wann lohnt sich das Werkzeug?`,
        lines: [{ label: 'Ersparnis je Stück in Euro', latex: T`${PRINT} - ${MOULDED} = ${PRINT - MOULDED}` }, { label: 'So viele Stücke bezahlen das Werkzeug', latex: T`\frac{${TOOL}}{${PRINT - MOULDED}} = ${num(limit)}` }],
      },
    ],
    errors: ['kon-mis-ad-serie', 'kon-mis-ad-stueck', 'kon-mis-ad-umwandeln', 'kon-druckkosten-ohne', 'kon-druckkosten-gramm', 'kon-druckkosten-zeit', 'kon-druckkosten-nur', 'kon-druckkosten-angefangen', 'kon-werkzeug-ohne', 'kon-werkzeug-summe', 'kon-werkzeug-guss', 'kon-werkzeug-gedruckt', 'kon-werkzeug-weg', 'kon-werkzeug-einmal'],
  },
  {
    id: 'kon-druck-schichten',
    topic: TOPIC,
    title: 'Schichtdicke, Anzahl und Druckzeit',
    level: 1,
    figures: [slopePlayId()],
    rules: [],
    formulas: [T`n = \frac{H}{h}`, T`t \approx t_0 \cdot \frac{h_0}{h}`],
    memo: 'Halb so dicke Schichten: doppelt so viele, etwa doppelte Zeit, halb so hohe Stufen.',
    note: 'Dabei ist $H$ die Höhe auf dem Druckbett, $h$ die Schichtdicke, $t_0$ die Zeit bei der alten Schichtdicke $h_0$. Als Faustregel ist eine Schicht mindestens $20\\,\\%$ und höchstens $75\\,\\%$ so dick, wie die Düse breit ist.',
    examples: [
      { chemTask: T`Ein Teil ist $${H}\,\text{mm}$ hoch, die Schicht $${num(LAYER)}\,\text{mm}$ dick. Wie viele Schichten sind es?`, lines: [{ label: 'Höhe durch Schichtdicke', latex: T`\frac{${H}}{${num(LAYER)}} = ${num(layerCount(H, LAYER))}` }] },
      { chemTask: T`Mit $${num(LAYER)}\,\text{mm}$ dauert der Druck $${T0}\,\text{min}$. Und mit $0{,}1\,\text{mm}$?`, lines: [{ label: 'Dünnere Schichten, also mehr davon und längere Zeit' }, { label: 'Verhältnis umgekehrt zur Dicke', latex: T`${T0} \cdot \frac{${num(LAYER)}}{0{,}1} = ${num(printTime(T0, LAYER, 0.1))}\,\text{min}` }] },
      { chemTask: T`Welche Schichten passen zu einer Düse von $${num(NOZZLE)}\,\text{mm}$?`, lines: [{ label: 'Dünnste', latex: T`0{,}2 \cdot ${num(NOZZLE)} = ${num(range.min)}\,\text{mm}` }, { label: 'Dickste', latex: T`0{,}75 \cdot ${num(NOZZLE)} = ${num(range.max)}\,\text{mm}` }] },
    ],
    errors: ['kon-schichtzahl-mal', 'kon-schichtzahl-komma', 'kon-schichtzahl-duese', 'kon-schichtzahl-breite', 'kon-schichtzahl-umgekehrt', 'kon-druckzeit', 'kon-druckzeit-gleich', 'kon-druckzeit-aufschlag', 'kon-druckzeit-quadrat', 'kon-duese-ganz', 'kon-duese-vertauscht', 'kon-duese-geteilt', 'kon-duese-abzug', 'kon-mis-ad-schicht', 'kon-mis-ad-schnell', 'kon-mis-ad-stufen'],
  },
  {
    id: 'kon-druck-toleranz',
    topic: TOPIC,
    title: 'Wie genau druckt ein Drucker?',
    level: 2,
    figures: [],
    rules: [],
    formulas: [T`T = \text{größerer Wert von} \quad p \cdot L \quad \text{und} \quad T_{\min}`, T`L = \frac{T_{\min}}{p}`],
    memo: 'Kurze Maße: Es gilt der Mindestwert. Lange Maße: Es gilt der Anteil. Passen zwei gedruckte Teile ineinander, weichen beide ab.',
    note: 'Dabei ist $p$ der Anteil in Prozent, $L$ die Länge und $T_{\\min}$ der Mindestwert. Für eine enge Passung lässt man Spiel oder druckt etwas zu knapp und arbeitet nach. Die Werte nennt der Hersteller, oder man misst ein Probestück.',
    examples: [
      { chemTask: T`Der Drucker hält $\pm${num(P)}\,\%$, mindestens $\pm${num(LEAST)}\,\text{mm}$. Was gilt für $60\,\text{mm}$, was für $200\,\text{mm}$?`, lines: [{ label: 'Kurzes Maß: Der Anteil ist kleiner als der Mindestwert', latex: T`\frac{${num(P)}}{100} \cdot 60 = ${num(shareOf(P, 60))}\,\text{mm}` }, { label: `Also gilt der Mindestwert $\\pm${num(tolerance(P, LEAST, 60))}\\,\\text{mm}$` }, { label: 'Langes Maß: Der Anteil ist größer', latex: T`\frac{${num(P)}}{100} \cdot 200 = ${num(tolerance(P, LEAST, 200))}\,\text{mm}` }] },
      { chemTask: 'Ab welcher Länge zählt bei diesem Drucker der Anteil?', lines: [{ label: 'An der Grenze sind beide Werte gleich groß', latex: T`\frac{${num(LEAST)}}{${num(P)}} \cdot 100 = ${num(limitLength(P, LEAST))}\,\text{mm}` }] },
    ],
    errors: ['kon-toleranz-mindest', 'kon-toleranz-immer', 'kon-toleranz-summe', 'kon-toleranz-prozent', 'kon-toleranz-grenze-hundert', 'kon-toleranz-grenze-umgekehrt', 'kon-toleranz-grenze-mal', 'kon-spiel-eins', 'kon-spiel-doppelt', 'kon-spiel-halb', 'kon-mis-ad-genau'],
  },
]
