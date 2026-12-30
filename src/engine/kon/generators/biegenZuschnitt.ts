import type { GuidedStep } from '../../guided/types.ts'
import { type Rational, rat, ratAdd, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { flatId, profileId, profileName, profileSeen, unfoldId } from '../bendFigures.ts'
import { collides, formById, partKey } from '../bendShape.ts'
import { type Profile, bendsAt, flatLength, innerLegs, minLeg, profileOk, tableDeduction } from '../bending.ts'
import { type WorkWrong, f, mmTex, partSlug, r100, resultTex, sheetPart, texOf, workStep } from './bendShared.ts'
import { complete, showsFocus } from './kostenShared.ts'
import { countStep } from './montageShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'

// Gestreckte Länge und Zuschnitt (M15 Schritt 5), Unterthema „Gestreckte Länge und Zuschnitt“:
// - zuschnitt-laenge: Zuschnitt aus Außenmaßen, reicht der Streifen?, rückwärts zum fehlenden Schenkel, aus Innenmaßen (auch frei)
// - zuschnitt-bild: Welches Teil entsteht aus diesem Zuschnitt?

const PART = 'zuschnitt'
const CARD = 'kon-zuschnitt'
const LINES = 'kon-biegelinien'
type Rng = Parameters<typeof workStep>[0]

// Bleche, für die Radius und Dicke zusammenpassen (r zwischen einer und vier Dicken)
export const BEND_SHEETS: readonly (readonly [s: number, r: number])[] = [
  [1, 1], [1, 2], [1, 3], [1.5, 2], [1.5, 3], [1.5, 4], [2, 2], [2, 3], [2, 4], [2, 6], [2.5, 3], [2.5, 5], [3, 3], [3, 4], [3, 6], [3, 10], [4, 4], [4, 6], [4, 8], [5, 6], [5, 10],
]
export const FLAT_FORMULA = f`$L = a + b + c + \dots - n \cdot v$`
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)
const plus = (xs: readonly (number | string)[]) => xs.map((x) => (typeof x === 'number' ? texOf(x) : x)).join(' + ')

const longEnough = ({ legs, r }: Profile) => legs.every((l) => l >= ratToNumber(minLeg(r100(r))))
// Profil mit zufälligen Schenkeln in Fünferschritten; symmetrische Formen auch mit gleichen Schenkeln
export function randomProfile(rng: Rng, formId: string, sheet: readonly [number, number], size: readonly [number, number] = [20, 90]): Profile | null {
  const form = formById(formId)
  const [s, r] = sheet
  const n = form.turns.length + 1
  const legs = Array.from({ length: n }, () => 5 * rng.int(Math.ceil(size[0] / 5), Math.floor(size[1] / 5)))
  if (['u', 'hut', 'c'].includes(formId) && rng.chance(0.6)) legs.forEach((_, i) => (legs[n - 1 - i] = legs[i]))
  const p: Profile = { s, r, legs, turns: form.turns }
  // jeder Schenkel hält die eigene Regel ein (mindestens 4 · r)
  return profileOk(p) && longEnough(p) && !collides(p, 10) ? p : null
}

// Zuschnitt aus Außenmaßen (auch in der Klausuraufgabe)
export function flatStep(rng: Rng, p: Profile, v: Rational, spec: { readonly id: string; readonly question?: string; readonly title?: string; readonly figure?: string; readonly inner?: boolean }, focus?: string): GuidedStep | null {
  const { inner = false, ...rest } = spec
  const n = p.turns.length
  const V = texOf(v)
  const legs = plus(p.legs)
  const value = flatLength(p.legs, n, v)
  const bends = p.legs.reduce((a, _, i) => a + bendsAt(p, i), 0)
  const all = rat(sum(p.legs))
  const minus = (k: number) => (k === 1 ? V : f`${k} \cdot ${V}`)
  return workStep(
    rng,
    {
      title: 'Gestreckte Länge',
      question: 'Wie lang muss der Zuschnitt sein?',
      ...rest,
      correct: { setup: `${legs} - ${minus(n)}`, value },
      unit: 'mm',
      digits: 1,
      wrongs: [
        // aus Innenmaßen: der typische Fehler steht immer zur Wahl
        ...(inner ? [{ rule: 'kon-zuschnitt-innenmass', setup: `${plus(innerLegs(p))} - ${minus(n)}`, value: ratSub(value, ratMul(rat(bends), rat(Math.round(p.s * 10), 10))) }] : []),
        ...rng.shuffle<WorkWrong>([
          { rule: 'kon-zuschnitt-plus', setup: `${legs} + ${minus(n)}`, value: ratAdd(all, ratMul(rat(n), v)) },
          ...(n > 1 ? [{ rule: 'kon-zuschnitt-einmal', setup: `${legs} - ${V}`, value: ratSub(all, v) }] : []),
          { rule: 'kon-zuschnitt-ohne', setup: legs, value: all },
          { rule: 'kon-zuschnitt-schenkel', setup: `${legs} - ${minus(n + 1)}`, value: ratSub(all, ratMul(rat(n + 1), v)) },
          ...(inner
            ? []
            : [{ rule: 'kon-zuschnitt-innen', setup: f`${texOf(sum(p.legs))} - ${bends} \cdot ${texOf(p.s)} - ${minus(n)}`, value: ratSub(value, ratMul(rat(bends), rat(Math.round(p.s * 10), 10))) }]),
        ]),
      ],
      hint: 'Zähl zuerst alle Außenmaße zusammen. Wie oft wird gebogen?',
      explanation: ex(`${n === 1 ? 'Es gibt eine Biegung' : `Es gibt $${n}$ Biegungen`}: $L = ${legs} - ${minus(n)} ${resultTex(value, 1)}$.`, `$L = ${legs} - ${minus(n)} ${resultTex(value, 1)}$.`),
      cards: [CARD],
    },
    focus,
  )
}

const laenge: KonGenerator = {
  kind: 'zuschnitt-laenge',
  part: PART,
  weights: { 1: 7, 2: 7, 3: 8 },
  free: true,
  errors: ['kon-zuschnitt-plus', 'kon-zuschnitt-einmal', 'kon-zuschnitt-ohne', 'kon-zuschnitt-schenkel', 'kon-zuschnitt-innen', 'kon-zuschnitt-innenmass', 'kon-mis-bi-summe', 'kon-mis-bi-zugabe'],
  generate(level, rng, ref, focus) {
    const cards = [CARD]
    const part = sheetPart(rng)
    const sheet = rng.pick(BEND_SHEETS)
    const [s, r] = sheet
    const v = tableDeduction(r, s)
    const V = texOf(v)
    const given = `Blechdicke ${mmTex(s)}, Innenradius ${mmTex(r)}. Der Ausgleichswert aus der Tabelle ist $v = ${V}\\,\\text{mm}$ je Biegung um 90°. Formel: ${FLAT_FORMULA} mit Außenmaßen und der Zahl der Biegungen $n$.`
    const slug = partSlug(part)
    if (level === 1) {
      const formId = rng.pick(['winkel', 'u', 'u', 'z'])
      const p = randomProfile(rng, formId, sheet)
      if (!p) return null
      const n = p.turns.length
      const length = flatLength(p.legs, n, v)
      const why: GuidedStep = {
        id: 'zuschnitt-grund',
        title: 'Warum kürzer?',
        question: 'Warum ist der Zuschnitt kürzer als alle Außenmaße zusammen?',
        choices: konChoices(
          rng,
          { content: 'Die Außenmaße gehen in jede Ecke hinein, das Blech kürzt sie mit dem Bogen ab' },
          rng.shuffle<KonWrong>([
            { content: 'Das Blech federt nach dem Biegen zurück und wird dabei ein Stück kürzer', mis: 'kon-mis-bi-zugabe', why: ex('Beim Zurückfedern ändern sich Winkel und Radius, aber nicht die Länge des Blechs. Vergleiche die Wege an der Ecke.', 'Die Länge ändert sich beim Zurückfedern nicht.') },
            { content: 'An jeder Ecke wird ein Stück Blech ausgeschnitten, das danach fehlt', mis: 'kon-mis-bi-summe', why: ex('Beim Biegen wird nichts abgeschnitten. Vergleiche den Weg des Blechs an der Ecke mit dem der Maßlinien.', 'Beim Biegen wird nichts abgeschnitten.') },
            { content: 'Die Außenmaße in der Zeichnung enthalten immer schon eine Zugabe', mis: 'kon-mis-bi-zugabe', why: ex('Die Maße gelten für das fertige Teil, ohne Zugabe. Vergleiche den Weg des Blechs an der Ecke mit dem der Maßlinien.', 'Die Maße gelten genau für das fertige Teil.') },
          ]),
          focus,
        ),
        hint: 'Fahr mit dem Finger einmal an den Maßlinien entlang und einmal am Blech.',
        explanation: ex('Zwei Außenmaße treffen sich außen an der Ecke. Das Blech läuft dort im Bogen und spart sich die Ecke. Diesen Unterschied zieht der Ausgleichswert ab.', 'Das Blech läuft im Bogen und spart sich die Ecke.'),
        cards,
      }
      const count =
        n === 2
          ? countStep(
              rng,
              {
                id: 'zuschnitt-biegungen',
                title: 'Biegungen zählen',
                question: 'Wie viele Biegungen hat dieses Teil?',
                correct: n,
                plain: 'Biegungen',
                wrongs: [
                  { rule: 'kon-zuschnitt-schenkel', value: n + 1, why: ex('So viele Schenkel hat das Teil. Gebogen wird nur zwischen ihnen.', 'So viele Schenkel hat das Teil.') },
                  { rule: 'kon-zuschnitt-einmal', value: 1, why: ex('Geh das Blech von einem Ende zum anderen durch und zähl jede Ecke.', 'Zähl jede Ecke.') },
                  { rule: 'kon-zuschnitt-schenkel', value: 2 * n, why: ex('Jede Ecke zählt nur einmal, auch wenn man sie innen und außen sieht.', 'Jede Ecke zählt nur einmal.') },
                ],
                hint: 'Geh das Blech von einem Ende zum anderen durch.',
                explanation: ex('Drei Schenkel, dazwischen zwei Ecken: Es wird zweimal gebogen.', 'Zwei Ecken, also zwei Biegungen.'),
                cards,
                figure: profileId(p, 'aussen'),
              },
              focus,
            )
          : null
      const first = count ? [count] : []
      const steps = [...first, flatStep(rng, p, v, { id: 'zuschnitt-laenge', ...(count ? {} : { figure: profileId(p, 'aussen') }) }, focus), ...(count ? [] : [why])]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Wie lang wird der Zuschnitt?', situation: `${part}, ein ${profileName(p)}. Außenmaße der Reihe nach: ${p.legs.map((l) => mmTex(l)).join(', ')}. ${given}`, steps, cards, resultQuestion: 'Zuschnitt:', resultText: `$L = ${texOf(length)}\\,\\text{mm}$.`, resultFigure: unfoldId(p) },
        form: `zuschnitt-laenge:1:${slug}:${formId}:${s < 2 ? 'duenn' : 'dick'}`,
        substance: `zuschnitt-${formId}`,
      }
    }
    if (level === 2) {
      const formId = rng.pick(['hut', 'aussen', 'innen', 'c', 'z'])
      const p = randomProfile(rng, formId, sheet, formId === 'z' ? [25, 90] : [15, 80])
      if (!p) return null
      const n = p.turns.length
      const L = ratToNumber(flatLength(p.legs, n, v))
      const S = sum(p.legs)
      // Reststück zwischen gestreckter Länge und Summe der Außenmaße (reicht) oder knapp darunter
      const enough = rng.chance(0.6)
      const strip = enough ? Math.round(L + (S - L) * rng.pick([0.3, 0.5, 0.7])) : Math.round(L - (S - L) * rng.pick([0.2, 0.35]))
      if (strip === S || Math.abs(strip - L) < 0.35) return null
      const say = (d: number) => (d >= 0 ? `Ja, es bleiben $${texOf(d, 1)}\\,\\text{mm}$ übrig` : `Nein, es fehlen $${texOf(-d, 1)}\\,\\text{mm}$`)
      const reach: GuidedStep = {
        id: 'zuschnitt-reicht',
        title: 'Reicht das Reststück?',
        question: `Im Lager liegt noch ein Streifen mit ${mmTex(strip)} Länge. Reicht er?`,
        choices: konChoices(
          rng,
          { content: say(strip - L) },
          [
            { content: say(strip - S), mis: 'kon-mis-bi-summe' },
            { content: say(strip - S - n * ratToNumber(v)), mis: 'kon-mis-bi-zugabe' },
            { content: say(strip - S + ratToNumber(v)), mis: 'kon-zuschnitt-einmal' },
            { content: say(strip - S + (n + 1) * ratToNumber(v)), mis: 'kon-zuschnitt-schenkel' },
          ],
          focus,
        ),
        hint: 'Vergleiche den Streifen mit der gestreckten Länge, nicht mit den Außenmaßen.',
        explanation: ex(`Gebraucht werden $${texOf(L, 1)}\\,\\text{mm}$, vorhanden sind ${mmTex(strip)}.${enough && strip < S ? ` Mit der Summe der Außenmaße (${mmTex(S)}) hätte man den Streifen weggeworfen.` : ''}`, `Gebraucht $${texOf(L, 1)}\\,\\text{mm}$, vorhanden ${mmTex(strip)}.`),
        cards,
      }
      const steps = [flatStep(rng, p, v, { id: 'zuschnitt-laenge', figure: profileId(p, 'aussen') }, focus), reach]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Reicht der Streifen?', situation: `${part}, ein ${profileName(p)}. Außenmaße der Reihe nach: ${p.legs.map((l) => mmTex(l)).join(', ')}. ${given}`, steps, cards, resultQuestion: 'Zuschnitt:', resultText: `$L = ${texOf(L, 1)}\\,\\text{mm}$. ${say(strip - L)}.`, resultFigure: unfoldId(p) },
        form: `zuschnitt-laenge:2:${slug}:${formId}:${enough ? 'reicht' : 'fehlt'}`,
        substance: `zuschnitt-${formId}`,
      }
    }
    const formId = rng.pick(['u', 'z', 'hut', 'aussen', 'c'])
    const p = randomProfile(rng, formId, sheet, [20, 90])
    if (!p) return null
    const n = p.turns.length
    const L = flatLength(p.legs, n, v)
    if (rng.chance(0.5)) {
      // Klausurniveau rückwärts: Der Zuschnitt steht fest, ein Schenkel fehlt
      const at = Math.floor(p.legs.length / 2)
      const known = p.legs.filter((_, i) => i !== at)
      const K = plus(known)
      const missing = p.legs[at]
      const from = (sign: 1 | -1, k: number) => ratAdd(ratSub(L, rat(sum(known))), ratMul(rat(sign * k), v))
      const minus = (k: number) => (k === 1 ? V : f`${k} \cdot ${V}`)
      const back = workStep(
        rng,
        {
          id: 'zuschnitt-schenkel',
          title: 'Fehlender Schenkel',
          question: `Wie lang wird der ${at + 1}. Schenkel, außen gemessen?`,
          correct: { setup: `${texOf(L)} + ${minus(n)} - (${K})`, value: rat(missing) },
          unit: 'mm',
          digits: 1,
          wrongs: rng.shuffle<WorkWrong>([
            { rule: 'kon-zuschnitt-plus', setup: `${texOf(L)} - ${minus(n)} - (${K})`, value: from(-1, n), why: ex('Setz dein Ergebnis zur Probe wieder in die Formel ein. Dann wird der Ausgleichswert abgezogen, beim Umstellen wechselt er also die Seite.', 'Beim Umstellen wechselt der Ausgleichswert die Seite.') },
            ...(n > 1 ? [{ rule: 'kon-zuschnitt-einmal', setup: `${texOf(L)} + ${V} - (${K})`, value: from(1, 1) }] : []),
            { rule: 'kon-zuschnitt-ohne', setup: `${texOf(L)} - (${K})`, value: ratSub(L, rat(sum(known))), why: ex('Der Zuschnitt ist kürzer als alle Außenmaße zusammen. Dieser Unterschied fehlt noch in deiner Rechnung.', 'Der Unterschied zwischen Zuschnitt und Außenmaßen fehlt noch.') },
            { rule: 'kon-zuschnitt-schenkel', setup: `${texOf(L)} + ${minus(n + 1)} - (${K})`, value: from(1, n + 1), why: ex('Du hast den Ausgleichswert so oft gezählt, wie es Schenkel gibt. Zwischen ihnen liegen weniger Biegungen.', 'Es gibt weniger Biegungen als Schenkel.') },
          ]),
          hint: 'Schreib die Formel hin, setz alles Bekannte ein und stell nach dem fehlenden Schenkel um.',
          explanation: ex(`$${texOf(L)} = ${plus(p.legs.map((l, i) => (i === at ? 'x' : l)))} - ${minus(n)}$, also $x = ${texOf(L)} + ${minus(n)} - (${K}) = ${missing}\\,\\text{mm}$.`, `$x = ${texOf(L)} + ${minus(n)} - (${K}) = ${missing}\\,\\text{mm}$.`),
          cards,
          // Form ohne Maße: Die Maße stehen im Text, der fehlende Schenkel ist gesucht
          figure: profileId(p),
        },
        focus,
      )
      const added = rng.pick([5, 10, 15, 20])
      const stretch: GuidedStep = {
        id: 'zuschnitt-aenderung',
        title: 'Änderung',
        question: `Dieser Schenkel soll um ${mmTex(added)} länger werden. Um wie viel ändert sich der Zuschnitt?`,
        choices: konChoices(
          rng,
          { content: `Er wird um ${mmTex(added)} länger` },
          rng.shuffle<KonWrong>([
            { content: `Er wird um $${texOf(added - ratToNumber(v) > 0 ? added - ratToNumber(v) : added + 2 * ratToNumber(v), 1)}\\,\\text{mm}$ länger`, mis: 'kon-zuschnitt-einmal', why: ex('Der Ausgleichswert gehört zu den Biegungen. Kommt durch den längeren Schenkel eine Biegung dazu?', 'Kommt durch den längeren Schenkel eine Biegung dazu?') },
            { content: `Er wird um $${texOf(added + ratToNumber(v), 1)}\\,\\text{mm}$ länger`, mis: 'kon-mis-bi-zugabe', why: ex('An den Biegungen ändert sich nichts, also auch nichts am Ausgleich. Was kommt wirklich dazu?', 'An den Biegungen ändert sich nichts.') },
            { content: 'Er bleibt gleich lang', mis: 'kon-mis-bi-summe', why: ex('Die Biegungen bleiben, aber das längere Stück Blech muss irgendwo herkommen.', 'Das längere Stück Blech muss irgendwo herkommen.') },
          ]),
          focus,
        ),
        hint: 'Welcher Teil der Formel ändert sich, welcher bleibt?',
        explanation: ex(`In der Formel wächst nur ein Außenmaß um ${mmTex(added)}. Der Abzug $n \\cdot v$ bleibt, weil genauso oft gebogen wird.`, 'Nur das Außenmaß wächst, der Abzug bleibt gleich.'),
        cards,
      }
      const steps = [back, stretch]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Rückwärts vom Zuschnitt', situation: `${part}, ein ${profileName(p)}, wird aus einem $${texOf(L)}\\,\\text{mm}$ langen Streifen gebogen. Außenmaße der Reihe nach: ${p.legs.map((l, i) => (i === at ? 'gesucht' : mmTex(l))).join(', ')}. ${given}`, steps, cards, resultQuestion: 'Fehlender Schenkel:', resultText: `${mmTex(missing)}, außen gemessen.`, resultFigure: unfoldId(p) },
        form: `zuschnitt-laenge:3:${slug}:${formId}:rueckwaerts`,
        substance: `zuschnitt-rueckwaerts-${formId}`,
      }
    }
    // Klausurniveau mit Innenmaßen (nur Formen, bei denen man innen messen kann), danach mit größerem Radius
    // der Steg ist der längste Schenkel, sonst stoßen die Innenmaße im Bild aneinander
    if (formId !== 'u' || p.legs[1] < Math.max(p.legs[0], p.legs[2])) return null
    const inside = innerLegs(p)
    const web = workStep(
      rng,
      {
        id: 'zuschnitt-aussenmass',
        title: 'Außenmaß',
        question: `Innen ist das Teil ${mmTex(inside[1])} breit. Wie breit ist es außen?`,
        correct: { setup: f`${texOf(inside[1])} + 2 \cdot ${texOf(s)}`, value: rat(p.legs[1]) },
        unit: 'mm',
        digits: 1,
        wrongs: [
          { rule: 'kon-zuschnitt-innenmass', setup: f`${texOf(inside[1])} + ${texOf(s)}`, value: rat(Math.round((inside[1] + s) * 10), 10), why: ex('Auf wie vielen Seiten steht ein Schenkel? Jeder bringt seine Dicke mit.', 'Auf wie vielen Seiten steht ein Schenkel?') },
          { rule: 'kon-zuschnitt-innenmass', setup: f`${texOf(inside[1])} - 2 \cdot ${texOf(s)}`, value: rat(Math.round((inside[1] - 2 * s) * 10), 10), why: ex('Außen ist das Teil breiter als innen, nicht schmaler.', 'Außen ist das Teil breiter als innen.') },
          { rule: 'kon-zuschnitt-innenmass', setup: f`${texOf(inside[1])} + 2 \cdot (${texOf(s)} + ${texOf(r)})`, value: rat(Math.round((inside[1] + 2 * s + 2 * r) * 10), 10), why: ex('Der Radius liegt schon innerhalb des Innenmaßes. Von innen nach außen kommt nur das Blech dazu.', 'Von innen nach außen kommt nur das Blech dazu.') },
        ],
        hint: 'Links und rechts steht je ein Schenkel.',
        explanation: ex(f`Auf beiden Seiten kommt eine Blechdicke dazu: $${texOf(inside[1])} + 2 \cdot ${texOf(s)} = ${p.legs[1]}\,\text{mm}$. Genauso wird aus der Höhe innen die Höhe außen, dort nur mit einer Dicke.`, f`$${texOf(inside[1])} + 2 \cdot ${texOf(s)} = ${p.legs[1]}\,\text{mm}$.`),
        cards,
        figure: profileId(p, 'innen'),
      },
      focus,
    )
    const [, r2] = rng.pick(BEND_SHEETS.filter(([a, b]) => a === s && b > r).concat([[s, r + s]]))
    const v2 = tableDeduction(r2, s)
    const change = 2 * (ratToNumber(v2) - ratToNumber(v))
    if (change < 0.3 || !longEnough({ ...p, r: r2 })) return null
    const D = (x: number) => `$${texOf(x, 1)}\\,\\text{mm}$`
    const wider: GuidedStep = {
      id: 'zuschnitt-radius',
      title: 'Größerer Radius',
      question: `Der Innenradius wird auf ${mmTex(r2)} geändert, dafür ist $v = ${texOf(v2)}\\,\\text{mm}$. Die Außenmaße bleiben. Wie ändert sich der Zuschnitt?`,
      choices: konChoices(
        rng,
        { content: `Er wird um ${D(change)} kürzer` },
        rng.shuffle<KonWrong>([
          { content: `Er wird um ${D(change)} länger`, mis: 'kon-mis-bi-zugabe', why: ex('Der Ausgleichswert ist gewachsen. Was passiert in der Formel, wenn er wächst?', 'Was passiert in der Formel, wenn $v$ wächst?') },
          { content: `Er wird um ${D(change / 2)} kürzer`, mis: 'kon-zuschnitt-einmal' },
          { content: 'Er bleibt gleich, denn die Außenmaße bleiben gleich', mis: 'kon-mis-bi-summe', why: ex('Die Außenmaße sind nur der eine Teil der Formel. Der andere hat sich geändert.', 'Der andere Teil der Formel hat sich geändert.') },
        ]),
        focus,
      ),
      hint: 'Was wird in der Formel abgezogen, und wie oft?',
      explanation: ex(`Ein weiter Bogen kürzt die Ecke stärker ab. Je Biegung geht $${texOf(v2)} - ${V} = ${texOf(ratSub(v2, v))}\\,\\text{mm}$ mehr ab, bei zwei Biegungen ${D(change)}.`, `Je Biegung $${texOf(ratSub(v2, v))}\\,\\text{mm}$ mehr Abzug.`),
      cards,
    }
    const steps = [web, flatStep(rng, p, v, { id: 'zuschnitt-laenge', inner: true }, focus), wider]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zuschnitt aus Innenmaßen', situation: `${part}, ein ${profileName(p)}. Es muss innen passen, deshalb stehen in der Zeichnung Innenmaße: Höhe links ${mmTex(inside[0])}, Breite ${mmTex(inside[1])}, Höhe rechts ${mmTex(inside[2])}. ${given}`, steps, cards, resultQuestion: 'Zuschnitt:', resultText: `$L = ${texOf(L)}\\,\\text{mm}$.`, resultFigure: unfoldId(p) },
      form: `zuschnitt-laenge:3:${slug}:innen:${s < 2 ? 'duenn' : 'dick'}`,
      substance: 'zuschnitt-innen',
    }
  },
}

// ---------------------------------------------------------------- Welches Teil entsteht?

const BY_BENDS: Readonly<Record<2 | 3 | 4, readonly string[]>> = { 2: ['u', 'z'], 3: ['aussen', 'innen', 'treppe'], 4: ['hut', 'c', 'welle', 'stufen'] }

const teil: KonGenerator = {
  kind: 'zuschnitt-bild',
  part: PART,
  weights: { 1: 4, 2: 4, 3: 3 },
  errors: ['kon-mis-bi-hoch', 'kon-mis-bi-lage', 'kon-mis-bi-summe', 'kon-mis-bi-zugabe'],
  generate(level, rng, ref, focus) {
    const cards = [LINES, CARD]
    const n = level === 1 ? 2 : level === 2 ? 3 : 4
    const forms = BY_BENDS[n]
    const formId = rng.pick(forms)
    // deutlich verschieden lange Schenkel, damit man die Bilder unterscheiden kann
    const lengths = rng.shuffle(n === 2 ? [20, 45, 75] : n === 3 ? [18, 32, 50, 75] : [16, 16, 34, 34, 70])
    const p: Profile = { s: 2, r: 3, legs: lengths, turns: formById(formId).turns }
    const good = (q: Profile) => profileOk(q) && !collides(q, 6)
    if (!good(p)) return null
    const seen = new Set([partKey(p)])
    const add = (list: Profile[], q: Profile) => {
      if (!good(q) || seen.has(partKey(q))) return
      seen.add(partKey(q))
      list.push(q)
    }
    // falsche Biegerichtung bei gleichen Schenkeln, vertauschte Schenkel bei gleicher Form
    const turned: Profile[] = []
    for (const id of rng.shuffle(forms)) add(turned, { ...p, turns: formById(id).turns })
    const swapped: Profile[] = []
    for (let k = 0; k < 8 && swapped.length < 2; k++) add(swapped, { ...p, legs: rng.shuffle(lengths) })
    const both: Profile[] = []
    for (const id of rng.shuffle(forms.filter((x) => x !== formId))) add(both, { ...p, turns: formById(id).turns, legs: rng.shuffle(lengths) })
    const wrong = (q: Profile, mis: string, why?: KonWrong['why']): KonWrong => ({ content: profileSeen(q), figure: profileId(q), mis, ...(why ? { why } : {}) })
    const HOCH = ex('Die Schenkel sind richtig lang, aber mindestens eine Kante ist in die falsche Richtung gebogen. Geh die Linien von links durch: hoch oder runter?', 'Geh die Linien von links durch: hoch oder runter?')
    const wrongs = [
      ...turned.map((q) => wrong(q, 'kon-mis-bi-hoch', HOCH)),
      ...swapped.map((q) => wrong(q, 'kon-mis-bi-lage')),
      ...both.map((q) => wrong(q, 'kon-mis-bi-hoch', ex('Hier stimmen weder die Richtungen noch die Längen. Fang links an: Wie lang ist das erste Stück?', 'Fang links an: Wie lang ist das erste Stück?'))),
    ]
    if (wrongs.length < 3 || swapped.length === 0) return null
    const dirs = p.turns.map((t) => (t > 0 ? 'hoch' : 'runter'))
    const first: GuidedStep = {
      id: 'zuschnitt-bild',
      title: 'Vom Zuschnitt zum Teil',
      question: 'Welches Teil entsteht, wenn man an den Linien biegt?',
      choices: konChoices(rng, { content: profileSeen(p), figure: profileId(p) }, wrongs, focus),
      hint: 'Fang am linken Ende an: Wie lang ist das erste Stück, und wohin zeigt danach das nächste?',
      explanation: ex(`Von links: Schenkel mit etwa ${p.legs.map((l) => `$${l}$`).join(', ')} mm, dazwischen ${dirs.join(', ')} gebogen. Das ergibt: ${profileName(p)}.`, `Biegerichtungen von links: ${dirs.join(', ')}.`),
      cards,
      figure: flatId(p),
    }
    const v = tableDeduction(p.r, p.s)
    const L = ratToNumber(flatLength(p.legs, n, v))
    const compare: GuidedStep = {
      id: 'zuschnitt-vergleich',
      title: 'Länge vergleichen',
      question: 'Das fertige Teil wird außen vermessen. Wie verhält sich die Summe dieser Maße zur Länge des Zuschnitts?',
      choices: konChoices(
        rng,
        { content: 'Die Summe ist größer, an jeder Ecke zählt etwas doppelt' },
        [
          { content: 'Beide sind gleich, es ist ja dasselbe Blech', mis: 'kon-mis-bi-summe' },
          { content: 'Die Summe ist kleiner, für jede Biegung braucht es Zugabe', mis: 'kon-mis-bi-zugabe' },
          { content: 'Das hängt davon ab, ob hoch oder runter gebogen wird', mis: 'kon-mis-bi-hoch', why: ex('An der Ecke läuft das Blech immer im Bogen, egal in welche Richtung. Vergleiche diesen Weg mit den Maßlinien.', 'An der Ecke läuft das Blech immer im Bogen.') },
        ],
        focus,
      ),
      hint: 'Wo treffen sich zwei Außenmaße, und wo läuft dort das Blech?',
      explanation: ex(`Zusammen sind die Außenmaße ${mmTex(sum(p.legs))} lang, der Zuschnitt nur $${texOf(L, 1)}\\,\\text{mm}$. An jeder Ecke gehen beide Maße bis ganz nach außen.`, `Außenmaße ${mmTex(sum(p.legs))}, Zuschnitt $${texOf(L, 1)}\\,\\text{mm}$.`),
      cards: [CARD],
    }
    const steps = level === 1 ? [first] : [first, compare]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zuschnitt lesen', steps, cards, resultQuestion: 'Es entsteht:', resultText: `${profileName(p)}.`, resultFigure: unfoldId(p) },
      form: `zuschnitt-bild:${level}:${formId}:${lengths.join('-')}`,
      substance: `zuschnitt-bild-${formId}`,
    }
  },
}

export const BIEGEN_ZUSCHNITT_GENERATORS: readonly KonGenerator[] = [laenge, teil]
