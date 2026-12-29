import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Bracket, type Mark, type PatternId, type Plate, bracketCode, countPoses, plateCode, plateOf, swapHurts, swappable } from '../assembly.ts'
import { MARK_SHORT, PART_NAME, type PartName, type Station, bracketsId, errorChainId, stationsId } from '../assemblyFigures.ts'
import { CHAIN_LINKS, ERROR_CHAINS, type ErrorChain, LINK_NAME } from '../errorChains.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, swapTrap } from './shared.ts'

// Poka Yoke an einer Baugruppe (M15 Schritt 3a), Unterthema „Poka Yoke“ (die Frage mit den meisten Punkten):
// - halter-tauschen: Welche beiden Halter lassen sich vertauschen? Vertiefung dazu die Abhilfe
// - baugruppe: das Teil antippen, an dem ein Fehler möglich ist, dann Fehler, Abhilfe und (Klausurniveau) Preis
// - fehlerkette: Quelle, Handlung, Fehler, Folge ordnen und an der Quelle eingreifen

const DISTANCES = [24, 30, 36, 42, 48]
const SCREWS = [5, 6, 8]
const HEIGHTS = [26, 34, 42, 50, 58]

// ---------------------------------------------------------------- Halter vertauschen

const pairText = (i: number, j: number) => `Halter ${i + 1} und ${j + 1}`
export const NONE = 'Bei keinem Paar'

function pairWhy(a: Bracket, b: Bracket) {
  if (swappable(a, b)) return ex('Diese beiden passen zwar an denselben Platz. Aber unterscheiden sie sich überhaupt in etwas, das danach stören würde?', 'Was wäre nach dem Tauschen anders?')
  if (a.distance !== b.distance) return ex('Leg beide in Gedanken aufeinander: Liegen die Bohrungen dann übereinander?', 'Liegen ihre Bohrungen übereinander?')
  return ex('Der Abstand der Bohrungen stimmt. Vergleiche auch die Schrauben.', 'Vergleiche auch die Schrauben.')
}

// last: Es folgt kein eigener Schritt zum Preis, dann nennt ihn die Erklärung
const swapFix = (rng: Rng, last: boolean, focus?: string): GuidedStep => ({
  id: 'halter-abhilfe',
  title: 'Abhilfe',
  question: 'Wie verhinderst du dieses Vertauschen am sichersten?',
  choices: konChoices(
    rng,
    { content: rng.pick(['Einem der beiden einen anderen Lochabstand geben', 'Die Bohrungen an einem der beiden weiter auseinander setzen']) },
    rng.shuffle<KonWrong>([
      { content: 'Beide Halter in verschiedenen Farben lackieren', mis: 'kon-mis-mo-beschriften', why: ex('Eine Farbe muss jemand sehen und beachten. Lassen sich die Halter trotzdem vertauschen?', 'Lassen sich bunte Halter trotzdem vertauschen?') },
      { content: 'Nach der Montage bei jedem Gerät die Höhen nachmessen', mis: 'kon-mis-mo-endpruefung' },
      { content: 'Allen Haltern denselben Lochabstand geben, damit sie überall passen', mis: 'kon-mis-mo-vertauschen', why: ex('Dann passt jeder Halter an jeden Platz. Hilft das gegen das Vertauschen?', 'Dann passt jeder Halter an jeden Platz.') },
      { content: 'Die Leute in der Montage deutlich auf den Unterschied hinweisen', mis: 'kon-mis-mo-sorgfalt' },
    ]),
    focus,
  ),
  hint: 'Der Fehler soll gar nicht mehr möglich sein, auch wenn jemand nicht hinschaut.',
  explanation: ex(`Halter und Gehäuse ändern sich dabei gemeinsam. Passen die Bohrungen nicht mehr auf die Gewinde am anderen Platz, lässt sich der falsche Halter nicht anschrauben.${last ? ' Der Preis: ein Bohrbild mehr in Fertigung und Lager.' : ''}`, 'Der falsche Halter darf nicht auf die Gewinde passen.'),
  cards: ['kon-baugruppe', 'kon-poka-yoke'],
})

const tauschen: KonGenerator = {
  kind: 'halter-tauschen',
  part: 'pokayoke',
  weights: { 1: 3, 2: 3 },
  errors: ['kon-mis-mo-vertauschen', 'kon-mis-mo-beschriften', 'kon-mis-mo-endpruefung', 'kon-mis-mo-sorgfalt'],
  generate(level, rng, ref, focus) {
    const count = level === 1 ? 3 : 4
    const none = rng.chance(level === 1 ? 0.25 : 0.15)
    const distances = rng.shuffle(DISTANCES)
    const heights = rng.shuffle(HEIGHTS)
    const screw = rng.pick(SCREWS)
    const other = rng.pick(SCREWS.filter((s) => s !== screw))
    // A und B passen an denselben Platz, sind aber verschieden hoch (außer bei „keinem“); C hat einen anderen Abstand oder andere Schrauben
    const a: Bracket = { distance: distances[0], screw, height: heights[0] }
    const b: Bracket = none ? { distance: distances[0], screw: other, height: heights[1] } : { distance: distances[0], screw, height: heights[1] }
    const c: Bracket = { distance: distances[1], screw, height: rng.pick([heights[0], heights[2]]) }
    // vierter Halter: gleicht C ganz (vertauschen schadet nicht) oder ist rundum anders
    const d: Bracket = rng.chance(0.5) ? c : { distance: distances[2], screw, height: rng.pick([heights[1], heights[3]]) }
    const list = rng.shuffle([a, b, c, ...(count === 4 ? [d] : [])])
    const pairs = list.flatMap((_, i) => list.slice(i + 1).map((__, k) => [i, i + 1 + k] as const))
    const hurt = pairs.filter(([i, j]) => swapHurts(list[i], list[j]))
    if (hurt.length !== (none ? 0 : 1)) return null
    const right = none ? NONE : pairText(...hurt[0])
    // verlockend: gleiche Höhe, gleiche Schrauben, ganz gleiche Teile
    const rank = ([i, j]: readonly [number, number]) => (swappable(list[i], list[j]) ? 0 : list[i].distance === list[j].distance ? 0 : list[i].height === list[j].height ? 1 : 2)
    const wrong: KonWrong[] = [
      ...rng.shuffle(pairs.filter((p) => !hurt.includes(p))).sort((p, q) => rank(p) - rank(q)).slice(0, none ? 3 : 2).map(([i, j]) => ({ content: pairText(i, j), mis: 'kon-mis-mo-vertauschen', why: pairWhy(list[i], list[j]) })),
      ...(none ? [] : [{ content: NONE, mis: 'kon-mis-mo-vertauschen' }]),
    ]
    const id = bracketsId(list)
    const find: GuidedStep = {
      id: 'halter-tausch',
      title: 'Vertauschen',
      question: 'Welche beiden Halter lassen sich vertauschen, sodass alle Schrauben greifen und trotzdem etwas falsch ist?',
      choices: konChoices(rng, { content: right }, wrong, focus),
      hint: 'Vergleiche zuerst Lochabstand und Schrauben, danach die Höhe.',
      explanation: none
        ? ex('Damit ein Halter an den Platz eines anderen passt, müssen Lochabstand und Schrauben gleich sein. Verschieden hohe Halter unterscheiden sich hier immer in einem von beiden.', 'Jeder Tausch scheitert am Lochabstand oder an den Schrauben, oder er schadet nicht.')
        : ex(`${right} haben denselben Lochabstand und dieselben Schrauben, sind aber verschieden hoch. Jeder passt an den Platz des anderen, und danach stimmt die Höhe nicht.`, 'Gleiche Bohrungen, gleiche Schrauben, andere Höhe: Das lässt sich vertauschen.'),
      cards: ['kon-baugruppe'],
      figure: id,
    }
    const steps = level === 2 && !none ? [find, swapFix(rng, true, focus)] : [find]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Lassen sich die Halter verwechseln?',
        situation: `Ein Gerät hat ${count === 3 ? 'drei' : 'vier'} Halter, jeder mit zwei Schrauben und eigenem Platz am Gehäuse. Die Höhe entscheidet, ob das Gerät funktioniert.`,
        steps,
        cards: ['kon-baugruppe', 'kon-poka-yoke'],
        resultQuestion: 'Vertauschen mit Folgen:',
        resultText: none ? 'Bei keinem Paar möglich.' : `${right}: gleiche Bohrungen und Schrauben, verschiedene Höhe.`,
        resultFigure: id,
      },
      form: `halter-tauschen:${level}:${list.map(bracketCode).join('+')}`,
      substance: `halter-${count}`,
    }
  },
}

// ---------------------------------------------------------------- Baugruppe mit vier Teilen

type Trouble = 'verdreht' | 'gewendet' | 'beides' | 'vertauscht'
export const troubleOf = (s: Station): Trouble | null => {
  if ('pair' in s) return swapHurts(...s.pair) ? 'vertauscht' : null
  const c = countPoses(s.plate)
  if (c.wrong === 0) return null
  return c.wrongBack === 0 ? 'verdreht' : c.wrongTurned === 0 ? 'gewendet' : 'beides'
}
const TROUBLE_TEXT: Readonly<Record<Trouble, string>> = {
  verdreht: 'Es lässt sich verdreht falsch anschrauben, gewendet nicht',
  gewendet: 'Es lässt sich gewendet falsch anschrauben, nur gedreht nicht',
  beides: 'Es lässt sich verdreht und auch gewendet falsch anschrauben',
  vertauscht: 'Die beiden Halter lassen sich gegeneinander vertauschen',
}

const PLATE_PARTS: readonly PartName[] = ['deckel', 'flansch', 'blende', 'sensor', 'schild', 'fuss']
const isRound = (name: PartName) => name === 'flansch'
const REGULAR: readonly PatternId[] = ['quadrat', 'rechteck', 'zwei']
// unsichere Platten: ohne „zwei“, denn bei nur zwei Bohrungen hilft kein Versetzen (gedreht und gewendet passen sie immer)
const REGULAR_BAD: readonly PatternId[] = ['quadrat', 'rechteck']
const ROUND_REGULAR: readonly PatternId[] = ['kreis3', 'kreis4', 'kreis5', 'kreis6']

function safeStation(rng: Rng, name: PartName): Station {
  if (name === 'halter') {
    const [d1, d2] = rng.shuffle(DISTANCES)
    const [h1, h2] = rng.shuffle(HEIGHTS)
    const screw = rng.pick(SCREWS)
    // ganz gleich (Tauschen schadet nicht) oder mit verschiedenem Lochabstand
    return rng.chance(0.5) ? { name, pair: [{ distance: d1, screw, height: h1 }, { distance: d1, screw, height: h1 }] } : { name, pair: [{ distance: d1, screw, height: h1 }, { distance: d2, screw, height: h2 }] }
  }
  const tries: Plate[] = isRound(name)
    ? [plateOf(rng.pick(ROUND_REGULAR), 'egal', rng.int(0, 3)), plateOf('kreis4-versetzt', rng.pick(['pfeil', 'oben', 'seite']), rng.int(0, 3))]
    : [plateOf(rng.pick(REGULAR), 'egal', rng.int(0, 3)), plateOf(rng.pick(['seitlich', 'recht-versetzt', 'recht-gross']), rng.pick(['pfeil', 'oben', 'seite']), rng.int(0, 7)), plateOf('trapez', 'oben', 0)]
  return { name, plate: rng.pick(tries) }
}
function badStation(rng: Rng, name: PartName, level: number): Station {
  if (name === 'halter') {
    const [h1, h2] = rng.shuffle(HEIGHTS)
    const [distance, screw] = [rng.pick(DISTANCES), rng.pick(SCREWS)]
    return { name, pair: [{ distance, screw, height: h1 }, { distance, screw, height: h2 }] }
  }
  const marks: readonly Mark[] = ['pfeil', 'seite', 'oben']
  if (isRound(name)) return { name, plate: plateOf(rng.pick(level === 2 ? ROUND_REGULAR : [...ROUND_REGULAR, 'kreis6-fehlt']), rng.pick(marks), 0, rng.chance(0.2)) }
  return { name, plate: plateOf(rng.pick(level === 2 ? REGULAR_BAD : [...REGULAR_BAD, 'schraeg', 'gross', 'trapez']), rng.pick(marks), rng.int(0, 7), rng.chance(0.2)) }
}

const severalFit = (plate: Plate) => countPoses(plate).fit > 1
const safeWhy = (s: Station, n: number) => {
  if ('pair' in s) return swappable(...s.pair) ? ex(`Die beiden Halter an Stelle ${n} sind ganz gleich. Was wäre nach dem Tauschen anders?`, 'Was wäre nach dem Tauschen anders?') : ex(`Vergleiche die Bohrungen der beiden Halter an Stelle ${n}. Passt einer an den Platz des anderen?`, 'Passt ein Halter an den Platz des anderen?')
  if (severalFit(s.plate)) return ex('Dieses Teil passt in mehreren Lagen. Lies, welche davon richtig sind.', 'Lies, welche Lagen hier richtig sind.')
  return ex('Dreh und wende dieses Teil in Gedanken. Liegen in einer anderen Lage wieder alle Bohrungen richtig?', 'Liegen in einer anderen Lage wieder alle Bohrungen richtig?')
}
const safeMis = (s: Station) => ('pair' in s ? 'kon-mis-mo-vertauschen' : severalFit(s.plate) ? 'kon-mis-mo-symmetrie-schlecht' : 'kon-mis-mo-versetzt')

const baugruppe: KonGenerator = {
  kind: 'baugruppe',
  part: 'pokayoke',
  weights: { 2: 4, 3: 6 },
  errors: [
    'kon-mis-mo-vertauschen', 'kon-mis-mo-symmetrie-schlecht', 'kon-mis-mo-versetzt', 'kon-mis-mo-wenden', 'kon-mis-mo-passt-richtig', 'kon-mis-mo-passt-nicht', 'kon-mis-mo-beschriften', 'kon-mis-mo-endpruefung', 'kon-mis-mo-sorgfalt', 'kon-mis-mo-ohne-preis',
    'kon-mis-mo-symmetrie-gut',
  ],
  generate(level, rng, ref, focus) {
    const names = rng.shuffle<PartName>(['halter', 'flansch', ...rng.shuffle(PLATE_PARTS.filter((n) => !isRound(n))).slice(0, 2)])
    const target = rng.pick(names)
    const stations = names.map((name) => (name === target ? badStation(rng, name, level) : safeStation(rng, name)))
    // zwei Platten mit demselben Bohrbild ließen sich gegeneinander vertauschen: ein zweiter Fehler
    const patterns = stations.flatMap((s) => ('plate' in s ? [s.plate.pattern.id] : []))
    if (new Set(patterns).size < patterns.length) return null
    const at = names.indexOf(target)
    const trouble = troubleOf(stations[at])
    if (!trouble || stations.some((s, i) => i !== at && troubleOf(s) !== null)) return null
    const id = stationsId(stations)
    const isPair = target === 'halter'
    const the = `Teil ${at + 1} (${PART_NAME[target]})`
    const find: GuidedStep = {
      id: 'baugruppe-teil',
      title: 'Schwachstelle finden',
      question: 'Bei welchem Teil ist ein Montagefehler möglich, obwohl alle Schrauben greifen?',
      choices: stations.map((s, i) => {
        const base = { id: i === at ? 'richtig' : `teil-${i + 1}`, content: `Teil ${i + 1}: ${PART_NAME[s.name]}`, spot: String(i + 1), correct: i === at }
        return i === at ? base : { ...base, errorRuleId: safeMis(s), whyWrong: safeWhy(s, i + 1) }
      }),
      hint: 'Nimm jedes Teil einzeln: Dreh es, wende es und tausche es gegen ein ähnliches. Passt es dann noch?',
      explanation: ex(`${the} lässt sich auch dann anschrauben, wenn etwas falsch ist. Bei den anderen Teilen passt entweder nur das Richtige, oder alles, was passt, ist auch richtig.`, `${the} lässt sich auch falsch anschrauben.`),
      cards: ['kon-baugruppe', 'kon-lagen'],
      figure: id,
    }
    const wrongTrouble = (t: Trouble): KonWrong => {
      if (t === 'vertauscht') return { content: 'Es lässt sich mit einem anderen Teil der Baugruppe vertauschen', mis: 'kon-mis-mo-vertauschen', why: ex('Vergleiche sein Bohrbild mit den anderen drei Teilen. Ist eines gleich?', 'Hat ein anderes Teil dasselbe Bohrbild?') }
      if (t === 'beides') return { content: TROUBLE_TEXT[t], mis: trouble === 'gewendet' ? 'kon-mis-mo-versetzt' : 'kon-mis-mo-wenden', why: ex('Prüfe Drehen und Wenden einzeln. Sitzt danach beide Male etwas falsch?', 'Sitzt beide Male etwas falsch?') }
      return { content: TROUBLE_TEXT[t], mis: t === 'verdreht' ? 'kon-mis-mo-wenden' : 'kon-mis-mo-versetzt', why: ex('Prüfe beides: Dreh das Teil, und leg es danach mit der Rückseite nach vorn auf.', 'Prüfe beides, Drehen und Wenden.') }
    }
    const what: GuidedStep = {
      id: 'baugruppe-fehler',
      title: 'Was kann passieren?',
      question: `Was kann bei Teil ${at + 1} falsch laufen?`,
      choices: konChoices(
        rng,
        { content: TROUBLE_TEXT[trouble] },
        isPair
          ? [
              { content: 'Ein Halter lässt sich an den Platz des Flanschs schrauben', mis: 'kon-mis-mo-vertauschen', why: ex('Ein Halter hat zwei Bohrungen. Passen sie auf die Gewinde des Flanschs?', 'Passen die Bohrungen auf den Flansch?') },
              { content: 'Einer der Halter lässt sich gar nicht anschrauben', mis: 'kon-mis-mo-passt-nicht', why: ex('An seinem eigenen Platz passt jeder Halter. Gefährlich wird es erst, wenn etwas passt, das nicht passen soll.', 'Gefährlich ist, was passt und nicht passen soll.') },
              { content: 'Nichts, denn alle Schrauben greifen', mis: 'kon-mis-mo-passt-richtig' },
            ]
          : [...rng.shuffle((['verdreht', 'gewendet', 'beides'] as const).filter((t) => t !== trouble)).map(wrongTrouble), wrongTrouble('vertauscht'), { content: 'Nichts, denn alle Schrauben greifen', mis: 'kon-mis-mo-passt-richtig' }],
        focus,
      ),
      hint: isPair ? 'Vergleiche Bohrungen und Schrauben der beiden Halter, dann ihre Höhe.' : 'Prüfe getrennt: nur drehen, dann mit der Rückseite nach vorn auflegen.',
      explanation: isPair ? ex('Beide Halter haben denselben Lochabstand und dieselben Schrauben, aber verschiedene Höhen.', 'Gleiche Bohrungen, verschiedene Höhe.') : ex(`${plateWhy(stations[at] as Extract<Station, { plate: Plate }>)}`, `${TROUBLE_TEXT[trouble]}.`),
      cards: ['kon-baugruppe', 'kon-lagen'],
      figure: id,
    }
    const fix: GuidedStep = isPair
      ? swapFix(rng, level === 2, focus)
      : {
          id: 'baugruppe-abhilfe',
          title: 'Abhilfe',
          question: `Wie verhinderst du diesen Fehler bei Teil ${at + 1} am sichersten?`,
          choices: konChoices(
            rng,
            { content: `Eine Bohrung ${rng.pick(['', 'in Teil und Gehäuse '])}${isRound(target) ? 'auf dem Lochkreis' : 'zur Seite'} versetzen` },
            rng.shuffle<KonWrong>([
              { content: 'Einen Aufkleber mit der richtigen Lage anbringen', mis: 'kon-mis-mo-beschriften' },
              { content: 'Am Ende die Lage bei jedem Gerät prüfen', mis: 'kon-mis-mo-endpruefung' },
              { content: 'Die Arbeitsanweisung genauer schreiben und erklären', mis: 'kon-mis-mo-sorgfalt', why: ex('Eine Anweisung muss jemand lesen und beachten. Was hilft auch, wenn das einmal nicht geschieht?', 'Was hilft, wenn jemand die Anweisung nicht liest?') },
              { content: 'Das Bohrbild ganz regelmäßig machen', mis: 'kon-mis-mo-symmetrie-gut' },
            ]),
            focus,
          ),
          hint: 'Der Fehler soll gar nicht mehr möglich sein, auch wenn jemand nicht hinschaut.',
          explanation: ex('Versetzt wird in Teil und Gehäuse gemeinsam. Danach liegt in jeder falschen Lage mindestens eine Bohrung neben ihrem Gewinde. Die Form selbst verhindert den Fehler.', 'Dann passt keine falsche Lage mehr.'),
          cards: ['kon-poka-yoke', 'kon-symmetrie'],
        }
    const price: GuidedStep = {
      id: 'baugruppe-preis',
      title: 'Preis der Lösung',
      question: 'Welchen Nachteil nennst du dazu?',
      choices: konChoices(
        rng,
        { content: rng.pick(isPair ? ['Die beiden Halter lassen sich nicht mehr gleich bohren', 'Fertigung und Lager haben ein Bohrbild mehr, das kostet Aufwand'] : ['Das Teil passt nicht mehr an andere Geräte', 'Für ältere Geräte braucht man weiterhin ein anderes, eigenes Teil']) },
        rng.shuffle<KonWrong>([
          { content: 'Keinen, eine Lösung nach Poka Yoke kostet nie etwas', mis: 'kon-mis-mo-ohne-preis', why: ex('Irgendwer hat jetzt mehr Mühe als vorher. Geh den Weg des Teils durch, von der Zeichnung bis zum Einbau.', 'Wer hat jetzt mehr Mühe als vorher?') },
          { content: 'Jedes Gerät muss am Ende doch noch einmal geprüft werden', mis: 'kon-mis-mo-endpruefung', why: ex('Welchen Fehler soll man da noch finden? Die Form lässt ihn nicht mehr zu.', 'Welchen Fehler soll man da noch finden?') },
          { content: 'Die Montage braucht jetzt besonders geübte Leute', mis: 'kon-mis-mo-sorgfalt', why: ex('Ist die Arbeit mit der neuen Form schwieriger oder leichter geworden?', 'Ist die Arbeit schwieriger oder leichter geworden?') },
          { content: 'Das Teil braucht zusätzlich einen gut lesbaren Aufkleber', mis: 'kon-mis-mo-beschriften', why: ex('Wozu? Die Bohrungen zeigen schon von selbst, was passt.', 'Die Bohrungen zeigen schon, was passt.') },
        ]),
        focus,
      ),
      hint: 'Wer hat jetzt mehr Aufwand, obwohl die Montage sicherer ist?',
      explanation: ex('Zu jeder Lösung gehört ihr Preis: weniger Gleichteile, mehr Sorten im Lager oder ein teureres Teil. In der Prüfung gibt es dafür eigene Punkte.', 'Weniger Gleichteile und mehr Sorten: Das ist der Preis.'),
      cards: ['kon-poka-yoke', 'kon-baugruppe'],
    }
    const steps = level === 2 ? [find, what, fix] : [find, what, fix, price]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Baugruppe auf Montagefehler prüfen',
        situation: `An ein Gehäuse kommen vier Teile. Unter jedem steht, was richtig sitzen muss.${stations.some((s) => 'plate' in s && s.plate.collar) ? ' Ein Bund hinten greift in das Gehäuse: Damit liegt das Teil gewendet nicht an.' : ''}`,
        steps,
        cards: ['kon-baugruppe', 'kon-poka-yoke'],
        resultQuestion: 'Die Schwachstelle:',
        resultText: `${the}: ${TROUBLE_TEXT[trouble]}.`,
        resultFigure: id,
      },
      form: `baugruppe:${level}:${target}:${trouble}:${'plate' in stations[at] ? plateCode((stations[at] as { plate: Plate }).plate) : 'paar'}:${stations.map((s) => ('plate' in s ? `${s.name}${s.plate.pattern.id}` : 'halter')).join('+')}`,
      substance: `baugruppe-${target}`,
    }
  },
}
const plateWhy = ({ plate }: { readonly plate: Plate }) => {
  const c = countPoses(plate)
  const turned = c.wrongTurned === 0 ? 'Gedreht mit der Vorderseite vorn ist nichts falsch' : `Gedreht mit der Vorderseite vorn gibt es ${c.wrongTurned === 1 ? 'eine falsche Lage' : `$${c.wrongTurned}$ falsche Lagen`}`
  const back = plate.collar ? 'gewendet liegt es wegen des Bunds nicht an' : c.wrongBack === 0 ? 'gewendet keine' : `gewendet ${c.wrongBack === 1 ? 'eine' : `$${c.wrongBack}$`}`
  return `Richtig heißt hier: ${MARK_SHORT[plate.mark]}. ${turned}, ${back}.`
}

// ---------------------------------------------------------------- Fehlerkette

const kette: KonGenerator = {
  kind: 'fehlerkette',
  part: 'pokayoke',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-mo-kette', 'kon-mis-mo-beschriften', 'kon-mis-mo-endpruefung', 'kon-mis-mo-sorgfalt'],
  generate(level, rng, ref, focus) {
    const chain: ErrorChain = rng.pick(ERROR_CHAINS)
    const items = CHAIN_LINKS.map((link) => ({ id: link, content: `${chain.steps[link]}` }))
    let start = rng.shuffle(CHAIN_LINKS)
    if (start.join() === CHAIN_LINKS.join()) start = [...start].reverse()
    const order: GuidedStep = {
      id: 'kette-ordnen',
      title: 'Fehlerkette',
      question: 'In welcher Reihenfolge entsteht der Schaden? Beginne bei der Quelle.',
      choices: [],
      order: {
        first: 'Quelle',
        last: 'Folge',
        items,
        start,
        traps: [
          { kind: 'reversed', errorRuleId: 'kon-mis-mo-kette', whyWrong: ex('Du hast hinten angefangen. Was war schon da, bevor jemand etwas falsch gemacht hat?', 'Fang bei dem an, was vorher schon da war.') },
          swapTrap('fehler', 'handlung', 'kon-mis-mo-kette'),
          swapTrap('handlung', 'quelle', 'kon-mis-mo-kette'),
          swapTrap('folge', 'fehler', 'kon-mis-mo-kette'),
        ],
      },
      hint: 'Was war schon in der Konstruktion angelegt? Was tut dann jemand, was ist danach falsch, und was passiert am Ende?',
      explanation: { detailed: CHAIN_LINKS.map((l) => `${LINK_NAME[l]}: ${chain.steps[l]}.`).join('\n'), short: 'Erst die Quelle, dann die Handlung, der Fehler und zuletzt die Folge.' },
      cards: ['kon-fehlerkette'],
    }
    const act: GuidedStep = {
      id: 'kette-eingriff',
      title: 'Wo eingreifen?',
      question: `Welche Maßnahme beim Beispiel „${chain.name}“ setzt am frühesten an?`,
      choices: konChoices(
        rng,
        { content: chain.prevents },
        rng.shuffle<KonWrong>([
          { content: 'Einen gut lesbaren Hinweis neben die Stelle kleben', mis: 'kon-mis-mo-beschriften', why: ex('Der Hinweis wirkt erst bei der Handlung, und nur, wenn ihn jemand liest. Geht es noch früher?', 'Ein Hinweis wirkt erst bei der Handlung.') },
          { content: 'Jedes fertige Gerät vor dem Verpacken einmal ausprobieren', mis: 'kon-mis-mo-endpruefung' },
          { content: 'Den Schaden beim Kunden schnell und kostenlos beheben', mis: 'kon-mis-mo-kette', why: ex('Da ist die Folge schon eingetreten. Geh in der Kette so weit nach vorn wie möglich.', 'Da ist die Folge schon eingetreten.') },
          { content: 'In der Montage nur erfahrene Leute einsetzen, die gut aufpassen', mis: 'kon-mis-mo-sorgfalt' },
        ]),
        focus,
      ),
      hint: 'Geh in der Kette so weit nach vorn wie möglich.',
      explanation: ex('Diese Maßnahme beseitigt die Quelle. Der falsche Griff ist dann nicht mehr möglich oder schadet nicht mehr.', 'Sie wirkt an der Quelle, vor dem falschen Griff.'),
      cards: ['kon-fehlerkette', 'kon-poka-yoke'],
      figure: errorChainId,
    }
    const steps = level === 1 ? [order] : [order, act]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `Vom Entwurf zum Schaden: ${chain.name}`,
        steps,
        cards: ['kon-fehlerkette'],
        resultQuestion: 'Die Kette:',
        resultText: CHAIN_LINKS.map((l) => `${LINK_NAME[l]}: ${chain.steps[l]}`).join('\n'),
        resultFigure: errorChainId,
      },
      form: `fehlerkette:${level}:${chain.id}:${start.map((s) => s[0] + s[1]).join('')}`,
      substance: `kette-${chain.id}`,
    }
  },
}

export const MONTAGE_BAUGRUPPE_GENERATORS: readonly KonGenerator[] = [tauschen, baugruppe, kette]
