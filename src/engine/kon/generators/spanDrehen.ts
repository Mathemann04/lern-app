import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { moneyNumber, moneyTex, numberTex, withUnit } from '../format.ts'
import { type Access, type Shaft, type Side, accessOf, chipShare, keptShare, randomShaft, reachable, setupsOf, shapeOf, thickest } from '../shaft.ts'
import { TURNING_SPOTS, turnSpotId, turnTilesId } from '../turnSpots.ts'
import { collarId, shaftId } from '../turnFigures.ts'
import { type Amount, amountStep, complete, euros, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Drehteile und Aufspannung (M15 Schritt 3b), Unterthema „Drehteile und Aufspannung“:
// - welle-bild: unter vier Wellen die finden, die in einer Aufspannung fertig wird (Einstieg) bzw. am schlechtesten zu drehen ist
// - welle-stelle: Welle im Drehfutter, den Abschnitt antippen, den der Meißel nicht erreicht; Klausurniveau jeden Abschnitt zuordnen
// - dreh-bild, dreh-stelle: Bild wählen, ungünstige Stelle finden (spots.ts)
// - spaene: Anteil der Späne bei einer Welle mit großem Bund, Kosten im Jahr (auch frei)

const PART = 'drehteile'
const WELLE = 'kon-aufspannung'
const seen = (s: Shaft) => `Welle, Durchmesser von links: ${s.map((x) => x.d).join(', ')} mm`
const word = (n: number) => ['null', 'einem', 'zwei', 'drei', 'vier', 'fünf'][n]

// verschiedene Wellen, damit keine Antwort doppelt ist
function shaftsOf(rng: Rng, kinds: readonly ('eine' | 'zwei' | 'tal')[], count: number): Shaft[] {
  const out: Shaft[] = []
  for (const k of kinds) {
    let s: Shaft
    do s = randomShaft(rng, count, k)
    while (out.some((o) => shapeOf(o) === shapeOf(s) || seen(o) === seen(s)))
    out.push(s)
  }
  return out
}

const bild: KonGenerator = {
  kind: 'welle-bild',
  part: PART,
  weights: { 1: 5, 2: 3 },
  errors: ['kon-mis-sp-taille', 'kon-mis-sp-umspannen', 'kon-mis-sp-seite', 'kon-mis-sp-vollem', 'kon-mis-sp-sorgfalt', 'kon-mis-sp-verschieden'],
  generate(level, rng, ref, focus) {
    const cards = [WELLE]
    if (level === 1) {
      const [good, ...bad] = shaftsOf(rng, ['eine', ...rng.shuffle(['zwei', 'zwei', 'tal'] as const)], rng.pick([3, 4]))
      const first: GuidedStep = {
        id: 'welle-bild',
        title: 'Eine Aufspannung',
        question: 'Welche dieser Wellen lässt sich in einer einzigen Aufspannung fertig drehen?',
        choices: konChoices(
          rng,
          { content: seen(good), figure: shaftId(good) },
          bad.map((s) => ({
            content: seen(s),
            figure: shaftId(s),
            mis: setupsOf(s) === 'tal' ? 'kon-mis-sp-taille' : 'kon-mis-sp-umspannen',
            why: setupsOf(s) === 'tal' ? ex('Hier liegt ein dünner Abschnitt zwischen zwei dickeren. Dorthin kommt der Meißel von keiner Seite.', 'Ein dünner Abschnitt liegt zwischen zwei dickeren.') : ex('Die dickste Stelle liegt innen. Von einer Seite aus erreicht der Meißel nur, was davor liegt. Danach muss man umspannen.', 'Die dickste Stelle liegt innen, also muss man umspannen.'),
          })),
          focus,
        ),
        hint: 'Stell dir vor, der Meißel kommt von einem Ende. Wird die Welle auf seinem Weg nur dicker?',
        explanation: ex('Bei dieser Welle fallen die Durchmesser nur nach einer Seite. Von dort erreicht der Meißel alle Abschnitte nacheinander.', 'Die Durchmesser fallen nur nach einer Seite.'),
        cards,
      }
      const why: GuidedStep = {
        id: 'welle-warum',
        title: 'Vorteil',
        question: 'Was bringt es, wenn das Teil bis zum Schluss eingespannt bleibt?',
        choices: konChoices(
          rng,
          { content: rng.pick(['Es spart Zeit, und alle Absätze laufen genau zueinander', 'Alle Durchmesser haben genau dieselbe Mitte', 'Nichts verschiebt sich, und das Umspannen entfällt']) },
          [
            { content: 'Es bleibt mehr Werkstoff am Teil stehen', mis: 'kon-mis-sp-vollem', why: ex('Wie viel Werkstoff bleibt, legt die Zeichnung fest. Was passiert mit der Lage des Teils, wenn man es neu einspannt?', 'Was passiert mit der Lage beim neuen Einspannen?') },
            { content: 'Man darf das Teil dadurch schneller drehen lassen', mis: 'kon-mis-sp-umspannen', why: ex('Die Drehzahl hängt an Werkstoff und Durchmesser. Was passiert mit der Lage des Teils, wenn man es neu einspannt?', 'Die Drehzahl hängt an Werkstoff und Durchmesser.') },
            { content: 'Nichts, auf die Aufspannung kommt es nicht an', mis: 'kon-mis-sp-umspannen', why: ex('Stell dir das Umspannen vor: Was macht die Maschine so lange, und trifft das Drehfutter die alte Lage genau?', 'Trifft das Drehfutter die alte Lage genau?') },
          ],
          focus,
        ),
        hint: 'Sitzt ein Teil nach dem Umspannen wieder ganz genau an derselben Stelle?',
        explanation: ex('Nach jedem Umspannen sitzt das Teil ein wenig anders, und es kostet Zeit. In einer Aufspannung haben alle Abschnitte dieselbe Drehachse.', 'Ohne Umspannen haben alle Abschnitte dieselbe Drehachse.'),
        cards,
        figure: shaftId(good, { clamp: good[0].d === thickest(good) ? 'links' : 'rechts' }),
      }
      const steps = [first, why]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Wellen vergleichen', steps, cards, resultQuestion: 'In einer Aufspannung:', resultText: 'Die Durchmesser fallen nur nach einer Seite.', resultFigure: shaftId(good, { clamp: good[0].d === thickest(good) ? 'links' : 'rechts' }) },
        form: `welle-bild:1:${[good, ...bad].map(shapeOf).join('+')}`,
        substance: 'welle-bild-eine',
      }
    }
    const [worst, ...better] = shaftsOf(rng, ['tal', 'eine', ...rng.shuffle(['zwei', rng.pick(['eine', 'zwei'] as const)] as const)], 4)
    const first: GuidedStep = {
      id: 'welle-schlecht',
      title: 'Am ungünstigsten',
      question: 'Welche dieser Wellen ist am ungünstigsten zu drehen?',
      choices: konChoices(
        rng,
        { content: seen(worst), figure: shaftId(worst) },
        better.map((s) => ({
          content: seen(s),
          figure: shaftId(s),
          mis: setupsOf(s) === 'eine' ? 'kon-mis-sp-seite' : 'kon-mis-sp-umspannen',
          why: setupsOf(s) === 'eine' ? ex('Diese Welle wird sogar in einer Aufspannung fertig. Such eine, bei der ein Abschnitt versteckt liegt.', 'Diese Welle wird in einer Aufspannung fertig.') : ex('Hier genügt einmal umspannen, dann ist jeder Abschnitt erreichbar. Bei einer anderen Welle hilft auch das nicht.', 'Hier genügt einmal umspannen. Es gibt eine schlechtere.'),
        })),
        focus,
      ),
      hint: 'Such einen Abschnitt, vor dem auf beiden Seiten etwas Dickeres steht.',
      explanation: ex('Ein Abschnitt liegt zwischen zwei dickeren. Der normale Drehmeißel stößt von beiden Seiten an, man braucht einen besonderen, schmalen Meißel.', 'Ein Abschnitt liegt zwischen zwei dickeren.'),
      cards,
    }
    const fix: GuidedStep = {
      id: 'welle-besser',
      title: 'Besser gestalten',
      question: 'Wie sollte man die Durchmesser stattdessen anordnen?',
      choices: konChoices(
        rng,
        { content: rng.pick(['Nach einer Seite hin immer dünner', 'Vom dicksten Abschnitt aus nach außen immer dünner', 'Die dickste Stelle innen oder am Ende, nach außen nur dünner']) },
        rng.shuffle<KonWrong>([
          { content: 'Abwechselnd dick und dünn, damit die Welle ausgewogen ist', mis: 'kon-mis-sp-taille' },
          { content: 'In der Mitte am dünnsten, damit Werkstoff gespart wird', mis: 'kon-mis-sp-taille', why: ex('Gespart wird dadurch nichts, das Rohteil ist genauso dick. Was steht dem Meißel dann im Weg?', 'Das Rohteil ist genauso dick. Was steht dem Meißel im Weg?') },
          { content: 'Beliebig, solange beim Drehen genau gearbeitet wird', mis: 'kon-mis-sp-sorgfalt' },
          { content: 'Jeden Abschnitt möglichst mit einem eigenen Meißel', mis: 'kon-mis-sp-verschieden', why: ex('Ein Meißel dreht viele Durchmesser. Worauf trifft er auf seinem Weg ins Teil?', 'Ein Meißel dreht viele Durchmesser.') },
        ]),
        focus,
      ),
      hint: 'Der Meißel kommt von außen. Was darf ihm auf seinem Weg nicht begegnen?',
      explanation: ex('Fallen die Durchmesser nach außen ab, ist jeder Abschnitt von einem Ende aus erreichbar. Fallen sie nur nach einer Seite, entfällt sogar das Umspannen.', 'Nach außen hin dünner heißt: Jeder Abschnitt ist erreichbar.'),
      cards,
      figure: shaftId(worst),
    }
    const steps = [first, fix]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Wellen vergleichen', steps, cards, resultQuestion: 'Am ungünstigsten:', resultText: 'Ein dünner Abschnitt zwischen zwei dickeren ist von keiner Seite gut erreichbar.', resultFigure: shaftId(worst) },
      form: `welle-bild:2:${[worst, ...better].map(shapeOf).join('+')}`,
      substance: 'welle-bild-tal',
    }
  },
}

// ---------------------------------------------------------------- Abschnitte erreichen

const other = (s: Side): Side => (s === 'links' ? 'rechts' : 'links')
const ACCESS_TEXT: Readonly<Record<Access, string>> = { rechts: 'Nur von rechts', links: 'Nur von links', beide: 'Von beiden Seiten', keine: 'Von keiner Seite' }
const WAYS = {
  drehen: 'Erst nach dem Umspannen, von der anderen Seite',
  nie: 'Auch nach dem Umspannen nicht mit diesem Meißel',
  vorbei: 'Ohne Umspannen, der Meißel fährt am dickeren Abschnitt vorbei',
  langsam: 'Ohne Umspannen, wenn man langsam und vorsichtig dreht',
} as const

const stelle: KonGenerator = {
  kind: 'welle-stelle',
  part: PART,
  weights: { 2: 5, 3: 5 },
  errors: ['kon-mis-sp-seite', 'kon-mis-sp-taille', 'kon-mis-sp-umspannen', 'kon-mis-sp-sorgfalt'],
  generate(level, rng, ref, focus) {
    const cards = [WELLE]
    const count = rng.pick([4, 5])
    if (level === 2) {
      const clamp = rng.pick(['links', 'rechts'] as const)
      const from = other(clamp)
      let s: Shaft
      let hidden: number[]
      const held = () => (clamp === 'links' ? 0 : s.length - 1)
      do {
        s = randomShaft(rng, count, rng.pick(['zwei', 'tal'] as const))
        hidden = s.map((_, i) => i).filter((i) => i !== held() && !reachable(s, i, from))
      } while (hidden.length !== 1)
      const target = hidden[0]
      const figure = shaftId(s, { clamp, numbers: true })
      const tap: GuidedStep = {
        id: 'welle-stelle',
        title: 'Verdeckter Abschnitt',
        question: `Der Meißel kommt von ${from}. Welchen Abschnitt erreicht er in dieser Aufspannung nicht?`,
        choices: s.flatMap((_, i) => {
          if (i === held()) return []
          const base = { content: `Abschnitt ${i + 1}`, spot: String(i + 1), correct: i === target }
          return [i === target ? { ...base, id: 'richtig' } : { ...base, id: `abschnitt-${i + 1}`, errorRuleId: 'kon-mis-sp-seite', whyWrong: ex(`Bis Abschnitt ${i + 1} trifft der Meißel von ${from} aus auf nichts Dickeres. Er kommt also hin.`, `Vor Abschnitt ${i + 1} steht nichts Dickeres.`) }]
        }),
        hint: `Geh von ${from} nach ${clamp} durch die Welle und achte auf den ersten Abschnitt, der wieder dünner wird.`,
        explanation: ex(`Auf dem Weg von ${from} liegt vor Abschnitt ${target + 1} ein dickerer Abschnitt. Daran stößt der Meißel an.`, `Vor Abschnitt ${target + 1} liegt ein dickerer.`),
        cards,
        figure,
      }
      const back = reachable(s, target, clamp)
      const way: GuidedStep = {
        id: 'welle-weg',
        title: 'Weg zum Abschnitt',
        question: `Wann kommt der Meißel an Abschnitt ${target + 1}?`,
        choices: konChoices(
          rng,
          { content: back ? WAYS.drehen : WAYS.nie },
          [
            back
              ? { content: WAYS.nie, mis: 'kon-mis-sp-taille', why: ex(`Geh jetzt vom anderen Ende aus los. Steht vor Abschnitt ${target + 1} auch dort etwas Dickeres?`, 'Steht vom anderen Ende aus auch etwas Dickeres davor?') }
              : { content: WAYS.drehen, mis: 'kon-mis-sp-umspannen', why: ex(`Schau auf die andere Seite: Auch dort steht vor Abschnitt ${target + 1} ein dickerer Abschnitt.`, 'Auch auf der anderen Seite steht etwas Dickeres davor.') },
            { content: WAYS.vorbei, mis: 'kon-mis-sp-seite' },
            { content: WAYS.langsam, mis: 'kon-mis-sp-sorgfalt', why: ex('Auch langsam stößt der Meißel an den dickeren Abschnitt. Es liegt an der Form, nicht am Tempo.', 'Es liegt an der Form, nicht am Tempo.') },
          ],
          focus,
        ),
        hint: 'Dreh die Welle in Gedanken um: Ist der Weg von der anderen Seite frei?',
        explanation: back ? ex(`Von ${clamp} steht vor Abschnitt ${target + 1} nichts Dickeres. Man muss die Welle dafür umspannen, das kostet Zeit und Genauigkeit.`, 'Von der anderen Seite ist der Weg frei.') : ex(`Abschnitt ${target + 1} liegt zwischen zwei dickeren. Dafür braucht man einen schmalen Stechmeißel, besser ändert man die Gestalt.`, `Abschnitt ${target + 1} liegt zwischen zwei dickeren.`),
        cards,
        figure,
      }
      const steps = [tap, way]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Kommt der Meißel überall hin?', situation: `Die Welle ist ${clamp} im Drehfutter eingespannt. Der eingespannte Abschnitt wird jetzt nicht gedreht.`, steps, cards, resultQuestion: `Abschnitt ${target + 1}:`, resultText: `${back ? WAYS.drehen : WAYS.nie}.`, resultFigure: figure },
        form: `welle-stelle:2:${shapeOf(s)}:${clamp}`,
        substance: `welle-stelle-${back ? 'zwei' : 'tal'}`,
      }
    }
    const setups = rng.pick(['zwei', 'tal', 'tal'] as const)
    const s = randomShaft(rng, count, setups)
    const figure = shaftId(s, { numbers: true })
    const targets = (['rechts', 'links', 'beide', 'keine'] as const).map((id) => ({ id: id as string, content: ACCESS_TEXT[id] }))
    const thickerBeside = (i: number, side: Side) => !reachable(s, i, side)
    const rows: MatchRow[] = s.map((_, i) => {
      const answer = accessOf(s, i)
      return {
        id: `abschnitt-${i + 1}`,
        content: `Abschnitt ${i + 1}`,
        spot: String(i + 1),
        answer,
        traps: targets
          .filter((t) => t.id !== answer)
          .map((t) => {
            // Seite, die der Lernende für frei hält, obwohl dort etwas Dickeres steht
            const blocked = (['links', 'rechts'] as const).find((side) => (t.id === side || t.id === 'beide') && thickerBeside(i, side))
            if (blocked) return rowTrap(t.id, answer === 'keine' ? 'kon-mis-sp-taille' : 'kon-mis-sp-seite', ex(`Geh von ${blocked} auf Abschnitt ${i + 1} zu: Vorher kommt ein dickerer Abschnitt.`, `Von ${blocked} kommt vorher ein dickerer Abschnitt.`))
            const free = (['links', 'rechts'] as const).find((side) => t.id !== side && !thickerBeside(i, side))!
            return rowTrap(t.id, 'kon-mis-sp-seite', ex(`Prüfe auch die andere Seite: Von ${free} steht vor Abschnitt ${i + 1} nichts Dickeres.`, `Von ${free} steht nichts Dickeres davor.`))
          }),
      }
    })
    const match: GuidedStep = {
      id: 'welle-seiten',
      title: 'Von welcher Seite?',
      question: 'Von welcher Seite kommt ein normaler Drehmeißel an jeden Abschnitt?',
      choices: [],
      match: { rows, targets },
      hint: 'Prüfe je Abschnitt zwei Wege: vom linken und vom rechten Ende. Jeder dickere Abschnitt davor sperrt den Weg.',
      explanation: { detailed: s.map((_, i) => `Abschnitt ${i + 1}: ${ACCESS_TEXT[accessOf(s, i)].replace(/^./, (c) => c.toLowerCase())}.`).join('\n'), short: 'Ein dickerer Abschnitt auf dem Weg sperrt diese Seite.' },
      cards,
      figure,
    }
    const ONCE = 'Eine Aufspannung genügt für alle Abschnitte'
    const TWICE = 'Zwei Aufspannungen, danach ist alles erreichbar'
    const NEVER = 'Auch mit zwei Aufspannungen bleibt etwas verdeckt'
    const right = setups === 'zwei' ? TWICE : NEVER
    const count2: GuidedStep = {
      id: 'welle-anzahl',
      title: 'Aufspannungen',
      question: 'Was heißt das für die Fertigung mit einem normalen Drehmeißel?',
      choices: konChoices(
        rng,
        { content: right },
        [
          setups === 'zwei'
            ? { content: NEVER, mis: 'kon-mis-sp-taille', why: ex('Geh deine Zuordnung noch einmal durch: Hat ein Abschnitt „Von keiner Seite“?', 'Hat ein Abschnitt „Von keiner Seite“?') }
            : { content: TWICE, mis: 'kon-mis-sp-taille', why: ex('Schau auf den Abschnitt mit „Von keiner Seite“. Ändert das Umspannen daran etwas?', 'Schau auf den Abschnitt mit „Von keiner Seite“.') },
          { content: ONCE, mis: 'kon-mis-sp-seite', why: ex('Dafür müssten alle Abschnitte von derselben Seite erreichbar sein. Prüfe das an deiner Zuordnung.', 'Sind alle Abschnitte von derselben Seite erreichbar?') },
          { content: 'Man spannt für jeden Abschnitt neu, das ist genauer', mis: 'kon-mis-sp-umspannen' },
        ],
        focus,
      ),
      hint: 'Zähl, wie oft „links“, „rechts“ und „keine“ vorkommt.',
      explanation: setups === 'zwei' ? ex('Einige Abschnitte gehen nur von links, andere nur von rechts. Man spannt also einmal um.', 'Links und rechts kommen vor, also einmal umspannen.') : ex('Ein Abschnitt zwischen zwei dickeren bleibt von beiden Seiten verdeckt. Man bräuchte dafür einen schmalen Stechmeißel oder eine bessere Gestalt.', 'Der Abschnitt zwischen zwei dickeren bleibt verdeckt.'),
      cards,
      figure,
    }
    const steps = [match, count2]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Welle beurteilen', situation: `Eine Welle mit ${word(s.length)} Abschnitten soll gedreht werden. Links und rechts darf gespannt werden.`, steps, cards, resultQuestion: 'Ergebnis:', resultText: `${right}.`, resultFigure: figure },
      form: `welle-stelle:3:${shapeOf(s)}`,
      substance: `welle-seiten-${setups}`,
    }
  },
}

// ---------------------------------------------------------------- Späne

const PARTS = ['Antriebswelle', 'Flanschwelle', 'Spindel', 'Lagerzapfen', 'Kurbelwelle eines Modells', 'Rollenachse'] as const
const RATIOS = [[80, 40], [100, 50], [60, 30], [100, 40], [75, 30], [120, 60], [50, 30], [90, 60]] as const
const LENGTHS = [[200, 20], [250, 25], [300, 30], [160, 40], [240, 24], [200, 40], [320, 32]] as const
const RULE = 'Das Volumen eines Zylinders ist Grundfläche mal Länge, und die Grundfläche wächst mit $d^2$.'
const percent = (r: Rational) => ratMul(r, rat(100))
const near = (r: Rational, digits: number) => (Math.abs(ratToNumber(r) * 10 ** digits - Math.round(ratToNumber(r) * 10 ** digits)) < 1e-9 ? '=' : '\\approx')
// Stahl: Dichte 7,85 g/cm³, auf 0,1 kg gerundet
const massOf = (d: number, l: number) => rat(Math.round((Math.PI / 4) * d * d * l * 7.85e-6 * 10), 10)

const spaene: KonGenerator = {
  kind: 'spaene',
  part: PART,
  weights: { 2: 3, 3: 4 },
  free: true,
  errors: ['kon-span-durchmesser', 'kon-span-rest', 'kon-span-laenge', 'kon-span-basis', 'kon-span-rohteil', 'kon-span-kosten', 'kon-mis-sp-vollem', 'kon-mis-sp-sorgfalt', 'kon-mis-sp-umspannen'],
  generate(level, rng, ref, focus) {
    const [D, d] = rng.pick(RATIOS)
    const [L, l] = rng.pick(LENGTHS)
    const name = rng.pick(PARTS)
    const place = rng.pick(['innen', 'rand'] as const)
    const rest = L - l
    const s: Shaft = place === 'rand' ? [{ d: D, l }, { d, l: rest }] : [{ d, l: Math.round(rest * 0.3) }, { d: D, l }, { d, l: rest - Math.round(rest * 0.3) }]
    const cards = ['kon-spaene']
    const figure = shaftId(s, { stock: true })
    const [kept, chips] = [keptShare(s), chipShare(s)]
    const linear = ratSub(rat(1), rat(D * l + d * rest, D * L))
    const thin = rat(d * d, D * D)
    const start = `${name}: Ø\u00a0$${d}\\,\\text{mm}$, zusammen $${L}\\,\\text{mm}$ lang, davon $${l}\\,\\text{mm}$ Bund mit Ø\u00a0$${D}\\,\\text{mm}$. Sie wird ganz aus Rundstahl mit Ø\u00a0$${D}\\,\\text{mm}$ gedreht. ${RULE}`
    const thinStep = amountStep(
      rng,
      {
        id: 'spaene-duenn',
        title: 'Dünner Teil',
        question: 'Wie viel Prozent des Rundstahls bleiben an den dünnen Stellen neben dem Bund stehen?',
        correct: percent(thin),
        unit: 'prozent',
        wrongs: [
          { rule: 'kon-span-durchmesser', value: percent(rat(d, D)) },
          { rule: 'kon-span-rest', value: percent(ratSub(rat(1), thin)), why: ex('So viel fällt an den dünnen Stellen ab. Gefragt ist hier, was stehen bleibt.', 'Gefragt ist hier, was stehen bleibt.') },
          { rule: 'kon-span-basis', value: percent(rat(D, d)), why: ex('Mehr als das ganze Rohteil kann nicht stehen bleiben. Teile die kleine Fläche durch die große.', 'Mehr als $100\\,\\%$ kann nicht stehen bleiben.') },
          { rule: 'kon-span-durchmesser', value: percent(ratSub(rat(1), rat(d, D))), why: ex('Du hast die Durchmesser verglichen und abgezogen. Vergleiche die Flächen, sie wachsen mit $d^2$.', 'Vergleiche die Flächen, sie wachsen mit $d^2$.') },
        ],
        hint: 'Die Länge ist gleich, also zählt nur das Verhältnis der Flächen.',
        explanation: ex(`$\\frac{${d}^2}{${D}^2} = \\frac{${numberTex(d * d)}}{${numberTex(D * D)}} ${near(thin, 3)} ${numberTex(ratToNumber(thin), 3)}$, also ${withUnit(ratToNumber(percent(thin)), '%', 1)}.`, `$\\frac{${d}^2}{${D}^2} ${near(thin, 3)} ${numberTex(ratToNumber(thin), 3)}$.`),
        cards,
        figure,
      },
      focus,
    )
    const top = `${D}^2 \\cdot ${l} + ${d}^2 \\cdot ${rest}`
    const chipStep = amountStep(
      rng,
      {
        id: 'spaene-anteil',
        title: 'Anteil der Späne',
        question: 'Wie viel Prozent des Rohteils werden insgesamt zu Spänen?',
        correct: percent(chips),
        unit: 'prozent',
        wrongs: rng.shuffle<Amount>([
          { rule: 'kon-span-durchmesser', value: percent(linear) },
          { rule: 'kon-span-rest', value: percent(kept) },
          { rule: 'kon-span-laenge', value: percent(ratSub(rat(1), thin)) },
          { rule: 'kon-span-basis', value: percent(rat(chips.n * kept.d, chips.d * kept.n)) },
        ]),
        hint: 'Rechne aus, was stehen bleibt: Bund und dünne Welle zusammen. Der Rest sind Späne.',
        explanation: ex(`Stehen bleibt $\\frac{${top}}{${D}^2 \\cdot ${L}} ${near(kept, 3)} ${numberTex(ratToNumber(kept), 3)}$. Der Faktor $\\frac{\\pi}{4}$ steht oben und unten und kürzt sich. Zu Spänen werden also ${withUnit(ratToNumber(percent(chips)), '%', 1)}.`, `Stehen bleiben ${withUnit(ratToNumber(percent(kept)), '%', 1)}, der Rest sind Späne.`),
        cards,
        figure,
      },
      focus,
    )
    if (level === 2) {
      const better: GuidedStep = {
        id: 'spaene-besser',
        title: 'Weniger Späne',
        question: 'Wie entstehen deutlich weniger Späne?',
        choices: konChoices(
          rng,
          { content: rng.pick(['Den Bund als Ring auf eine dünne Welle setzen', 'Dünnen Rundstahl nehmen und einen Ring einsetzen', 'Den Bund aus einem Stück Rohr machen und aufsetzen']) },
          rng.shuffle<KonWrong>([
            { content: 'Den Rundstahl noch etwas dicker bestellen', mis: 'kon-mis-sp-vollem' },
            { content: 'Beim Drehen dünnere Späne abheben', mis: 'kon-mis-sp-vollem', why: ex('Dünnere Späne heißen nur mehr Durchgänge. Am Ende ist dieselbe Menge weg.', 'Am Ende ist dieselbe Menge weg.') },
            { content: 'Die Welle nach der Hälfte umspannen', mis: 'kon-mis-sp-umspannen', why: ex('Das Umspannen ändert nichts daran, wie dick das Rohteil ist und wie viel davon weg muss.', 'Das Umspannen ändert nichts an der Dicke des Rohteils.') },
            { content: 'Beim Drehen sorgfältiger arbeiten', mis: 'kon-mis-sp-sorgfalt', why: ex('Auch bei größter Sorgfalt muss derselbe Werkstoff weg. Ändere das Rohteil.', 'Auch dann muss derselbe Werkstoff weg.') },
          ]),
          focus,
        ),
        hint: 'Warum muss das Rohteil überhaupt so dick sein?',
        explanation: ex('Nur der Bund verlangt das dicke Rohteil. Kommt er als eigenes Teil dazu, genügt für die Welle dünner Rundstahl.', 'Nur der Bund verlangt das dicke Rohteil.'),
        cards,
        figure,
      }
      const steps = [thinStep, chipStep, better]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Wie viel wird zu Spänen?', situation: start, steps, cards, resultQuestion: 'Späne:', resultText: `${withUnit(ratToNumber(percent(chips)), '%', 1)} des Rohteils.`, resultFigure: collarId({ d: D, l }, { d, l: rest }) },
        form: `spaene:2:${name}:${place}:${D / d === 2 ? 'halb' : D / d > 2 ? 'duenn' : 'dick'}`,
        substance: 'spaene-anteil',
      }
    }
    // Klausurniveau: Lohnt sich der eingesetzte Ring?
    const mass = massOf(D, L)
    const steel = rng.pick([120, 140, 160, 180])
    const cutting = rng.pick([150, 180, 220, 260])
    const count = rng.pick([1000, 2000, 3000, 4000])
    // auf 0,01 kg gerundet weiterrechnen, so steht es auch in der Lösung; erst als Bruch mal 100, sonst wird aus 17,955 durch Rechenfehler 17,95
    const waste = rat(Math.round(ratToNumber(ratMul(ratMul(mass, chips), rat(100)))), 100)
    const perKg = rat(steel + cutting, 100)
    const money = ratMul(ratMul(waste, perKg), rat(count))
    const worth = rng.chance(0.5)
    const perPiece = ratToNumber(waste) * ratToNumber(perKg)
    const extra = Math.max(10, Math.round((perPiece * 100 * (worth ? rng.pick([0.4, 0.6]) : rng.pick([1.6, 2]))) / 10) * 10)
    if (Math.abs(extra / 100 / perPiece - 1) < 0.25) return null
    const wasteStep = amountStep(
      rng,
      {
        id: 'spaene-masse',
        title: 'Späne je Welle',
        question: `Das Rohteil wiegt ${withUnit(ratToNumber(mass), 'kg')}. Wie viel Kilogramm Späne fallen je Welle an? Runde auf zwei Stellen nach dem Komma.`,
        correct: waste,
        unit: 'kg',
        wrongs: rng.shuffle<Amount>([
          { rule: 'kon-span-rest', value: ratMul(mass, kept) },
          { rule: 'kon-span-basis', value: rat(mass.n * chips.d, mass.d * chips.n), why: ex('Du hast durch den Anteil geteilt. Es können nie mehr Späne anfallen, als das Rohteil wiegt.', 'Mehr Späne als das Rohteil wiegt, kann es nicht geben.') },
          { rule: 'kon-span-durchmesser', value: ratMul(mass, linear) },
          { rule: 'kon-span-laenge', value: ratMul(mass, ratSub(rat(1), thin)) },
        ]),
        hint: 'Der Anteil der Späne bezieht sich auf das ganze Rohteil.',
        explanation: ex(`${withUnit(ratToNumber(percent(chips)), '%', 1)} von ${withUnit(ratToNumber(mass), 'kg')}: Das sind rund ${withUnit(ratToNumber(waste), 'kg')}.`, `Rund ${withUnit(ratToNumber(waste), 'kg')}.`),
        cards,
      },
      focus,
    )
    const moneyStep = amountStep(
      rng,
      {
        id: 'spaene-kosten',
        title: 'Kosten im Jahr',
        question: `Was kosten die Späne bei $${numberTex(count, 0)}$ Wellen im Jahr?`,
        correct: money,
        unit: 'jahr',
        wrongs: rng.shuffle<Amount>([
          { rule: 'kon-span-rohteil', value: ratMul(ratMul(mass, perKg), rat(count)) },
          { rule: 'kon-span-kosten', value: ratMul(ratMul(waste, rat(steel, 100)), rat(count)) },
          { rule: 'kon-span-rest', value: ratMul(ratMul(ratSub(mass, waste), perKg), rat(count)), why: ex('Du hast mit dem gerechnet, was an der Welle bleibt. Gefragt sind die Kosten der Späne.', 'Gefragt sind die Kosten der Späne.') },
        ]),
        hint: 'Jedes Kilogramm Späne ist zweimal bezahlt: als Stahl und beim Zerspanen.',
        explanation: ex(`Ein Kilogramm Späne kostet $${moneyNumber(rat(steel, 100))} + ${moneyNumber(rat(cutting, 100))} = ${moneyNumber(perKg)}$\u00a0€. Im Jahr also rund $${numberTex(ratToNumber(waste))} \\cdot ${moneyNumber(perKg)} \\cdot ${count} = ${numberTex(ratToNumber(money))}$\u00a0€.`, `Rund $${numberTex(ratToNumber(waste))} \\cdot ${moneyNumber(perKg)} \\cdot ${count} = ${numberTex(ratToNumber(money))}$\u00a0€.`),
        cards,
      },
      focus,
    )
    const YES = 'Ja, die gesparten Späne sind mehr wert als die Mehrkosten'
    const NO = 'Nein, die Mehrkosten sind höher als der Wert der Späne'
    const compare = ex(`Rechne für eine Welle: Was kosten ihre Späne, und was kostet der Ring mehr? Beide Zahlen brauchst du in Euro je Stück.`, 'Vergleiche beide Beträge für eine einzige Welle.')
    const decide: GuidedStep = {
      id: 'spaene-lohnt',
      title: 'Lohnt sich der Ring?',
      question: `Mit eingesetztem Ring fallen kaum Späne an, dafür kostet jede Welle ${moneyTex(rat(extra, 100))} mehr. Lohnt sich das?`,
      choices: konChoices(
        rng,
        { content: worth ? YES : NO },
        [
          { content: worth ? NO : YES, mis: 'kon-span-kosten', why: compare },
          { content: 'Nein, aus dem Vollen gedreht ist eine Welle immer am billigsten', mis: 'kon-mis-sp-vollem', why: ex('„Immer“ stimmt hier nicht, denn auch Späne kosten Geld. Vergleiche die beiden Beträge je Welle.', 'Auch Späne kosten Geld. Vergleiche die Beträge.') },
          { content: 'Ja, weniger Späne lohnen sich zu jedem Preis', mis: 'kon-mis-sp-vollem', why: ex('Auch der Ring und das Einsetzen kosten Geld. Vergleiche die beiden Beträge je Welle.', 'Auch der Ring kostet Geld. Vergleiche die Beträge.') },
        ],
        focus,
      ),
      hint: 'Teile die Kosten im Jahr durch die Zahl der Wellen und vergleiche.',
      explanation: ex(`Die Späne kosten je Welle $${numberTex(ratToNumber(waste))} \\cdot ${moneyNumber(perKg)} \\approx ${moneyNumber(perPiece, 2)}$\u00a0€, der Ring ${moneyTex(rat(extra, 100))}.`, `Je Welle: Späne rund ${moneyTex(euros(perPiece))}, Ring ${moneyTex(rat(extra, 100))}.`),
      cards,
    }
    const steps = [chipStep, wasteStep, moneyStep, decide]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Aus dem Vollen oder mit Ring?',
        situation: `${start} Ein Kilogramm Stahl kostet ${moneyTex(rat(steel, 100))}, ein Kilogramm zu zerspanen ${moneyTex(rat(cutting, 100))}.`,
        steps,
        cards,
        resultQuestion: 'Vergleich je Welle:',
        resultText: `Späne rund ${moneyTex(euros(perPiece))}, Ring ${moneyTex(rat(extra, 100))}.\n${worth ? YES : NO}.`,
        resultFigure: collarId({ d: D, l }, { d, l: rest }),
      },
      form: `spaene:3:${name}:${place}:${worth ? 'ja' : 'nein'}`,
      substance: 'spaene-kosten',
    }
  },
}

const DREHEN = spotGenerators({
  key: 'dreh',
  part: PART,
  spots: TURNING_SPOTS,
  cardOf: (s) => (s.id === 'gefaelle' || s.id === 'spannen' ? WELLE : s.id === 'absatz' ? 'kon-spaene' : 'kon-drehregeln'),
  baseCard: 'kon-drehregeln',
  pickCards: ['kon-drehregeln', WELLE],
  oneId: turnSpotId,
  manyId: turnTilesId,
  weights: { pick: { 1: 6, 2: 2 }, find: { 2: 4, 3: 5 } },
  text: {
    pickTitle: 'Drehgerecht?',
    pickQuestion: 'Nur eine dieser vier Stellen ist gut zu drehen. Welche?',
    pickHint: 'Such bei jedem Bild, was den Meißel stört oder unnötig Arbeit macht.',
    pickInstruction: 'Welche Stelle ist drehgerecht?',
    imagine: 'Stell dir vor, du drehst dieses Teil',
    pickExplanation: 'Diese Stelle ist gut zu drehen. Bei den anderen Bildern stört etwas',
    pickShort: 'Bei den anderen drei Bildern stört etwas beim Drehen.',
    whyQuestion: 'Warum ist diese Ausführung besser zu fertigen?',
    whyHint: 'Folge in Gedanken dem Meißel: Was wird leichter oder schneller?',
    findQuestion: 'Welche Stelle ist ungünstig zu fertigen?',
    findHint: 'Geh jede Stelle durch: Hält das Teil, kommt das Werkzeug hin, muss man wechseln oder viel wegdrehen?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie gestaltest du diese Stelle günstiger?',
    fixHint: 'Ändere die Zeichnung so, dass die Mühe in der Werkstatt wegfällt.',
    result: 'So wird es drehgerecht:',
  },
})

export const SPAN_DREHEN_GENERATORS: readonly KonGenerator[] = [bild, stelle, ...DREHEN, spaene]
