import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat, ratMul } from '../../rational.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import {
  type Bound,
  type GaussFigure,
  type TargetClass,
  TARGET_CLASSES,
  classKey,
  drawTarget,
  insideShare,
  percentLatex,
  percentText,
  sameClass,
  shareOf,
} from '../deviation.ts'
import { measuredLatex, pow10 } from '../digits.ts'
import { physErrorRule } from '../errorRules.ts'
import { fixedOf } from '../series.ts'
import { SITUATIONS, type Situation } from './messreihen.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Messabweichungen“ (M10 Schritt 1b-2b, docs/PHYSIK.md „Zufällige oder systematische Abweichung?“ und „Gauß-Kurve
// lesen“), vier Rechenarten:
// - „abweichung-art“: Ist die beschriebene Abweichung zufällig oder systematisch? (Vertiefung dazu: Was hilft? Klausurniveau
//   dazu: Was bewirkt sie bei Mittelwert und σ?) Nach der Antwort die passende Zielscheibe.
// - „zielscheibe“: Zielscheibe lesen (Grundlagen: Was zeigt die Scheibe?; Vertiefung: Welche Scheibe passt zum Gerät?)
// - „gauss-anteil“: Anteil der Messwerte in einem Bereich unter der Gauß-Kurve (Grundlagen x̄ ± kσ und umgekehrt der Bereich
//   zu 68, 95 oder 99,7 %; Vertiefung eine Seite oder ein Rand; Klausurniveau zwischen beliebigen Grenzen, mit Anzahl oder
//   mit σ aus einem Ergebnis für 95 bzw. 99,7 %)
// - „gauss-vergleich“: zwei Gauß-Kurven (Grundlagen: Welche Reihe streut stärker?; Vertiefung dazu: Welche hat eine
//   systematische Abweichung?; Klausurniveau dazu: Wie groß ist sie?)
// Typische Fehler aus PHYSIK.md: Mitteln beseitige auch systematische Abweichungen, zufällige ließen sich ganz vermeiden; die
// höhere Kurve gehöre zur größeren Streuung; dazu die Anteile verwechselt, nicht halbiert, Rest statt Bereich.

const T = String.raw
const PART = 'abweichungen'

export const ABWEICHUNGEN_CARDS = { art: 'phys-messabweichung', gauss: 'phys-gauss-kurve', anteile: 'phys-gauss-anteile' } as const

// ---------------------------------------------------------------- Beschreibungen von Abweichungen

export type DeviationKind = 'zufaellig' | 'systematisch'

export type Scenario = {
  readonly id: string
  readonly kind: DeviationKind
  // Ursache: Umwelt, Gerät, Verfahren oder wer misst
  readonly cause: 'umwelt' | 'geraet' | 'verfahren' | 'beobachter'
  readonly text: string
  // warum diese Art (Erklärung des ersten Schritts)
  readonly why: string
  // systematisch: was hilft (zufällig hilft immer oft messen und mitteln) und, als falsche Antwort, mitteln in den Worten der
  // Beschreibung (sonst wäre die einzige zugeschnittene Antwort immer die richtige)
  readonly remedy?: string
  readonly average?: string
  // systematisch: Die Abweichung wandert mit der Zeit (Drift). Solche Fälle nicht im Klausurniveau, weil sich dann auch die
  // Streuung ändert
  readonly drift?: boolean
}

// Nur eindeutige Fälle (PHYSIK.md): systematisch mit fester Ursache, die bei jeder Messung gleich wirkt; zufällig mit
// Abweichungen, die von Messung zu Messung unregelmäßig nach beiden Seiten gehen
export const SCENARIOS: readonly Scenario[] = [
  // systematisch
  {
    id: 'waage-ohne-last',
    kind: 'systematisch',
    cause: 'geraet',
    text: T`Eine Küchenwaage zeigt ohne Last schon $4\,\mathrm{g}$ an. Mit ihr werden nacheinander mehrere Päckchen gewogen.`,
    why: T`Jede Wägung ist um dieselben $4\,\mathrm{g}$ zu groß: Die Ursache liegt in der Waage und wirkt bei jeder Messung gleich.`,
    remedy: 'Die Anzeige vor dem Wiegen ohne Last auf 0 stellen.',
    average: 'Jedes Päckchen mehrmals wiegen und den Mittelwert nehmen.',
  },
  {
    id: 'massband-sonne',
    kind: 'systematisch',
    cause: 'umwelt',
    text: T`Ein Maßband aus Stahl stimmt bei $20\,{}^\circ\mathrm{C}$. Gemessen wird damit in praller Sonne; das Band ist viel wärmer und dadurch etwas länger.`,
    why: 'Am warmen Band liegen die Striche weiter auseinander. Jede Länge wird darum zu klein abgelesen, bei jeder Messung in dieselbe Richtung.',
    remedy: 'Bei der richtigen Temperatur messen oder die Ausdehnung herausrechnen.',
    average: 'Jede Länge mehrmals messen und den Mittelwert nehmen.',
  },
  {
    id: 'schraeg-ablesen',
    kind: 'systematisch',
    cause: 'beobachter',
    text: 'Der Zeiger eines Messgeräts steht ein Stück vor seiner Skala. Abgelesen wird bei jeder Messung schräg von rechts.',
    why: 'Wer immer von derselben Seite schräg auf den Zeiger schaut, liest jedes Mal gleich verschoben ab: feste Ursache, feste Richtung.',
    remedy: 'Senkrecht von vorn auf Zeiger und Skala schauen.',
    average: 'Mehrmals ablesen und den Mittelwert der Anzeigen nehmen.',
  },
  {
    id: 'startschuss',
    kind: 'systematisch',
    cause: 'verfahren',
    text: 'Bei einem 100-m-Lauf steht die Zeitnehmerin am Ziel. Sie startet ihre Stoppuhr erst, wenn der Knall der Startpistole bei ihr ankommt.',
    why: T`Der Schall braucht für die $100\,\mathrm{m}$ etwa $0{,}3\,\mathrm{s}$. Um diese Zeit startet die Uhr bei jedem Lauf zu spät, alle Zeiten sind zu kurz.`,
    remedy: 'Beim Lichtblitz oder Rauch der Pistole starten, nicht beim Knall.',
    average: 'Jeden Lauf von mehreren Leuten am Ziel stoppen lassen und mitteln.',
  },
  {
    id: 'pendel-zaehlen',
    kind: 'systematisch',
    cause: 'verfahren',
    text: 'Beim Stoppen von zehn Schwingungen eines Pendels zählt jemand beim Start der Uhr schon „eins“ und stoppt bei „zehn“.',
    why: 'So werden nur neun Schwingungen gestoppt statt zehn. Das passiert bei jeder Messung gleich, alle Zeiten sind zu kurz.',
    remedy: 'Beim Start der Uhr mit 0 zu zählen beginnen und bei zehn stoppen.',
    average: 'Die zehn Schwingungen mehrmals stoppen und den Mittelwert nehmen.',
  },
  {
    id: 'meniskus',
    kind: 'systematisch',
    cause: 'beobachter',
    text: 'Wasser bildet im Messzylinder eine nach unten gewölbte Oberfläche. Abgelesen wird jedes Mal an ihrem oberen Rand.',
    why: 'Der obere Rand liegt immer über dem richtigen Ablesepunkt. Jedes Volumen wird darum zu groß abgelesen.',
    remedy: 'Auf Augenhöhe am tiefsten Punkt der Wölbung ablesen.',
    average: 'Jedes Volumen mehrmals ablesen und den Mittelwert nehmen.',
  },
  {
    id: 'thermometer-eiswasser',
    kind: 'systematisch',
    cause: 'geraet',
    text: T`Ein Thermometer zeigt in Eiswasser $1{,}5\,{}^\circ\mathrm{C}$ statt $0\,{}^\circ\mathrm{C}$. Mit ihm werden danach mehrere Proben gemessen.`,
    why: 'Das Thermometer zeigt zu viel an, bei jeder Messung in dieselbe Richtung. Die Ursache liegt im Gerät.',
    remedy: 'Das Thermometer mit bekannten Temperaturen prüfen und die Werte korrigieren.',
    average: 'Jede Probe mehrmals messen und den Mittelwert nehmen.',
  },
  {
    id: 'messschieber',
    kind: 'systematisch',
    cause: 'geraet',
    text: T`Ein Messschieber zeigt bei geschlossenen Backen schon $0{,}05\,\mathrm{mm}$ an. Mit ihm werden mehrere Bolzen gemessen.`,
    why: T`Jede Länge ist um dieselben $0{,}05\,\mathrm{mm}$ zu groß: feste Ursache, bei jeder Messung gleich.`,
    remedy: 'Bei geschlossenen Backen auf 0 stellen oder den Wert abziehen.',
    average: 'Jeden Bolzen mehrmals messen und den Mittelwert nehmen.',
  },
  {
    id: 'lineal-kante',
    kind: 'systematisch',
    cause: 'verfahren',
    text: T`Bei einem alten Lineal beginnt die Skala erst $2\,\mathrm{mm}$ hinter der Kante. Gemessen wird trotzdem immer ab der Kante.`,
    why: T`Die ersten $2\,\mathrm{mm}$ fehlen in jeder Messung. Alle Längen sind um denselben Betrag zu klein.`,
    remedy: 'Ab der Null der Skala messen, nicht ab der Kante.',
    average: 'Jede Länge mehrmals ab der Kante messen und mitteln.',
  },
  {
    id: 'tacho',
    kind: 'systematisch',
    cause: 'geraet',
    text: 'Am Fahrradtacho ist ein zu kleiner Reifenumfang eingestellt. Mit ihm wird die Länge mehrerer Strecken gemessen.',
    why: 'Der Tacho rechnet je Umdrehung mit einem zu kurzen Weg. Jede Strecke wird darum zu kurz angezeigt.',
    remedy: 'Den Reifenumfang nachmessen und richtig einstellen.',
    average: 'Jede Strecke mehrmals abfahren und den Mittelwert nehmen.',
  },
  {
    id: 'batterie',
    kind: 'systematisch',
    cause: 'geraet',
    text: 'Während einer langen Messreihe wird die Batterie eines Messgeräts schwächer. Seine Anzeige sinkt dadurch langsam immer weiter, obwohl die Größe gleich bleibt.',
    why: 'Die Anzeige wandert langsam in eine Richtung (Drift). Das hat eine feste Ursache und lässt sich vorhersagen.',
    remedy: 'Die Batterie wechseln und zwischendurch einen bekannten Wert nachmessen.',
    average: 'Möglichst viele Werte aufnehmen und alle zusammen mitteln.',
    drift: true,
  },
  {
    id: 'waage-warm',
    kind: 'systematisch',
    cause: 'umwelt',
    text: 'Eine Waage erwärmt sich im Lauf des Vormittags. Ihre Anzeige wandert dabei langsam nach oben, obwohl immer dasselbe Stück auf ihr liegt.',
    why: 'Die Anzeige wandert mit der Wärme in eine Richtung (Drift). Die Ursache ist fest, die Abweichung vorhersagbar.',
    remedy: 'Die Waage warmlaufen lassen und mit einem Prüfgewicht kontrollieren.',
    average: 'Das Stück möglichst oft wiegen und alle Werte mitteln.',
    drift: true,
  },
  {
    id: 'uhr-langsam',
    kind: 'systematisch',
    cause: 'geraet',
    text: T`Eine Stoppuhr läuft etwas zu langsam: In einer echten Minute zählt sie nur $59\,\mathrm{s}$. Mit ihr werden mehrere Läufe gestoppt.`,
    why: 'Jede gestoppte Zeit ist im selben Verhältnis zu kurz: eine feste Ursache, eine feste Richtung.',
    remedy: 'Die Uhr mit einer genauen Uhr vergleichen und die Zeiten umrechnen.',
    average: 'Jeden Lauf mehrmals stoppen und den Mittelwert nehmen.',
  },
  {
    id: 'thermometer-heraus',
    kind: 'systematisch',
    cause: 'verfahren',
    text: 'Zum Ablesen wird ein Thermometer jedes Mal kurz aus dem heißen Wasser gezogen.',
    why: 'An der Luft kühlt es sofort ab. Jede Temperatur wird darum zu niedrig abgelesen.',
    remedy: 'Das Thermometer im Wasser lassen und dort ablesen.',
    average: 'Mehrmals herausziehen, ablesen und den Mittelwert nehmen.',
  },
  {
    id: 'federwaage',
    kind: 'systematisch',
    cause: 'geraet',
    text: 'Die Feder einer alten Federwaage ist ausgeleiert. Bei jeder Last dehnt sie sich weiter als eine neue Feder.',
    why: 'Die Waage zeigt bei jeder Last zu viel an, immer in dieselbe Richtung. Die Ursache liegt in der Feder.',
    remedy: 'Mit bekannten Gewichtsstücken prüfen und die Anzeige korrigieren.',
    average: 'Jede Last mehrmals anhängen und den Mittelwert nehmen.',
  },
  {
    id: 'zollstock-schraeg',
    kind: 'systematisch',
    cause: 'verfahren',
    text: 'Ein Zollstock wird zum Messen eines Bretts nie gerade angelegt, sondern jedes Mal im gleichen Winkel schräg.',
    why: 'Schräg ist der Weg über das Brett länger als das Brett selbst. Jede Messung fällt darum zu groß aus.',
    remedy: 'Den Zollstock gerade und dicht an der Kante anlegen.',
    average: 'Das Brett mehrmals messen und den Mittelwert nehmen.',
  },
  // zufällig
  {
    id: 'stoppen-hand',
    kind: 'zufaellig',
    cause: 'beobachter',
    text: 'Eine Zeit wird von Hand gestoppt. Mal drückt man die Taste etwas zu früh, mal etwas zu spät.',
    why: 'Die Reaktion ist bei jedem Drücken etwas anders, mal früher, mal später. Vorhersagen lässt sie sich nicht.',
  },
  {
    id: 'zeiger-schaetzen',
    kind: 'zufaellig',
    cause: 'beobachter',
    text: 'Ein Zeiger steht zwischen zwei Strichen der Skala. Die letzte Stelle wird jedes Mal geschätzt, mal etwas zu hoch, mal etwas zu tief.',
    why: 'Das Schätzen fällt jedes Mal etwas anders aus, nach beiden Seiten und ohne Regel.',
  },
  {
    id: 'luftzug',
    kind: 'zufaellig',
    cause: 'umwelt',
    text: 'Ein Luftzug lässt die Anzeige einer feinen Waage unregelmäßig hin und her springen.',
    why: 'Der Luftzug wechselt ständig und drückt mal mehr, mal weniger. Die Anzeige schwankt nach beiden Seiten.',
  },
  {
    id: 'lastwagen',
    kind: 'zufaellig',
    cause: 'umwelt',
    text: 'Vorbeifahrende Lastwagen lassen den Tisch zittern. Der Zeiger eines Messgeräts wackelt dabei unregelmäßig um seinen Wert.',
    why: 'Das Zittern schiebt den Zeiger mal nach oben, mal nach unten, ohne Regel.',
  },
  {
    id: 'letzte-ziffer',
    kind: 'zufaellig',
    cause: 'geraet',
    text: 'Die letzte Ziffer eines digitalen Messgeräts springt ständig unregelmäßig zwischen mehreren Werten.',
    why: 'Die Anzeige springt nach beiden Seiten und ohne Regel; welcher Wert gerade dasteht, lässt sich nicht vorhersagen.',
  },
  {
    id: 'zollstock-anlegen',
    kind: 'zufaellig',
    cause: 'verfahren',
    text: 'Beim Anlegen des Zollstocks trifft man den Anfang des Bretts mal knapp davor, mal knapp dahinter.',
    why: 'Das Anlegen gelingt jedes Mal etwas anders, nach beiden Seiten.',
  },
  {
    id: 'kugel-loslassen',
    kind: 'zufaellig',
    cause: 'beobachter',
    text: 'Eine Kugel wird von Hand losgelassen und gleichzeitig die Uhr gestartet. Mal öffnet sich die Hand etwas früher, mal etwas später.',
    why: 'Hand und Uhr passen bei jedem Versuch etwas anders zusammen, mal früher, mal später.',
  },
  {
    id: 'ball-vorbei',
    kind: 'zufaellig',
    cause: 'beobachter',
    text: 'Wie hoch ein Ball zurückspringt, wird im Vorbeifliegen an einem Maßstab abgelesen, mal etwas zu hoch, mal etwas zu tief.',
    why: 'Im Vorbeifliegen trifft das Auge den höchsten Punkt jedes Mal etwas anders, nach oben wie nach unten.',
  },
  {
    id: 'messschraube',
    kind: 'zufaellig',
    cause: 'verfahren',
    text: 'Eine Bügelmessschraube wird bei jeder Messung von Hand zugedreht, mal etwas fester, mal etwas lockerer.',
    why: 'Fester zugedreht zeigt sie etwas weniger, lockerer etwas mehr, und das wechselt ohne Regel.',
  },
  {
    id: 'umkehrpunkt',
    kind: 'zufaellig',
    cause: 'beobachter',
    text: 'Beim Stoppen einer Pendelschwingung erwischt man den Umkehrpunkt mal etwas zu früh, mal etwas zu spät.',
    why: 'Den Umkehrpunkt trifft man jedes Mal etwas anders, nach beiden Seiten und nicht vorhersagbar.',
  },
  {
    id: 'umruehren',
    kind: 'zufaellig',
    cause: 'umwelt',
    text: 'Beim Umrühren schwankt die Anzeige eines Thermometers unregelmäßig um ein Zehntel Grad hin und her.',
    why: 'Am Thermometer kommt mal etwas wärmeres, mal etwas kälteres Wasser vorbei, ohne Regel.',
  },
  {
    id: 'tisch-wackelt',
    kind: 'zufaellig',
    cause: 'umwelt',
    text: 'Der Tisch mit dem Messzylinder wackelt leicht. Die Wasseroberfläche bewegt sich, und man liest mal etwas zu viel, mal etwas zu wenig ab.',
    why: 'Die Oberfläche schwankt nach oben und nach unten, und man erwischt sie jedes Mal an einer anderen Stelle.',
  },
]

type Option = { readonly rule: string; readonly text: string }

// Antworten „Welche Art von Abweichung ist das?“, gleich lang, damit die Länge nichts verrät; je zwei Schreibweisen (mit
// Doppelpunkt oder mit Komma), in einer Aufgabe alle in derselben, damit die Form nichts verrät
type Phrased = readonly [string, string]
export const ART_RIGHT: Readonly<Record<DeviationKind, Phrased>> = {
  systematisch: ['Systematisch: Sie hat eine feste Ursache und verfälscht die Werte vorhersagbar.', 'Systematisch, weil sie eine feste Ursache hat und die Werte vorhersagbar verfälscht.'],
  zufaellig: ['Zufällig: Sie ist bei jeder Messung anders und lässt sich nicht vorhersagen.', 'Zufällig, weil sie bei jeder Messung anders ist und sich nicht vorhersagen lässt.'],
}
const ART_WRONG: Readonly<Record<DeviationKind, readonly { readonly rule: string; readonly texts: Phrased }[]>> = {
  systematisch: [
    { rule: 'phys-abw-art-verwechselt', texts: ART_RIGHT.zufaellig },
    { rule: 'phys-abw-unbekannt-zufaellig', texts: ['Zufällig: Man weiß vorher nicht, wie groß sie bei der nächsten Messung ausfällt.', 'Zufällig, weil man vorher nicht weiß, wie groß sie bei der Messung ausfällt.'] },
    { rule: 'phys-abw-mitteln-hilft', texts: ['Systematisch: Sie wird kleiner, wenn man über viele Messungen mittelt.', 'Systematisch, und sie wird kleiner, wenn man über viele Messungen mittelt.'] },
  ],
  zufaellig: [
    { rule: 'phys-abw-art-verwechselt', texts: ART_RIGHT.systematisch },
    { rule: 'phys-abw-zufall-vermeidbar', texts: ['Zufällig: Mit genug Sorgfalt lässt sie sich beim Messen ganz vermeiden.', 'Zufällig, aber mit genug Sorgfalt lässt sie sich beim Messen ganz vermeiden.'] },
    { rule: 'phys-abw-ursache-bekannt', texts: ['Systematisch: Man kennt ihre Ursache und kann sie darum vorhersagen.', 'Systematisch, weil man ihre Ursache kennt und sie darum vorhersagen kann.'] },
  ],
}

// „Was hilft gegen diese Abweichung?“
const MITTELN = 'Öfter messen und mit dem Mittelwert der Messwerte weiterrechnen.'
const ABHILFE_WRONG: Readonly<Record<DeviationKind, readonly Option[]>> = {
  // mitteln steht bei systematischen Abweichungen in den Worten der Beschreibung (Scenario.average)
  systematisch: [
    { rule: 'phys-abw-mehr-stellen', text: 'Die Anzeige jedes Mal auf mehr Stellen genau ablesen.' },
    { rule: 'phys-abw-werte-streichen', text: 'Den größten und den kleinsten Messwert einfach streichen.' },
  ],
  zufaellig: [
    { rule: 'phys-abw-korrigieren-zufall', text: 'Mit einem bekannten Wert vergleichen und alle Werte um die Differenz korrigieren.' },
    { rule: 'phys-abw-werte-streichen', text: 'Den größten und den kleinsten Messwert einfach streichen.' },
    { rule: 'phys-abw-zufall-vermeidbar', text: 'Nur sorgfältiger messen, dann verschwindet sie ganz.' },
  ],
}

// „Was bewirkt diese Abweichung bei der Auswertung?“
const WIRKUNG = {
  systematisch: 'Der Mittelwert ist verschoben, an der Streuung ändert sich praktisch nichts.',
  zufaellig: 'Die Werte streuen stärker, der Mittelwert bleibt etwa beim richtigen Wert.',
} as const
const SHIFT_BOTH = 'Mittelwert und Standardabweichung verschieben sich um denselben Betrag.'
const WIRKUNG_WRONG: Readonly<Record<DeviationKind, readonly Option[]>> = {
  systematisch: [
    { rule: 'phys-abw-wirkung-vertauscht', text: WIRKUNG.zufaellig },
    { rule: 'phys-abw-sigma-verschoben', text: SHIFT_BOTH },
    { rule: 'phys-abw-mitteln-hilft', text: 'Keine, denn über viele Messungen hebt sie sich im Mittelwert auf.' },
  ],
  zufaellig: [
    { rule: 'phys-abw-wirkung-vertauscht', text: WIRKUNG.systematisch },
    { rule: 'phys-abw-sigma-verschoben', text: SHIFT_BOTH },
    { rule: 'phys-abw-heben-sich-auf', text: T`Keine, denn Abweichungen nach oben und unten heben sich in $\sigma$ auf.` },
  ],
}

export const ART_RULES = ['phys-abw-art-verwechselt', 'phys-abw-unbekannt-zufaellig', 'phys-abw-mitteln-hilft', 'phys-abw-zufall-vermeidbar', 'phys-abw-ursache-bekannt'] as const
export const ABHILFE_RULES = ['phys-abw-mitteln-hilft', 'phys-abw-mehr-stellen', 'phys-abw-werte-streichen', 'phys-abw-korrigieren-zufall', 'phys-abw-zufall-vermeidbar'] as const
export const WIRKUNG_RULES = ['phys-abw-wirkung-vertauscht', 'phys-abw-sigma-verschoben', 'phys-abw-mitteln-hilft', 'phys-abw-heben-sich-auf'] as const

const optionsWrong = (options: readonly Option[]): WrongValue[] => options.map((o) => ({ rule: o.rule, key: o.text, content: o.text }))

// Zielscheibe, die zur Art passt: zufällig weit gestreut um die Mitte, systematisch eng beieinander und verschoben
export const classOfKind = (kind: DeviationKind): TargetClass => (kind === 'zufaellig' ? { spread: 'gross', offset: false } : { spread: 'klein', offset: true })

function find<X>(tries: number, f: () => X | null): X | null {
  for (let i = 0; i < tries; i++) {
    const x = f()
    if (x !== null) return x
  }
  return null
}

const ART_EXPLAIN: Readonly<Record<DeviationKind, string>> = {
  systematisch: 'Systematisch ist eine Abweichung mit fester Ursache, die bei jeder Messung auf dieselbe Weise wirkt; meist verschiebt sie alle Werte in dieselbe Richtung.',
  zufaellig: 'Zufällig ist eine Abweichung, die von Messung zu Messung unregelmäßig schwankt, mal nach oben, mal nach unten.',
}

function artTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const pool = SCENARIOS.filter((s) => level < 3 || !s.drift)
  // gezielt üben: eine Beschreibung, in deren Antworten der Fehler vorkommt (kommt er in dieser Stufe nirgends vor, zählt er nicht)
  const rulesOf = (s: Scenario) => [
    ...ART_WRONG[s.kind].map((o) => o.rule),
    ...(level >= 2 ? [...ABHILFE_WRONG[s.kind].map((o) => o.rule), ...(s.average ? ['phys-abw-mitteln-hilft'] : [])] : []),
    ...(level >= 3 ? WIRKUNG_WRONG[s.kind].map((o) => o.rule) : []),
  ]
  const fitting = focus ? pool.filter((s) => rulesOf(s).includes(focus)) : []
  const sc = pool.find((s) => s.id === sub) ?? rng.pick(fitting.length > 0 ? fitting : pool)
  // Schreibweise der Antworten: mit Doppelpunkt oder mit Komma
  const form = rng.int(0, 1)
  const steps: GuidedStep[] = []
  const art: GuidedStep = {
    id: 'art',
    title: 'Art der Abweichung',
    question: 'Welche Art von Abweichung ist das?',
    choices: physChoices(rng, { key: ART_RIGHT[sc.kind][form], content: ART_RIGHT[sc.kind][form] }, ART_WRONG[sc.kind].map((o) => ({ rule: o.rule, key: o.texts[form], content: o.texts[form] })), focus),
    hint: 'Ist die Abweichung bei jeder Messung anders, oder wirkt sie jedes Mal auf dieselbe Weise?',
    explanation: { detailed: `${sc.why} ${ART_EXPLAIN[sc.kind]}`, short: sc.kind === 'systematisch' ? 'Systematisch: feste Ursache, vorhersagbar.' : 'Zufällig: jedes Mal anders, nicht vorhersagbar.' },
    cards: [ABWEICHUNGEN_CARDS.art],
  }
  steps.push(art)
  if (level >= 2) {
    const right = sc.kind === 'systematisch' ? sc.remedy! : MITTELN
    steps.push({
      id: 'abhilfe',
      title: 'Abhilfe',
      question: 'Was hilft gegen diese Abweichung?',
      choices: physChoices(rng, { key: right, content: right }, optionsWrong([...(sc.average ? [{ rule: 'phys-abw-mitteln-hilft', text: sc.average }] : []), ...ABHILFE_WRONG[sc.kind]]), focus),
      hint: sc.kind === 'systematisch' ? 'Die Abweichung hat eine feste Ursache und gleicht sich nicht von selbst aus. Was ändert daran etwas?' : 'Die Abweichung ist jedes Mal anders, mal nach oben, mal nach unten. Wie gleicht sich so etwas aus?',
      explanation:
        sc.kind === 'systematisch'
          ? { detailed: `Gegen eine systematische Abweichung hilft nur, die Ursache zu beseitigen oder die Werte um sie zu korrigieren: ${right} Mitteln hilft nicht, die Abweichung steckt in jedem Wert und damit auch im Mittelwert.`, short: right }
          : { detailed: 'Zufällige Abweichungen gehen mal nach oben, mal nach unten. Im Mittelwert vieler Messungen gleichen sie sich weitgehend aus; ganz vermeiden lassen sie sich nie.', short: 'Oft messen und mitteln.' },
      cards: [ABWEICHUNGEN_CARDS.art],
    })
  }
  if (level >= 3) {
    steps.push({
      id: 'wirkung',
      title: 'Wirkung auf die Auswertung',
      question: T`Was bewirkt diese Abweichung bei einer Messreihe, bei Mittelwert und Standardabweichung $\sigma$?`,
      choices: physChoices(rng, { key: WIRKUNG[sc.kind], content: WIRKUNG[sc.kind] }, optionsWrong(WIRKUNG_WRONG[sc.kind]), focus),
      hint: 'Verschiebt sie alle Werte gemeinsam, oder lässt sie die Werte stärker streuen?',
      explanation:
        sc.kind === 'systematisch'
          ? { detailed: T`Eine systematische Abweichung verschiebt alle Werte gemeinsam und damit den Mittelwert. Die Abstände der Werte untereinander ändern sich (praktisch) nicht, also auch $\sigma$ nicht.`, short: 'Mittelwert verschoben, Streuung gleich.' }
          : { detailed: T`Eine zufällige Abweichung lässt die Werte stärker streuen, $\sigma$ wird größer. Im Mittelwert gleicht sie sich weitgehend aus.`, short: T`$\sigma$ größer, Mittelwert etwa richtig.` },
      cards: [ABWEICHUNGEN_CARDS.art],
    })
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  // nach der letzten Antwort die passende Zielscheibe
  const target = find(40, () => drawTarget(classOfKind(sc.kind), rng, { after: true }))
  if (!target) return null
  const last = steps.length - 1
  steps[last] = { ...steps[last], target }
  const resultText =
    sc.kind === 'systematisch'
      ? `**Systematische Abweichung.** ${level >= 2 ? `Abhilfe: ${sc.remedy}` : 'Mitteln hilft nicht dagegen.'}`
      : `**Zufällige Abweichung.** ${level >= 2 ? 'Abhilfe: oft messen und mitteln.' : 'Sie lässt sich durch Mitteln verkleinern.'}`
  return {
    task: {
      ref,
      instruction: 'Ordne die Messabweichung ein',
      note: sc.text,
      steps,
      cards: [ABWEICHUNGEN_CARDS.art],
      resultText,
    },
    form: `art:${level}:${sc.kind}`,
    substance: sc.id,
  }
}

// ---------------------------------------------------------------- Zielscheiben

export const CLASS_TEXT: Readonly<Record<string, string>> = {
  'klein-mitte': 'Kleine zufällige Abweichung, keine systematische Abweichung',
  'gross-mitte': 'Große zufällige Abweichung, keine systematische Abweichung',
  'klein-versatz': 'Kleine zufällige Abweichung, große systematische Abweichung',
  'gross-versatz': 'Große zufällige Abweichung, große systematische Abweichung',
}

// Fehler einer falschen Einordnung: nur die Streuung, nur der Versatz oder beides falsch gelesen
export function targetRule(truth: TargetClass, chosen: TargetClass): string {
  const spread = truth.spread !== chosen.spread
  const offset = truth.offset !== chosen.offset
  return spread && offset ? 'phys-ziel-vertauscht' : spread ? 'phys-ziel-streuung' : 'phys-ziel-versatz'
}
export const ZIEL_RULES = ['phys-ziel-streuung', 'phys-ziel-versatz', 'phys-ziel-vertauscht'] as const

// cross: Das Kreuz am Schwerpunkt ist zu sehen (bei Scheiben als Antworten nicht)
function classExplanation(c: TargetClass, cross: boolean): string {
  const spread = c.spread === 'klein' ? 'Die Treffer liegen eng beieinander: kleine zufällige Abweichung.' : 'Die Treffer liegen weit verstreut: große zufällige Abweichung.'
  const center = cross ? 'Ihr Schwerpunkt (das Kreuz, er entspricht dem Mittelwert)' : 'Ihr Schwerpunkt (er entspricht dem Mittelwert)'
  const offset = c.offset ? `${center} liegt deutlich neben der Mitte, dem wahren Wert: große systematische Abweichung.` : `${center} liegt in der Mitte, beim wahren Wert: keine systematische Abweichung.`
  return `${spread} ${offset}`
}

const TARGET_HINT = 'Zwei Fragen: Wie weit liegen die Treffer untereinander auseinander? Und liegt ihre gemeinsame Mitte beim wahren Wert?'

// Grundlagen: eine Scheibe, „Was zeigt sie?“
function targetReadTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const cls = TARGET_CLASSES.find((c) => classKey(c) === sub) ?? rng.pick(TARGET_CLASSES)
  const target = find(40, () => drawTarget(cls, rng))
  if (!target) return null
  const right = CLASS_TEXT[classKey(cls)]
  const wrong: WrongValue[] = TARGET_CLASSES.filter((c) => !sameClass(c, cls)).map((c) => ({ rule: targetRule(cls, c), key: CLASS_TEXT[classKey(c)], content: CLASS_TEXT[classKey(c)] }))
  const choices = physChoices(rng, { key: right, content: right }, wrong, focus)
  return {
    task: {
      ref,
      instruction: 'Lies die Zielscheibe ab',
      note: 'Bild für eine Messreihe: Die Mitte der Scheibe ist der wahre Wert, jeder Treffer ist ein Messwert.',
      steps: [
        {
          id: 'scheibe',
          title: 'Zielscheibe',
          question: 'Was zeigt die Scheibe?',
          choices,
          hint: TARGET_HINT,
          explanation: { detailed: classExplanation(cls, true), short: right },
          cards: [ABWEICHUNGEN_CARDS.art],
          target,
        },
      ],
      cards: [ABWEICHUNGEN_CARDS.art],
      resultText: `${right}.`,
    },
    form: `ziel:1:${classKey(cls)}:${target.hits.length}`,
    substance: classKey(cls),
  }
}

// Geräte, die einen genau bekannten Wert messen (Vertiefung: Welche Scheibe passt?)
export const DEVICES: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'waage', text: T`Eine Waage wiegt mehrmals ein Prüfgewicht von genau $500\,\mathrm{g}$.` },
  { id: 'thermometer', text: T`Ein Thermometer misst mehrmals die Temperatur von Eiswasser, genau $0\,{}^\circ\mathrm{C}$.` },
  { id: 'messschieber', text: T`Ein Messschieber misst mehrmals ein Endmaß von genau $25{,}00\,\mathrm{mm}$.` },
  { id: 'laser', text: T`Ein Laser-Entfernungsmesser misst mehrmals eine Prüfstrecke von genau $5{,}000\,\mathrm{m}$.` },
  { id: 'federwaage', text: T`Eine Federwaage misst mehrmals die Gewichtskraft eines Stücks von genau $10{,}0\,\mathrm{N}$.` },
  { id: 'messzylinder', text: T`In einen Messzylinder wird mehrmals Wasser aus einer Pipette mit genau $25\,\mathrm{mL}$ gegeben und abgelesen.` },
  { id: 'spannung', text: T`Ein Spannungsmessgerät misst mehrmals eine Spannung von genau $1{,}500\,\mathrm{V}$.` },
  { id: 'drehzahl', text: T`Ein Drehzahlmesser misst mehrmals eine Welle, die sich genau $1500$-mal je Minute dreht.` },
  { id: 'stoppuhr', text: T`Mit einer Stoppuhr wird mehrmals ein Signal gestoppt, das genau $10\,\mathrm{s}$ dauert.` },
  { id: 'manometer', text: T`Ein Manometer misst mehrmals einen Druck von genau $2{,}00\,\mathrm{bar}$.` },
]

const SPREAD_SENTENCE: Readonly<Record<string, string>> = {
  klein: 'Die Anzeigen liegen dabei sehr eng beieinander.',
  gross: 'Die Anzeigen streuen dabei stark von Messung zu Messung.',
}

// Vertiefung: Beschreibung eines Geräts, vier Scheiben zur Wahl
function targetPickTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const cls = TARGET_CLASSES.find((c) => classKey(c) === sub) ?? rng.pick(TARGET_CLASSES)
  const device = rng.pick(DEVICES)
  const sign = rng.pick(['zu viel', 'zu wenig'])
  const offsetSentence = cls.offset ? `Im Mittel zeigt das Gerät deutlich ${sign} an.` : 'Im Mittel zeigt das Gerät genau den richtigen Wert.'
  const shuffled = rng.shuffle(TARGET_CLASSES)
  const labels = ['A', 'B', 'C', 'D']
  const figures = shuffled.map((c, i) => find(40, () => drawTarget(c, rng, { label: labels[i] })))
  if (figures.some((f) => f === null)) return null
  const choices: Choice[] = shuffled.map((c, i) => {
    const content = `Scheibe ${labels[i]}: ${CLASS_TEXT[classKey(c)]}`
    if (sameClass(c, cls)) return { id: 'richtig', content, correct: true, target: figures[i]! }
    const rule = targetRule(cls, c)
    return { id: `falsch-${i + 1}`, content, correct: false, errorRuleId: rule, whyWrong: physErrorRule(rule).why, target: figures[i]! }
  })
  // alle vier Klassen stehen zur Wahl, darum ist jeder Fehler dabei (focus braucht nichts)
  void focus
  // die richtige Scheibe nennt die Erklärung mit ihrem Buchstaben
  const rightLabel = labels[shuffled.findIndex((c) => sameClass(c, cls))]
  return {
    task: {
      ref,
      instruction: 'Wähle die passende Zielscheibe',
      note: `${device.text} ${SPREAD_SENTENCE[cls.spread]} ${offsetSentence} In der Mitte jeder Scheibe liegt der wahre Wert, jeder Treffer ist eine Anzeige.`,
      steps: [
        {
          id: 'scheibe',
          title: 'Welche Scheibe passt?',
          question: 'Welche Scheibe passt zu diesem Gerät?',
          choices,
          hint: 'Streuen die Anzeigen stark oder kaum? Und liegen sie im Mittel beim wahren Wert oder daneben?',
          explanation: { detailed: `Scheibe ${rightLabel}. ${classExplanation(cls, false)}`, short: `Scheibe ${rightLabel}: ${CLASS_TEXT[classKey(cls)]}` },
          cards: [ABWEICHUNGEN_CARDS.art],
          pictureColumns: 2,
        },
      ],
      cards: [ABWEICHUNGEN_CARDS.art],
      resultText: `Scheibe ${rightLabel}: ${CLASS_TEXT[classKey(cls)]}.`,
    },
    form: `ziel:2:${classKey(cls)}`,
    substance: device.id,
  }
}

// ---------------------------------------------------------------- Gauß-Kurve: Werte

// Situationen der Messreihen, bei denen viele Messungen glaubhaft sind
const GAUSS_IDS = ['fallzeit', 'pendel', 'reaktion', 'modellauto', 'stab', 'draht', 'brett', 'stapel', 'wasser', 'echo', 'feder', 'messzylinder', 'rampe', 'ultraschall', 'barometer', 'laser', 'federpendel', 'rohr', 'sprunghoehe']
export const GAUSS_SITUATIONS: readonly Situation[] = SITUATIONS.filter((s) => GAUSS_IDS.includes(s.id))

// Zahl in Einheiten der letzten Stelle als LaTeX bzw. Text: 52 mit d = 2 → „0{,}52“ bzw. „0,52“
const valTex = (i: number, d: number) => measuredLatex(fixedOf(ratMul(rat(i), pow10(-d)), d))
const valText = (i: number, d: number) => (i / 10 ** d).toFixed(d).replace('.', ',')
const withUnit = (tex: string, unit: string) => T`${tex}\,${unit}`
const bar = (sym: string) => T`\bar{${sym}}`
const signed = (i: number, d: number) => (i < 0 ? `-${valTex(-i, d)}` : `+${valTex(i, d)}`)
const kSigma = (k: number) => (Math.abs(k) === 1 ? T`\sigma` : T`${Math.abs(k)}\sigma`)
// x̄ + kσ als LaTeX: „\bar{t} - 2\sigma“
const kTex = (sym: string, k: number) => (k === 0 ? bar(sym) : `${bar(sym)} ${k < 0 ? '-' : '+'} ${kSigma(k)}`)
const kPlain = (plain: string, k: number) => (k === 0 ? `${plain}̄` : `${plain}̄ ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}σ`)

const manyText = (s: Situation, n: number) => {
  const text = s.text.replace(/#mal/g, `${n}-mal`).replace(/#/g, String(n))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Messreihe einer Situation: Mittelwert und σ in Einheiten der letzten Stelle; x̄ − 4σ bleibt positiv
type Normal = { readonly s: Situation; readonly mean: number; readonly sigma: number }
function drawNormal(rng: Rng, sub?: string): Normal | null {
  const s = GAUSS_SITUATIONS.find((x) => x.id === sub) ?? rng.pick(GAUSS_SITUATIONS)
  const mean = rng.int(s.center[0], s.center[1])
  const sigma = rng.int(2, Math.min(9, Math.floor((mean - 1) / 4)))
  return sigma >= 2 ? { s, mean, sigma } : null
}

const at = (g: Normal, k: number) => g.mean + k * g.sigma
const boundTex = (g: Normal, k: number) => withUnit(valTex(at(g, k), g.s.decimals), g.s.unit)
const boundText = (g: Normal, k: number) => `${valText(at(g, k), g.s.decimals)} ${g.s.unitPlain}`

// Bereich in Worten mit Formeln: „zwischen $0{,}48\,\mathrm{s}$ und $0{,}56\,\mathrm{s}$“, „über $0{,}60\,\mathrm{s}$“
function rangeTex(g: Normal, lo: Bound, hi: Bound): string {
  if (lo === null) return `unter $${boundTex(g, hi!)}$`
  if (hi === null) return `über $${boundTex(g, lo)}$`
  return `zwischen $${boundTex(g, lo)}$ und $${boundTex(g, hi)}$`
}
function rangeWords(g: Normal, lo: Bound, hi: Bound): string {
  if (lo === null) return `unter ${boundText(g, hi!)}`
  if (hi === null) return `über ${boundText(g, lo)}`
  return `von ${boundText(g, lo)} bis ${boundText(g, hi)}`
}
// derselbe Bereich in σ: „zwischen $\bar t - \sigma$ und $\bar t + 2\sigma$“
function rangeSigmaTex(g: Normal, lo: Bound, hi: Bound): string {
  if (lo === null) return `unter $${kTex(g.s.sym, hi!)}$`
  if (hi === null) return `über $${kTex(g.s.sym, lo)}$`
  return `zwischen $${kTex(g.s.sym, lo)}$ und $${kTex(g.s.sym, hi)}$`
}

const STRIP_WORDS = 'Anteile der Streifen je Seite vom Mittelwert aus: 34 %, 13,5 %, 2,35 % und ganz außen 0,15 %'

type Shade = { readonly lo: Bound; readonly hi: Bound; readonly after: boolean }

// Bild „Gauß-Kurve“ einer Messreihe: Striche bei x̄ + kσ, eingefärbter Bereich, Anteile der Streifen
export function normalFigure(g: Normal, shade: Shade | null, strips: 'after' | 'always'): GaussFigure {
  const d = g.s.decimals
  const scale = 10 ** -d
  const m = g.mean * scale
  const sg = g.sigma * scale
  const words = (solved: boolean) => {
    const parts = [`Gauß-Kurve der Messwerte um ${g.s.plain}̄ = ${valText(g.mean, d)} ${g.s.unitPlain} mit σ = ${valText(g.sigma, d)} ${g.s.unitPlain}`]
    if (shade && (solved || !shade.after)) parts.push(`eingefärbt ist der Bereich ${rangeWords(g, shade.lo, shade.hi)}`)
    if (solved || strips === 'always') parts.push(STRIP_WORDS)
    return `${parts.join('; ')}.`
  }
  return {
    curves: [{ mean: m, sigma: sg }],
    from: m - 4 * sg,
    to: m + 4 * sg,
    ticks: [-3, -2, -1, 0, 1, 2, 3].map((k) => ({ at: m + k * sg, label: valText(at(g, k), d), name: kPlain(g.s.plain, k) })),
    ...(shade ? { shade: { lo: shade.lo === null ? null : m + shade.lo * sg, hi: shade.hi === null ? null : m + shade.hi * sg, after: shade.after } } : {}),
    strips,
    axis: `${g.s.plain} in ${g.s.unitPlain}`,
    words: words(false),
    solvedWords: words(true),
  }
}

type ShareWrong = { readonly rule: string; readonly h: number }

// Antworten aus Anteilen (Hundertstel Prozent): nur Werte zwischen 0 und 100 %, keiner doppelt, keiner gleich dem richtigen
function shareChoices(rng: Rng, correct: number, wrong: readonly ShareWrong[], focus: string | undefined): Choice[] {
  const ok = wrong.filter((w) => w.h > 0 && w.h < 10000 && w.h !== correct)
  return physChoices(
    rng,
    { key: String(correct), content: `$${percentLatex(correct)}$` },
    ok.map((w) => ({ rule: w.rule, key: String(w.h), content: `$${percentLatex(w.h)}$` })),
    focus,
  )
}

// Anteil innerhalb von x̄ ± kσ
function insideStep(g: Normal, k: number, rng: Rng, focus: string | undefined, figure: GaussFigure): GuidedStep {
  const correct = insideShare(k)
  const wrong: ShareWrong[] = [
    ...[1, 2, 3].filter((j) => j !== k).map((j) => ({ rule: 'phys-anteil-sigma-verwechselt', h: insideShare(j) })),
    { rule: 'phys-anteil-gegenteil', h: 10000 - correct },
  ]
  const sym = g.s.sym
  return {
    id: 'innen',
    title: T`Bereich $${bar(sym)} \pm ${kSigma(k)}$`,
    question: `Welcher Anteil der Messwerte liegt etwa ${rangeTex(g, -k, k)}?`,
    choices: shareChoices(rng, correct, wrong, focus),
    hint: T`Wie viele $\sigma$ liegen die Grenzen vom Mittelwert entfernt?`,
    explanation: {
      detailed: T`Die Grenzen liegen bei $${kTex(sym, -k)}$ und $${kTex(sym, k)}$, also $${kSigma(k)}$ unter und über dem Mittelwert. Im Bereich $${bar(sym)} \pm ${kSigma(k)}$ liegen etwa ${percentText(correct)} der Messwerte (Faustregel: 68 %, 95 %, 99,7 % für $\sigma$, $2\sigma$, $3\sigma$).`,
      short: T`$${bar(sym)} \pm ${kSigma(k)}$: etwa ${percentText(correct)}.`,
    },
    cards: [ABWEICHUNGEN_CARDS.anteile],
    gauss: figure,
  }
}

// Erklärung eines Anteils: Grenzen in σ, dann aus den Bereichen x̄ ± kσ (68, 95, 99,7 %) und der Symmetrie zusammengesetzt
export function shareExplanation(g: Normal, lo: Bound, hi: Bound): string {
  const sym = g.s.sym
  const correct = shareOf(lo, hi)
  const p = (k: number) => percentText(insideShare(k))
  const half = (k: number) => percentText(insideShare(k) / 2)
  const k = (b: Bound) => Math.abs(b ?? 0)
  const where = `Der Bereich liegt ${rangeSigmaTex(g, lo, hi)}.`
  let how: string
  if (lo !== null && hi !== null && lo === -hi) how = T`In $${bar(sym)} \pm ${kSigma(hi)}$ liegen etwa ${p(hi)} der Messwerte.`
  else if (lo === 0 || hi === 0) {
    const j = k(lo === 0 ? hi : lo)
    how = T`In $${bar(sym)} \pm ${kSigma(j)}$ liegen etwa ${p(j)}. Die Gauß-Kurve ist symmetrisch, auf einer Seite des Mittelwerts liegt die Hälfte: ${half(j)}.`
  } else if ((hi === null && lo !== null && lo > 0) || (lo === null && hi !== null && hi < 0)) {
    const j = k(lo ?? hi)
    how = T`In $${bar(sym)} \pm ${kSigma(j)}$ liegen etwa ${p(j)}, außerhalb also ${percentText(10000 - insideShare(j))}. Die Kurve ist symmetrisch: Auf einen Rand entfällt die Hälfte, ${percentText(correct)}.`
  } else if (lo === null || hi === null) {
    const j = k(lo ?? hi)
    how = T`Die ganze ${lo === null ? 'untere' : 'obere'} Hälfte bis zum Mittelwert sind 50 %. Dazu kommt die Hälfte von $${bar(sym)} \pm ${kSigma(j)}$, also ${half(j)}: zusammen ${percentText(correct)}.`
  } else if (Math.sign(lo) === Math.sign(hi)) {
    const [i, j] = [k(lo), k(hi)].sort((x, y) => x - y)
    how = T`Vom Mittelwert bis $${kSigma(j)}$ liegen auf dieser Seite ${half(j)}, bis $${kSigma(i)}$ nur ${half(i)}. Dazwischen liegt der Unterschied: ${percentText(correct)}.`
  } else {
    how = T`Teile am Mittelwert: Von $${kTex(sym, lo)}$ bis $${bar(sym)}$ liegt die Hälfte von ${p(k(lo))}, also ${half(k(lo))}; von $${bar(sym)}$ bis $${kTex(sym, hi)}$ die Hälfte von ${p(k(hi))}, also ${half(k(hi))}. Zusammen ${percentText(correct)}.`
  }
  return `${where} ${how}`
}

// Antworten zum gefragten Bereich: typische Fehler je Form des Bereichs
export function rangeWrongs(lo: Bound, hi: Bound): ShareWrong[] {
  const correct = shareOf(lo, hi)
  const out: ShareWrong[] = []
  const k = (b: Bound) => Math.abs(b ?? 0)
  if (lo !== null && hi !== null && lo === -hi) {
    // x̄ ± kσ
    for (const j of [1, 2, 3]) if (j !== hi) out.push({ rule: 'phys-anteil-sigma-verwechselt', h: insideShare(j) })
  } else if ((lo === 0 && hi !== null) || (hi === 0 && lo !== null)) {
    // vom Mittelwert bis x̄ ± kσ
    const j = k(lo === 0 ? hi : lo)
    out.push({ rule: 'phys-anteil-nicht-halbiert', h: insideShare(j) })
    for (const i of [1, 2, 3]) if (i !== j) out.push({ rule: 'phys-anteil-sigma-verwechselt', h: insideShare(i) / 2 })
  } else if ((hi === null && lo !== null && lo > 0) || (lo === null && hi !== null && hi < 0)) {
    // Rand außerhalb von x̄ + kσ
    const j = k(lo ?? hi)
    out.push({ rule: 'phys-anteil-nicht-halbiert', h: 10000 - insideShare(j) })
    out.push({ rule: 'phys-anteil-innen', h: insideShare(j) })
  } else if ((lo === null && hi !== null && hi > 0) || (hi === null && lo !== null && lo < 0)) {
    // große Seite bis x̄ + kσ (bzw. ab x̄ − kσ)
    const j = k(hi ?? lo)
    out.push({ rule: 'phys-anteil-innen', h: insideShare(j) })
    out.push({ rule: 'phys-anteil-ab-mitte', h: insideShare(j) / 2 })
  } else if (lo !== null && hi !== null && Math.sign(lo) === Math.sign(hi)) {
    // zwischen zwei Grenzen auf derselben Seite
    const [i, j] = [k(lo), k(hi)].sort((a, b) => a - b)
    out.push({ rule: 'phys-anteil-nicht-halbiert', h: insideShare(j) - insideShare(i) })
    out.push({ rule: 'phys-anteil-ab-mitte', h: insideShare(j) / 2 })
  } else if (lo !== null && hi !== null) {
    // über den Mittelwert hinweg, ungleich weit
    out.push({ rule: 'phys-anteil-symmetrisch', h: insideShare(Math.max(k(lo), k(hi))) })
    out.push({ rule: 'phys-anteil-symmetrisch', h: insideShare(Math.min(k(lo), k(hi))) })
    out.push({ rule: 'phys-anteil-ab-mitte', h: shareOf(0, Math.max(k(lo), k(hi))) })
  }
  out.push({ rule: 'phys-anteil-gegenteil', h: 10000 - correct })
  return out
}

function rangeStep(g: Normal, lo: Bound, hi: Bound, rng: Rng, focus: string | undefined, figure: GaussFigure): GuidedStep {
  const correct = shareOf(lo, hi)
  return {
    id: 'anteil',
    title: 'Anteil im Bereich',
    question: `Welcher Anteil der Messwerte liegt etwa ${rangeTex(g, lo, hi)}?`,
    choices: shareChoices(rng, correct, rangeWrongs(lo, hi), focus),
    hint: T`Drücke die Grenzen in Vielfachen von $\sigma$ vom Mittelwert aus und setze den Bereich aus Teilen zusammen. Die Kurve ist symmetrisch.`,
    explanation: { detailed: shareExplanation(g, lo, hi), short: `Etwa ${percentText(correct)}.` },
    cards: [ABWEICHUNGEN_CARDS.anteile],
    gauss: figure,
  }
}

export const ANTEIL_RULES = [
  'phys-anteil-sigma-verwechselt',
  'phys-anteil-gegenteil',
  'phys-anteil-nicht-halbiert',
  'phys-anteil-innen',
  'phys-anteil-ab-mitte',
  'phys-anteil-einseitig',
  'phys-anteil-symmetrisch',
] as const
export const GAUSS_ANTEIL_RULES = [...ANTEIL_RULES, 'phys-anzahl-prozent', 'phys-unsicherheit-faktor'] as const

const PERCENT_OF_K: Readonly<Record<number, string>> = { 1: '68 %', 2: '95 %', 3: '99,7 %' }

// Grundlagen: Anteil in x̄ ± kσ oder umgekehrt der Bereich zu einem Anteil
function gaussInsideTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const g = drawNormal(rng)
  if (!g) return null
  const k = rng.pick([1, 2, 2, 3])
  // gezielt üben: „nur eine Seite“ gibt es nur, wenn nach dem Bereich gefragt ist, „der Rest“ nur beim Anteil
  const kind = sub ?? (focus === 'phys-anteil-einseitig' ? 'bereich' : focus === 'phys-anteil-gegenteil' ? 'anteil' : rng.pick(['anteil', 'anteil', 'bereich']))
  const sym = g.s.sym
  const d = g.s.decimals
  const intro = `${manyText(g.s, rng.pick([200, 400, 500, 1000]))} Die Messwerte streuen zufällig um den Mittelwert $${bar(sym)} = ${boundTex(g, 0)}$ mit der Standardabweichung $\\sigma = ${withUnit(valTex(g.sigma, d), g.s.unit)}$.`
  const given = T`${bar(sym)} = ${boundTex(g, 0)}, \quad \sigma = ${withUnit(valTex(g.sigma, d), g.s.unit)}`
  let step: GuidedStep
  if (kind === 'anteil') {
    step = insideStep(g, k, rng, focus, normalFigure(g, { lo: -k, hi: k, after: false }, 'after'))
  } else {
    const content = (lo: number, hi: number) => `$${boundTex(g, lo)}$ bis $${boundTex(g, hi)}$`
    const wrong: WrongValue[] = [
      ...[1, 2, 3].filter((j) => j !== k).map((j) => ({ rule: 'phys-anteil-sigma-verwechselt', key: `${-j}:${j}`, content: content(-j, j) })),
      { rule: 'phys-anteil-einseitig', key: `0:${k}`, content: content(0, k) },
    ]
    step = {
      id: 'bereich',
      title: `Bereich für ${PERCENT_OF_K[k]}`,
      question: `Zwischen welchen Werten liegen etwa ${PERCENT_OF_K[k]} der Messwerte?`,
      choices: physChoices(rng, { key: `${-k}:${k}`, content: content(-k, k) }, wrong, focus),
      hint: T`Wie viele $\sigma$ um den Mittelwert gehören zu ${PERCENT_OF_K[k]}? Der Bereich reicht nach beiden Seiten gleich weit.`,
      explanation: {
        detailed: T`Etwa ${PERCENT_OF_K[k]} der Messwerte liegen im Bereich $${bar(sym)} \pm ${kSigma(k)}$, gleich weit nach unten wie nach oben: von $${kTex(sym, -k)} = ${boundTex(g, -k)}$ bis $${kTex(sym, k)} = ${boundTex(g, k)}$.`,
        short: `${content(-k, k)}.`,
      },
      cards: [ABWEICHUNGEN_CARDS.anteile],
      gauss: normalFigure(g, { lo: -k, hi: k, after: true }, 'after'),
    }
  }
  if (step.choices.length < 3) return null
  return {
    task: {
      ref,
      instruction: 'Lies die Gauß-Kurve ab',
      note: intro,
      functionLatex: given,
      steps: [step],
      cards: [ABWEICHUNGEN_CARDS.anteile],
      resultText: kind === 'anteil' ? `Etwa $${percentLatex(insideShare(k))}$ der Messwerte liegen ${rangeTex(g, -k, k)}.` : `Etwa ${PERCENT_OF_K[k]} der Messwerte liegen ${rangeTex(g, -k, k)}.`,
    },
    form: `gauss:1:${kind}:${k}`,
    substance: g.s.id,
  }
}

// Vertiefung: eine Seite (vom Mittelwert bis x̄ ± kσ), ein Rand (außerhalb) oder die große Seite (bis x̄ + kσ von ganz links)
type SideKind = 'halb' | 'rand' | 'gross'
function sideRange(kind: SideKind, k: number, up: boolean): { lo: Bound; hi: Bound } {
  if (kind === 'halb') return up ? { lo: 0, hi: k } : { lo: -k, hi: 0 }
  if (kind === 'rand') return up ? { lo: k, hi: null } : { lo: null, hi: -k }
  return up ? { lo: null, hi: k } : { lo: -k, hi: null }
}

const SIDE_RULES: Readonly<Record<SideKind, readonly string[]>> = {
  halb: ['phys-anteil-nicht-halbiert', 'phys-anteil-sigma-verwechselt', 'phys-anteil-gegenteil'],
  rand: ['phys-anteil-nicht-halbiert', 'phys-anteil-innen', 'phys-anteil-gegenteil'],
  gross: ['phys-anteil-innen', 'phys-anteil-ab-mitte', 'phys-anteil-gegenteil'],
}

function gaussSideTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const g = drawNormal(rng)
  if (!g) return null
  const kinds: SideKind[] = ['halb', 'rand', 'gross']
  // gezielt üben: eine Form des Bereichs, in der der Fehler vorkommt
  const targeted = focus ? kinds.filter((x) => SIDE_RULES[x].includes(focus)) : []
  const kind = kinds.find((x) => x === sub) ?? rng.pick(targeted.length > 0 ? targeted : kinds)
  const k = rng.pick([1, 2, 2, 3])
  const up = rng.chance(0.5)
  const { lo, hi } = sideRange(kind, k, up)
  const sym = g.s.sym
  const d = g.s.decimals
  const intro = `${manyText(g.s, rng.pick([200, 400, 500, 1000]))} Die Messwerte streuen zufällig um den Mittelwert $${bar(sym)} = ${boundTex(g, 0)}$ mit der Standardabweichung $\\sigma = ${withUnit(valTex(g.sigma, d), g.s.unit)}$.`
  const steps = [
    insideStep(g, k, rng, focus, normalFigure(g, { lo: -k, hi: k, after: false }, 'after')),
    rangeStep(g, lo, hi, rng, focus, normalFigure(g, { lo, hi, after: false }, 'after')),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  // kommt der Fehler in dieser Form vor, muss er dastehen (sonst neu ziehen)
  const possible = [...SIDE_RULES[kind], 'phys-anteil-sigma-verwechselt']
  if (focus && possible.includes(focus) && !steps.some((s) => s.choices.some((c) => c.errorRuleId === focus))) return null
  const correct = shareOf(lo, hi)
  return {
    task: {
      ref,
      instruction: 'Lies die Gauß-Kurve ab',
      note: intro,
      functionLatex: T`${bar(sym)} = ${boundTex(g, 0)}, \quad \sigma = ${withUnit(valTex(g.sigma, d), g.s.unit)}`,
      steps,
      cards: [ABWEICHUNGEN_CARDS.anteile],
      resultText: `Etwa $${percentLatex(correct)}$ der Messwerte liegen ${rangeTex(g, lo, hi)}.`,
    },
    form: `gauss:2:${kind}:${k}:${up ? 'oben' : 'unten'}`,
    substance: g.s.id,
  }
}

// Klausurniveau: zwischen zwei Grenzen auf derselben Seite (ring), über den Mittelwert hinweg, ungleich weit (schief), oder
// ein Rand (rand, außerhalb von x̄ ± σ bzw. 2σ); immer mit σ aus einem Ergebnis für 95 bzw. 99,7 % und/oder der Anzahl der
// Messwerte im Bereich
type HardKind = 'ring' | 'schief' | 'rand'
const HARD_KINDS: readonly HardKind[] = ['ring', 'schief', 'ring', 'schief', 'rand']
function hardRange(kind: HardKind, rng: Rng, k?: number): { lo: Bound; hi: Bound } {
  if (kind === 'rand') {
    const j = k ?? rng.pick([1, 2])
    return rng.chance(0.5) ? { lo: j, hi: null } : { lo: null, hi: -j }
  }
  if (kind === 'ring') {
    const [i, j] = rng.pick([
      [1, 2],
      [1, 3],
      [2, 3],
    ])
    return rng.chance(0.5) ? { lo: i, hi: j } : { lo: -j, hi: -i }
  }
  const [i, j] = rng.pick([
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 1],
    [3, 1],
    [3, 2],
  ])
  return { lo: -i, hi: j }
}

const N_CHOICES = [200, 400, 500, 1000, 2000]

function gaussHardTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  let g = drawNormal(rng)
  if (!g) return null
  // gezielt üben: eine Form des Bereichs, in der der Fehler vorkommt
  const byFocus: Readonly<Record<string, readonly HardKind[]>> = {
    'phys-anteil-symmetrisch': ['schief'],
    'phys-anteil-innen': ['rand'],
    'phys-anteil-nicht-halbiert': ['ring', 'rand'],
    'phys-anteil-ab-mitte': ['ring', 'schief'],
    'phys-anzahl-prozent': ['rand'],
  }
  const kind: HardKind = HARD_KINDS.find((x) => x === sub) ?? rng.pick((focus && byFocus[focus]) || HARD_KINDS)
  // Prozentzahl als Anzahl: nur bei einem ganzen Prozentwert (Rand außerhalb von x̄ ± σ: 16 %)
  const { lo, hi } = hardRange(kind, rng, focus === 'phys-anzahl-prozent' ? 1 : undefined)
  const correct = shareOf(lo, hi)
  const wrongShares = rangeWrongs(lo, hi).filter((w) => w.h > 0 && w.h < 10000 && w.h !== correct)
  // σ aus einem Ergebnis (95 oder 99,7 %), die Anzahl im Bereich oder beides
  const variant = focus === 'phys-unsicherheit-faktor' ? rng.pick(['angabe', 'beides']) : focus === 'phys-anzahl-prozent' ? 'anzahl' : rng.pick(['angabe', 'anzahl', 'beides', 'anzahl'])
  const withAngabe = variant !== 'anzahl'
  const withCount = variant !== 'angabe'
  // Anzahl: ganzzahlig für die richtige Antwort; falsche nur, wenn auch sie ganzzahlig sind
  const counts = withCount ? N_CHOICES.filter((x) => (correct * x) % 10000 === 0) : [200, 400, 500, 1000]
  if (counts.length === 0) return null
  const n = rng.pick(counts)
  const sym = g.s.sym
  const d = g.s.decimals
  const steps: GuidedStep[] = []
  const factor = rng.pick([2, 2, 3])
  // als Ergebnis angegeben: Unsicherheit mit einer signifikanten Stelle, erste Ziffer 3 bis 9, an der Stelle des Mittelwerts
  // (Regel der Messreihen, Schritt 1b-2a); σ darum 2 bis 4 bzw. 2 bis 3 Einheiten der letzten Stelle
  if (withAngabe) g = { ...g, sigma: rng.pick(factor === 2 ? [2, 3, 4] : [2, 3]) }
  const u = factor * g.sigma
  const sigmaTex = withUnit(valTex(g.sigma, d), g.s.unit)
  let intro: string
  let given: string
  if (withAngabe) {
    const percent = factor === 2 ? '95' : '99{,}7'
    intro = `${manyText(g.s, n)} Die Messwerte streuen zufällig. Das Ergebnis ist als Bereich angegeben, in dem etwa ${factor === 2 ? '95 %' : '99,7 %'} der Messwerte liegen: $${sym} = (${valTex(g.mean, d)} \\pm ${valTex(u, d)})\\,${g.s.unit}$.`
    given = T`${sym} = (${valTex(g.mean, d)} \pm ${valTex(u, d)})\,${g.s.unit} \quad (${percent}\,\%)`
    // falsche σ: die Unsicherheit selbst, mal statt geteilt, durch den anderen Faktor (wo genau)
    const sigmaWrongs: WrongValue[] = [u, u * factor].map((v) => ({ rule: 'phys-unsicherheit-faktor', key: String(v), content: `$${withUnit(valTex(v, d), g.s.unit)}$` }))
    const other = factor === 2 ? 3 : 2
    if (u % other === 0) sigmaWrongs.push({ rule: 'phys-unsicherheit-faktor', key: String(u / other), content: `$${withUnit(valTex(u / other, d), g.s.unit)}$` })
    steps.push({
      id: 'sigma',
      title: T`Standardabweichung $\sigma$`,
      question: T`Wie groß ist die Standardabweichung $\sigma$?`,
      choices: physChoices(rng, { key: String(g.sigma), content: `$${sigmaTex}$` }, sigmaWrongs, focus),
      hint: T`Wie viele $\sigma$ um den Mittelwert gehören zu ${factor === 2 ? '95 %' : '99,7 %'} der Messwerte?`,
      explanation: {
        detailed: T`In $${bar(sym)} \pm ${kSigma(factor)}$ liegen etwa ${factor === 2 ? '95 %' : '99,7 %'} der Messwerte. Die angegebene Unsicherheit ist also $${kSigma(factor)} = ${withUnit(valTex(u, d), g.s.unit)}$, und $\sigma = \frac{${withUnit(valTex(u, d), g.s.unit)}}{${factor}} = ${sigmaTex}$.`,
        short: T`$\sigma = ${sigmaTex}$`,
      },
      established: T`\sigma = ${sigmaTex}`,
      cards: [ABWEICHUNGEN_CARDS.anteile, 'phys-messergebnis'],
    })
  } else {
    intro = `${manyText(g.s, n)} Die Messwerte streuen zufällig um den Mittelwert $${bar(sym)} = ${boundTex(g, 0)}$ mit der Standardabweichung $\\sigma = ${sigmaTex}$.`
    given = T`${bar(sym)} = ${boundTex(g, 0)}, \quad \sigma = ${sigmaTex}`
  }
  const figure = normalFigure(g, { lo, hi, after: false }, 'after')
  const share = rangeStep(g, lo, hi, rng, focus, figure)
  steps.push(share)
  if (withCount) {
    const count = (correct * n) / 10000
    const countWrongs: WrongValue[] = wrongShares.filter((w) => (w.h * n) % 10000 === 0).map((w) => ({ rule: w.rule, key: String((w.h * n) / 10000), content: `$${(w.h * n) / 10000}$` }))
    if (correct % 100 === 0) countWrongs.unshift({ rule: 'phys-anzahl-prozent', key: String(correct / 100), content: `$${correct / 100}$` })
    steps.push({
      id: 'anzahl',
      title: 'Anzahl im Bereich',
      question: `Etwa wie viele der $${n}$ Messwerte liegen in diesem Bereich?`,
      choices: physChoices(rng, { key: String(count), content: `$${count}$` }, countWrongs, focus),
      hint: 'Anzahl = Anteil mal Zahl aller Messwerte.',
      explanation: {
        detailed: T`Etwa ${percentText(correct)} von $${n}$ Messwerten: $\frac{${percentLatex(correct).replace(/\\,\\%$/, '')}}{100} \cdot ${n} = ${count}$.`,
        short: `Etwa $${count}$ Messwerte.`,
      },
      cards: [ABWEICHUNGEN_CARDS.anteile],
      gauss: { ...figure, strips: 'always' },
    })
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  // kommt der Fehler in dieser Fassung vor, muss er dastehen (sonst neu ziehen)
  const possible = [...wrongShares.map((w) => w.rule), ...(withAngabe ? ['phys-unsicherheit-faktor'] : []), ...(withCount && correct % 100 === 0 ? ['phys-anzahl-prozent'] : [])]
  if (focus && possible.includes(focus) && !steps.some((s) => s.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Lies die Gauß-Kurve ab',
      note: intro,
      functionLatex: given,
      steps,
      cards: [ABWEICHUNGEN_CARDS.anteile],
      resultText: withCount ? `Etwa $${(correct * n) / 10000}$ der $${n}$ Messwerte liegen ${rangeTex(g, lo, hi)}.` : `Etwa $${percentLatex(correct)}$ der Messwerte liegen ${rangeTex(g, lo, hi)}.`,
    },
    form: `gauss:3:${kind}:${lo ?? "rand"}:${hi ?? "rand"}:${variant}`,
    substance: g.s.id,
  }
}

// ---------------------------------------------------------------- Zwei Gauß-Kurven vergleichen

const STREUUNG_RULES = ['phys-gauss-hoehe', 'phys-gauss-gleich', 'phys-gauss-nicht-ablesbar'] as const
const VERSATZ_RULES = ['phys-gauss-lage', 'phys-gauss-breite-systematisch'] as const
const BETRAG_RULES = ['phys-sys-vorzeichen', 'phys-sys-streuung'] as const
export const VERGLEICH_RULES = [...STREUUNG_RULES, ...VERSATZ_RULES, ...BETRAG_RULES] as const

type Pair = {
  readonly s: Situation
  // Einheiten der letzten Stelle
  readonly truth: number
  readonly step: number
  readonly a: { readonly mean: number; readonly sigma: number }
  readonly b: { readonly mean: number; readonly sigma: number }
  // welche Reihe streut stärker, welche ist verschoben (null: keine)
  readonly broad: 'A' | 'B'
  readonly shifted: 'A' | 'B' | null
}

// Zwei Reihen: σ im Verhältnis 2 bis 3; die verschobene Reihe liegt um ein bis drei Striche neben dem wahren Wert (Striche im
// Abstand step), deutlich mehr als zwei kleine σ, damit man den Versatz sicher sieht
function drawPair(rng: Rng, withShift: boolean, sub?: string): Pair | null {
  const s = GAUSS_SITUATIONS.find((x) => x.id === sub) ?? rng.pick(GAUSS_SITUATIONS)
  const step = rng.pick([2, 4, 5, 10])
  const small = rng.int(Math.max(1, Math.ceil(step / 2)), step)
  const large = Math.round(small * (2 + rng.next()))
  const truth = Math.round(rng.int(s.center[0], s.center[1]) / step) * step
  const broad = rng.pick(['A', 'B'] as const)
  const shifted = withShift ? rng.pick(['A', 'B'] as const) : null
  const shiftedSigma = shifted === null ? 0 : shifted === broad ? large : small
  const j = rng.int(1, 3)
  const delta = j * step * (rng.chance(0.5) ? 1 : -1)
  if (withShift && (Math.abs(delta) < 2 * small || Math.abs(delta) < 0.8 * large || Math.abs(delta) === shiftedSigma)) return null
  if (truth - Math.abs(delta) - 4 * large <= 0) return null
  const curve = (name: 'A' | 'B') => ({ mean: truth + (shifted === name ? delta : 0), sigma: name === broad ? large : small })
  return { s, truth, step, a: curve('A'), b: curve('B'), broad, shifted }
}

function pairFigure(p: Pair, withTruth: boolean): GaussFigure {
  const d = p.s.decimals
  const scale = 10 ** -d
  const lo = Math.min(p.a.mean - 3.5 * p.a.sigma, p.b.mean - 3.5 * p.b.sigma)
  const hi = Math.max(p.a.mean + 3.5 * p.a.sigma, p.b.mean + 3.5 * p.b.sigma)
  // Striche im Abstand step, am wahren Wert ausgerichtet (so liegen beide Maxima auf einem Strich); beschriftet höchstens
  // etwa acht, die übrigen ohne Zahl
  let every = 1
  while ((hi - lo) / (p.step * every) > 8) every *= 2
  const ticks: { at: number; label: string }[] = []
  const first = Math.ceil((lo - p.truth) / p.step)
  for (let i = first; p.truth + i * p.step <= hi; i++) {
    const v = p.truth + i * p.step
    ticks.push({ at: v * scale, label: i % every === 0 ? valText(v, d) : '' })
  }
  const desc = (name: 'A' | 'B', c: { mean: number; sigma: number }) => `Kurve ${name} um ${valText(c.mean, d)} ${p.s.unitPlain}, ${name === p.broad ? 'breit und flach' : 'schmal und hoch'}`
  const words = `Zwei Gauß-Kurven über ${p.s.plain} in ${p.s.unitPlain}: ${desc('A', p.a)}; ${desc('B', p.b)}${withTruth ? `; wahrer Wert ${valText(p.truth, d)} ${p.s.unitPlain} gestrichelt` : ''}.`
  return {
    curves: [
      { name: 'A', mean: p.a.mean * scale, sigma: p.a.sigma * scale },
      { name: 'B', mean: p.b.mean * scale, sigma: p.b.sigma * scale },
    ],
    from: lo * scale,
    to: hi * scale,
    ticks,
    ...(withTruth ? { truth: { at: p.truth * scale, label: 'wahrer Wert' } } : {}),
    axis: `${p.s.plain} in ${p.s.unitPlain}`,
    words,
    solvedWords: words,
  }
}

function compareTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const p = drawPair(rng, level >= 2 || rng.chance(0.5), sub)
  if (!p) return null
  const d = p.s.decimals
  const sym = p.s.sym
  const n = rng.pick([200, 400, 500, 1000])
  const other = (x: 'A' | 'B') => (x === 'A' ? 'B' : 'A')
  const reihe = (x: 'A' | 'B') => `Messreihe ${x}`
  const steps: GuidedStep[] = []
  // 1. Welche streut stärker?
  steps.push({
    id: 'streuung',
    title: 'Streuung',
    question: 'Welche Messreihe streut stärker?',
    choices: physChoices(
      rng,
      { key: p.broad, content: reihe(p.broad) },
      [
        { rule: 'phys-gauss-hoehe', key: other(p.broad), content: reihe(other(p.broad)) },
        { rule: 'phys-gauss-gleich', key: 'gleich', content: 'Beide gleich stark' },
        { rule: 'phys-gauss-nicht-ablesbar', key: 'nicht', content: 'Das zeigt das Bild nicht' },
      ],
      focus,
    ),
    hint: 'Beide Kurven beschreiben gleich viele Messwerte, die Fläche darunter ist gleich. Woran erkennst du dann die Streuung?',
    explanation: {
      detailed: T`Die Fläche unter beiden Kurven ist gleich groß, denn beide Reihen haben gleich viele Messwerte. Streuen die Werte stärker, verteilt sich die Fläche über einen breiteren Bereich, und die Kurve wird flacher. Kurve ${p.broad} ist breiter und flacher: ${reihe(p.broad)} streut stärker, ihr $\sigma$ ist größer.`,
      short: `${reihe(p.broad)}: breiter und flacher.`,
    },
    cards: [ABWEICHUNGEN_CARDS.gauss],
    gauss: pairFigure(p, false),
  })
  // 2. Welche hat eine systematische Abweichung?
  if (level >= 2 && p.shifted) {
    steps.push({
      id: 'versatz',
      title: 'Systematische Abweichung',
      question: 'Die gestrichelte Linie zeigt den wahren Wert. Welche Messreihe hat eine systematische Abweichung?',
      choices: physChoices(
        rng,
        { key: p.shifted, content: reihe(p.shifted) },
        [
          { rule: 'phys-gauss-lage', key: other(p.shifted), content: reihe(other(p.shifted)) },
          { rule: 'phys-gauss-breite-systematisch', key: 'beide', content: 'Beide Messreihen' },
        ],
        focus,
      ),
      hint: 'Eine systematische Abweichung verschiebt den Mittelwert. Wo liegt das Maximum jeder Kurve?',
      explanation: {
        detailed: `Das Maximum einer Gauß-Kurve liegt beim Mittelwert. Bei Kurve ${other(p.shifted)} liegt es auf dem wahren Wert, bei Kurve ${p.shifted} daneben: ${reihe(p.shifted)} ist systematisch verschoben. Wie breit eine Kurve ist, zeigt nur die zufällige Streuung.`,
        short: `${reihe(p.shifted)}: Maximum neben dem wahren Wert.`,
      },
      cards: [ABWEICHUNGEN_CARDS.gauss],
      gauss: pairFigure(p, true),
    })
  }
  // 3. Wie groß ist sie?
  if (level >= 3 && p.shifted) {
    const c = p.shifted === 'A' ? p.a : p.b
    const delta = c.mean - p.truth
    const tex = (i: number) => `$${withUnit(signed(i, d), p.s.unit)}$`
    steps.push({
      id: 'betrag',
      title: 'Größe der systematischen Abweichung',
      question: T`Der wahre Wert ist $${sym}_\mathrm{w} = ${withUnit(valTex(p.truth, d), p.s.unit)}$. Wie groß ist die systematische Abweichung $${bar(sym)} - ${sym}_\mathrm{w}$ von ${reihe(p.shifted)}?`,
      choices: physChoices(
        rng,
        { key: String(delta), content: tex(delta) },
        [
          { rule: 'phys-sys-vorzeichen', key: String(-delta), content: tex(-delta) },
          { rule: 'phys-sys-streuung', key: String(Math.sign(delta) * c.sigma), content: tex(Math.sign(delta) * c.sigma) },
        ],
        focus,
      ),
      hint: 'Lies ab, wo das Maximum der Kurve liegt, und ziehe den wahren Wert ab.',
      explanation: {
        detailed: T`Das Maximum von Kurve ${p.shifted} liegt bei $${bar(sym)} = ${withUnit(valTex(c.mean, d), p.s.unit)}$. Systematische Abweichung: $${bar(sym)} - ${sym}_\mathrm{w} = ${withUnit(valTex(c.mean, d), p.s.unit)} - ${withUnit(valTex(p.truth, d), p.s.unit)} = ${withUnit(signed(delta, d), p.s.unit)}$. ${delta > 0 ? 'Das Gerät zeigt im Mittel zu viel an.' : 'Das Gerät zeigt im Mittel zu wenig an.'}`,
        short: T`$${bar(sym)} - ${sym}_\mathrm{w} = ${withUnit(signed(delta, d), p.s.unit)}$`,
      },
      established: T`${bar(sym)} - ${sym}_\mathrm{w} = ${withUnit(signed(delta, d), p.s.unit)}`,
      cards: [ABWEICHUNGEN_CARDS.gauss],
      gauss: pairFigure(p, true),
    })
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  // kommt der Fehler in dieser Stufe vor, muss er dastehen (sonst neu ziehen)
  const possible: readonly string[] = [...STREUUNG_RULES, ...(level >= 2 ? VERSATZ_RULES : []), ...(level >= 3 ? BETRAG_RULES : [])]
  if (focus && possible.includes(focus) && !steps.some((s) => s.choices.some((c) => c.errorRuleId === focus))) return null
  const last = steps.at(-1)!.id
  const resultText =
    last === 'betrag'
      ? `${reihe(p.broad)} streut stärker; ${reihe(p.shifted!)} ist systematisch verschoben, um $${withUnit(signed((p.shifted === 'A' ? p.a : p.b).mean - p.truth, d), p.s.unit)}$.`
      : last === 'versatz'
        ? `${reihe(p.broad)} streut stärker; ${reihe(p.shifted!)} ist systematisch verschoben.`
        : `${reihe(p.broad)} streut stärker.`
  return {
    task: {
      ref,
      instruction: 'Vergleiche die Gauß-Kurven',
      note: `${manyText(p.s, n)} Das geschieht zweimal, mit zwei verschiedenen Geräten: Messreihe A und Messreihe B. Die Kurven zeigen, wie die Messwerte verteilt sind.`,
      steps,
      cards: [ABWEICHUNGEN_CARDS.gauss],
      resultText,
    },
    form: `vergleich:${level}:${p.broad}:${p.shifted ?? 'keine'}`,
    substance: p.s.id,
  }
}

// ---------------------------------------------------------------- Rechenarten

const ERRORS: Readonly<Record<string, readonly string[]>> = {
  'abweichung-art': [...new Set([...ART_RULES, ...ABHILFE_RULES, ...WIRKUNG_RULES])],
  zielscheibe: [...ZIEL_RULES],
  'gauss-anteil': [...GAUSS_ANTEIL_RULES],
  'gauss-vergleich': [...VERGLEICH_RULES],
}
export const ABWEICHUNGEN_RULES = [...new Set(Object.values(ERRORS).flat())]

function gaussTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  if (level === 1) return gaussInsideTask(rng, ref, focus, sub)
  if (level === 2) return gaussSideTask(rng, ref, focus, sub)
  return gaussHardTask(rng, ref, focus, sub)
}

export const ABWEICHUNGEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'abweichung-art',
    part: PART,
    weights: { 1: 1.2, 2: 1.1, 3: 1 },
    errors: ERRORS['abweichung-art'],
    generate: (level, rng, ref, focus) => artTask(level, rng, ref, focus),
    example: (level, rng, sub) => artTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'zielscheibe',
    part: PART,
    weights: { 1: 1, 2: 1 },
    errors: ERRORS.zielscheibe,
    generate: (level, rng, ref, focus) => (level === 1 ? targetReadTask(rng, ref, focus) : targetPickTask(rng, ref, focus)),
    example: (level, rng, sub) => (level === 1 ? targetReadTask(rng, { level, seed: 1 }, undefined, sub) : targetPickTask(rng, { level, seed: 1 }, undefined, sub)),
  },
  {
    kind: 'gauss-anteil',
    part: PART,
    weights: { 1: 1.2, 2: 1.3, 3: 1.6 },
    errors: ERRORS['gauss-anteil'],
    generate: (level, rng, ref, focus) => gaussTask(level, rng, ref, focus),
    example: (level, rng, sub) => gaussTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'gauss-vergleich',
    part: PART,
    weights: { 1: 0.8, 2: 0.9, 3: 0.9 },
    errors: ERRORS['gauss-vergleich'],
    generate: (level, rng, ref, focus) => compareTask(level, rng, ref, focus),
    example: (level, rng, sub) => compareTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
