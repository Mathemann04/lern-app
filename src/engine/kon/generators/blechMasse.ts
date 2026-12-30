import type { GuidedStep } from '../../guided/types.ts'
import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { bendHoleId, bendHolePlayId, bendPartId } from '../bendFigures.ts'
import { HOLE_FACTOR, LEG_FACTOR, STEP_FACTOR, minHole, minHoleCentre, minLeg, minStep } from '../bending.ts'
import { type WorkWrong, f, mmTex, partSlug, r100, resultTex, sheetPart, texOf, workStep } from './bendShared.ts'
import { complete } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'

// Mindestmaße am Biegeteil (M15 Schritt 5):
// - blechloch: Abstand eines Lochs von der Biegung rechnen, prüfen, in die Zeichnung übertragen, abhelfen (auch frei)
// - blechmasse: Stufe oder Schenkel, vorwärts und rückwärts (auch frei)
// - teil-pruefen: Teil mit Stufe, Loch und Schenkel beurteilen, die zu kleine Stelle finden und ändern (auch frei)

const PART = 'mindestmasse'
const JUDGE = 'beurteilen'
const HOLE = 'kon-blech-loch'
const SIZES = 'kon-blech-mindestmasse'
type Rng = Parameters<typeof workStep>[0]

export const HOLE_SHEETS: readonly (readonly [s: number, r: number])[] = [
  [1, 1.5], [1, 2], [1, 3], [1.5, 2], [1.5, 3], [1.5, 4], [2, 3], [2, 4], [2, 5], [2.5, 4], [2.5, 6], [3, 4], [3, 5], [3, 6], [4, 5], [4, 6], [4, 8],
]
export const HOLES = [4, 5, 6, 8, 10, 12]

const HOLE_RULE = f`$x \ge r_i + 1{,}5 \cdot s_0$`
const LEG_RULE = f`$b \ge 4 \cdot r_i$`
const STEP_RULE = f`$y \ge 1{,}2 \cdot s_0$`
const FROM = 'gemessen von der Innenfläche des anderen Schenkels bis zum Lochrand'

type Named = { readonly id: string; readonly question?: string; readonly title?: string; readonly figure?: string }

// ---------------------------------------------------------------- Rechenschritte (auch in der Klausuraufgabe)

// d: Lochdurchmesser, falls die Aufgabe ihn nennt
export function holeStep(rng: Rng, s: number, r: number, d: number | null, spec: Named, focus?: string): GuidedStep | null {
  const [S, R] = [texOf(s), texOf(r)]
  const [sr, rr] = [r100(s), r100(r)]
  const value = minHole(rr, sr)
  return workStep(
    rng,
    {
      title: 'Kleinster Lochabstand',
      question: `Wie groß muss der Abstand $x$ mindestens sein, ${FROM}?`,
      ...spec,
      correct: { setup: f`${R} + 1{,}5 \cdot ${S}`, value },
      unit: 'mm',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-blechloch-radius', setup: f`1{,}5 \cdot ${S}`, value: ratMul(HOLE_FACTOR, sr) },
        { rule: 'kon-blechloch-dicke', setup: `${R} + ${S}`, value: ratAdd(rr, sr) },
        { rule: 'kon-blechloch-vertauscht', setup: f`1{,}5 \cdot ${R} + ${S}`, value: ratAdd(ratMul(HOLE_FACTOR, rr), sr) },
        d === null
          ? { rule: 'kon-masse-verwechselt', setup: f`4 \cdot ${R}`, value: minLeg(rr), why: ex('Diese Regel gilt für die Länge eines Schenkels. Beim Loch zählen der Bogen und noch etwas gerades Blech.', 'Diese Regel gilt für die Länge eines Schenkels.') }
          : { rule: 'kon-blechloch-halb', setup: f`${R} + 1{,}5 \cdot ${S} + \frac{${d}}{2}`, value: ratAdd(value, rat(d, 2)), why: ex('Gefragt ist der Abstand bis zum Lochrand. Der Durchmesser spielt dafür keine Rolle.', 'Bis zum Lochrand spielt der Durchmesser keine Rolle.') },
      ]),
      hint: 'Zwei Stücke: erst der Bogen, danach noch etwas gerades Blech.',
      explanation: ex(f`Bis zum Ende des Bogens ist es der Innenradius, dahinter braucht es noch das 1,5-Fache der Blechdicke: $${R} + 1{,}5 \cdot ${S} ${resultTex(value, 2)}$.`, f`$${R} + 1{,}5 \cdot ${S} ${resultTex(value, 2)}$.`),
      cards: [HOLE],
    },
    focus,
  )
}

// Maß in der Zeichnung: von der Außenfläche des Schenkels bis zur Lochmitte
// edge: kleinster Abstand bis zum Lochrand, in der Klausur auch der selbst ausgerechnete
export function centreStep(rng: Rng, s: number, r: number, d: number, spec: Named, focus?: string, edge: Rational = minHole(r100(r), r100(s))): GuidedStep | null {
  const sr = r100(s)
  const [X, S] = [texOf(edge), texOf(s)]
  const value = ratAdd(ratAdd(edge, sr), rat(d, 2))
  return workStep(
    rng,
    {
      title: 'Maß in der Zeichnung',
      question: 'In der Zeichnung steht das Maß von der Außenfläche des Schenkels bis zur Lochmitte. Wie groß muss es mindestens sein?',
      ...spec,
      correct: { setup: f`${X} + ${S} + \frac{${d}}{2}`, value },
      unit: 'mm',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-blechloch-aussen', setup: f`${X} + \frac{${d}}{2}`, value: ratAdd(edge, rat(d, 2)) },
        { rule: 'kon-blechloch-ganz', setup: `${X} + ${S} + ${d}`, value: ratAdd(ratAdd(edge, sr), rat(d)) },
        { rule: 'kon-mis-ut-mitte', setup: `${X} + ${S}`, value: ratAdd(edge, sr), why: ex('So weit reicht es bis zum Lochrand. Das Maß geht aber bis zur Lochmitte.', 'So weit reicht es nur bis zum Lochrand.') },
        { rule: 'kon-blechloch-halb', setup: f`${X} + ${S} - \frac{${d}}{2}`, value: ratSub(ratAdd(edge, sr), rat(d, 2)), why: ex('Die Lochmitte liegt weiter von der Biegung weg als der nächste Lochrand, nicht näher.', 'Die Mitte liegt weiter weg als der Rand.') },
      ]),
      hint: 'Geh den Weg von der Außenfläche aus Stück für Stück: Blech, Abstand, halbes Loch.',
      explanation: ex(f`Von außen nach innen: Blechdicke, Abstand bis zum Lochrand, halber Durchmesser: $${X} + ${S} + \frac{${d}}{2} ${resultTex(value, 2)}$.`, f`$${X} + ${S} + \frac{${d}}{2} ${resultTex(value, 2)}$.`),
      cards: [HOLE],
    },
    focus,
  )
}

export function stepHeightStep(rng: Rng, s: number, r: number, spec: Named, focus?: string): GuidedStep | null {
  const [S, R] = [texOf(s), texOf(r)]
  const [sr, rr] = [r100(s), r100(r)]
  const value = minStep(sr)
  return workStep(
    rng,
    {
      title: 'Kleinste Stufe',
      question: 'Wie hoch muss die Stufe mindestens sein?',
      ...spec,
      correct: { setup: f`1{,}2 \cdot ${S}`, value },
      unit: 'mm',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-stufe-radius', setup: f`1{,}2 \cdot ${R}`, value: ratMul(STEP_FACTOR, rr) },
        { rule: 'kon-stufe-dicke', setup: f`1 \cdot ${S}`, value: sr },
        { rule: 'kon-stufe-geteilt', setup: f`\frac{${S}}{1{,}2}`, value: ratDiv(sr, STEP_FACTOR) },
        { rule: 'kon-masse-verwechselt', setup: f`${R} + 1{,}5 \cdot ${S}`, value: minHole(rr, sr), why: ex('Diese Regel gilt für den Abstand eines Lochs. Bei der Stufe zählt nur, wie dick das Blech ist.', 'Diese Regel gilt für den Abstand eines Lochs.') },
      ]),
      hint: 'Die Stufe muss etwas höher sein, als das Blech dick ist.',
      explanation: ex(f`Damit die Stufe nach dem Zurückfedern bleibt, muss sie höher sein als das Blech dick: $1{,}2 \cdot ${S} ${resultTex(value, 2)}$.`, f`$1{,}2 \cdot ${S} ${resultTex(value, 2)}$.`),
      cards: [SIZES],
    },
    focus,
  )
}

export function legStep(rng: Rng, s: number, r: number, spec: Named, focus?: string): GuidedStep | null {
  const [S, R] = [texOf(s), texOf(r)]
  const [sr, rr] = [r100(s), r100(r)]
  const value = minLeg(rr)
  return workStep(
    rng,
    {
      title: 'Kleinster Schenkel',
      question: 'Wie lang muss der Schenkel mindestens sein?',
      ...spec,
      correct: { setup: f`4 \cdot ${R}`, value },
      unit: 'mm',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-schenkel-dicke', setup: f`4 \cdot ${S}`, value: ratMul(LEG_FACTOR, sr) },
        { rule: 'kon-schenkel-aussen', setup: f`4 \cdot (${R} + ${S})`, value: ratMul(LEG_FACTOR, ratAdd(rr, sr)) },
        { rule: 'kon-schenkel-faktor', setup: `${R} + ${S}`, value: ratAdd(rr, sr) },
        { rule: 'kon-masse-verwechselt', setup: f`${R} + 1{,}5 \cdot ${S}`, value: minHole(rr, sr), why: ex('Diese Regel gilt für den Abstand eines Lochs. Beim Schenkel geht es darum, dass er auf dem Werkzeug aufliegt.', 'Diese Regel gilt für den Abstand eines Lochs.') },
      ]),
      hint: 'Je weiter der Bogen, desto länger muss der Schenkel sein, damit er aufliegt.',
      explanation: ex(f`Der Schenkel braucht etwa das Vierfache des Innenradius: $4 \cdot ${R} ${resultTex(value, 2)}$.`, f`$4 \cdot ${R} ${resultTex(value, 2)}$.`),
      cards: [SIZES],
    },
    focus,
  )
}

// Abstand bis zum Lochrand aus dem Maß der Zeichnung (Außenfläche bis Lochmitte)
export function foundStep(rng: Rng, planned: number, s: number, d: number, spec: Named, focus?: string): GuidedStep | null {
  const [P, S] = [texOf(planned), texOf(s)]
  const have = planned - s - d / 2
  return workStep(
    rng,
    {
      title: 'Vorhandener Abstand',
      question: 'Wie weit ist es von der Innenfläche des Schenkels bis zum Lochrand?',
      ...spec,
      correct: { setup: f`${P} - ${S} - \frac{${d}}{2}`, value: r100(have) },
      unit: 'mm',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-blechloch-aussen', setup: f`${P} - \frac{${d}}{2}`, value: r100(planned - d / 2) },
        { rule: 'kon-blechloch-ganz', setup: `${P} - ${S} - ${d}`, value: r100(planned - s - d) },
        { rule: 'kon-mis-ut-mitte', setup: `${P} - ${S}`, value: r100(planned - s) },
        { rule: 'kon-blechloch-halb', setup: f`${P} - ${S} + \frac{${d}}{2}`, value: r100(planned - s + d / 2), why: ex('Das ist der Rand auf der anderen Seite des Lochs. Gefährlich ist der Rand, der näher an der Biegung liegt.', 'Das ist der Rand auf der anderen Seite des Lochs.') },
      ]),
      hint: 'Geh von der Lochmitte zurück: erst zum Rand, dann bis zur Innenfläche.',
      explanation: ex(f`Vom Maß der Zeichnung gehen die Blechdicke und der halbe Durchmesser ab: $${P} - ${S} - \frac{${d}}{2} = ${texOf(have)}\,\text{mm}$.`, f`$${P} - ${S} - \frac{${d}}{2} = ${texOf(have)}\,\text{mm}$.`),
      cards: [HOLE],
    },
    focus,
  )
}

// Vergleich „vorhanden gegen nötig“ mit vier festen Sätzen
const OK_HOLE = 'Ja, das Loch bleibt beim Biegen rund'
const NOT_HOLE = 'Nein, das Loch wird beim Biegen oval'
export function holeOkStep(rng: Rng, have: number, need: Rational, spec: { readonly id: string; readonly question: string }, focus?: string): GuidedStep {
  const ok = have >= ratToNumber(need)
  return {
    ...spec,
    title: 'Passt der Abstand?',
    choices: konChoices(
      rng,
      { content: ok ? OK_HOLE : NOT_HOLE },
      [
        { content: ok ? NOT_HOLE : OK_HOLE, mis: 'kon-masse-vergleich' },
        { content: 'Ja, ein Loch darf überall im Schenkel liegen', mis: 'kon-mis-ut-loch' },
        { content: 'Nein, der Schenkel ist zu kurz', mis: 'kon-mis-ut-schenkel', why: ex('Um die Länge des Schenkels geht es hier nicht. Vergleiche den Abstand des Lochs mit deinem Ergebnis.', 'Vergleiche den Abstand des Lochs mit deinem Ergebnis.') },
      ],
      focus,
    ),
    hint: 'Dein Ergebnis ist der kleinste erlaubte Abstand.',
    explanation: ex(`Nötig sind mindestens ${mmTex(need)}, vorhanden sind ${mmTex(have)}. ${ok ? 'Dort verformt sich das Blech nicht mehr.' : 'Dort wird das Blech noch mitgedehnt.'}`, `Nötig ${mmTex(need)}, vorhanden ${mmTex(have)}.`),
    cards: [HOLE],
  }
}

const half = (x: number) => Math.round(x * 2) / 2

const loch: KonGenerator = {
  kind: 'blechloch',
  part: PART,
  weights: { 1: 5, 2: 6, 3: 7 },
  free: true,
  errors: ['kon-blechloch-radius', 'kon-blechloch-dicke', 'kon-blechloch-vertauscht', 'kon-blechloch-halb', 'kon-blechloch-ganz', 'kon-blechloch-aussen', 'kon-masse-vergleich', 'kon-mis-ut-mitte', 'kon-mis-ut-loch', 'kon-mis-ut-schenkel', 'kon-mis-ut-eng', 'kon-mis-ut-abhilfe'],
  generate(level, rng, ref, focus) {
    const cards = [HOLE]
    const part = sheetPart(rng)
    const slug = partSlug(part)
    const [s, r] = rng.pick(HOLE_SHEETS)
    const d = rng.pick(HOLES.filter((x) => x >= 2 * s))
    const need = minHole(r100(r), r100(s))
    const x = ratToNumber(need)
    const size = `${mmTex(s)} dickem Blech, Innenradius ${mmTex(r)}`
    const letters = bendHoleId(s, r, d, x)
    if (level < 3) {
      const ok = rng.chance(0.5)
      const have = half(x * (ok ? rng.pick([1.25, 1.5, 1.8]) : rng.pick([0.45, 0.6, 0.75])))
      if (Math.abs(have / x - 1) < 0.08 || have < 1) return null
      const first = holeStep(rng, s, r, d, { id: 'blechloch-abstand', figure: letters }, focus)
      if (level === 1) {
        const steps = [first, holeOkStep(rng, have, need, { id: 'blechloch-passt', question: `Geplant ist ein Abstand von ${mmTex(have)}. Bleibt das Loch beim Biegen rund?` }, focus)]
        if (!complete(steps, focus)) return null
        return {
          task: { ref, instruction: 'Loch neben der Biegung', situation: `${part} aus ${size}, mit einem Loch von ${mmTex(d)} Durchmesser. Es wird vor dem Biegen gebohrt. Regel: ${HOLE_RULE}, ${FROM}.`, steps, cards, resultQuestion: 'Kleinster Abstand:', resultText: `$x = ${texOf(need)}\\,\\text{mm}$.`, resultFigure: rng.chance(0.5) ? bendHolePlayId() : bendHoleId(s, r, d, x, true) },
          form: `blechloch:1:${slug}:${ok ? 'passt' : 'zu-nah'}:${s < 2 ? 'duenn' : 'dick'}`,
          substance: 'blechloch-abstand',
        }
      }
      const second = centreStep(rng, s, r, d, { id: 'blechloch-mitte' }, focus)
      const planned = half(have + s + d / 2)
      const drawn = ratSub(ratSub(r100(planned), r100(s)), rat(d, 2))
      const centre = minHoleCentre(r100(r), r100(s), rat(d))
      if (Math.abs(ratToNumber(drawn) / x - 1) < 0.08) return null
      const fine = ratToNumber(drawn) >= x
      const third: GuidedStep = {
        id: 'blechloch-zeichnung',
        title: 'Zeichnung prüfen',
        question: `In der Zeichnung steht von der Außenfläche bis zur Lochmitte ${mmTex(planned)}. Bleibt das Loch rund?`,
        choices: konChoices(
          rng,
          { content: fine ? OK_HOLE : NOT_HOLE },
          [
            { content: fine ? NOT_HOLE : OK_HOLE, mis: 'kon-masse-vergleich' },
            { content: 'Ja, ein Loch darf überall im Schenkel liegen', mis: 'kon-mis-ut-loch' },
            { content: 'Nein, der Schenkel ist zu kurz', mis: 'kon-mis-ut-schenkel', why: ex('Um die Länge des Schenkels geht es hier nicht. Vergleiche das Maß der Zeichnung mit deinem Ergebnis.', 'Vergleiche das Maß der Zeichnung mit deinem Ergebnis.') },
          ],
          focus,
        ),
        hint: 'Beide Maße gehen von der Außenfläche bis zur Lochmitte, du kannst sie direkt vergleichen.',
        explanation: ex(`Nötig sind mindestens ${mmTex(centre)}, gezeichnet sind ${mmTex(planned)}.`, `Nötig ${mmTex(centre)}, gezeichnet ${mmTex(planned)}.`),
        cards,
      }
      const steps = [first, second, third]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Lochabstand in der Zeichnung', situation: `${part} aus ${size}, mit einem Loch von ${mmTex(d)} Durchmesser. Es wird vor dem Biegen gebohrt. Regel: ${HOLE_RULE}, ${FROM}.`, steps, cards, resultQuestion: 'In der Zeichnung:', resultText: `Mindestens ${mmTex(centre)} von der Außenfläche bis zur Lochmitte.`, resultFigure: bendHoleId(s, r, d, x, true) },
        form: `blechloch:2:${slug}:${fine ? 'passt' : 'zu-nah'}:${s < 2 ? 'duenn' : 'dick'}`,
        substance: 'blechloch-zeichnung',
      }
    }
    // Klausurniveau: Regel nicht angegeben, Maß aus der Zeichnung zurückrechnen, entscheiden, abhelfen oder ausreizen
    const ok = rng.chance(0.4)
    const have = half(x * (ok ? rng.pick([1.3, 1.6, 1.9]) : rng.pick([0.5, 0.65, 0.8])))
    if (Math.abs(have / x - 1) < 0.08 || have < 1.5) return null
    const planned = have + s + d / 2
    const [P, S] = [texOf(planned), texOf(s)]
    const back = foundStep(rng, planned, s, d, { id: 'blechloch-vorhanden' }, focus)
    const decide = holeOkStep(rng, have, need, { id: 'blechloch-passt', question: 'Das Loch wird vor dem Biegen gebohrt. Bleibt es rund?' }, focus)
    const rest = ok ? 'groesser' : rng.pick(['versetzen', 'fest'])
    const last: GuidedStep | null =
      rest === 'groesser'
        ? workStep(
            rng,
            {
              id: 'blechloch-durchmesser',
              title: 'Größtes Loch',
              question: 'Die Lochmitte bleibt, das Loch soll größer werden. Welcher Durchmesser geht höchstens?',
              correct: { setup: f`2 \cdot (${P} - ${S} - ${texOf(need)})`, value: ratMul(rat(2), ratSub(ratSub(r100(planned), r100(s)), need)) },
              unit: 'mm',
              digits: 2,
              wrongs: rng.shuffle<WorkWrong>([
                { rule: 'kon-blechloch-ganz', setup: `${P} - ${S} - ${texOf(need)}`, value: ratSub(ratSub(r100(planned), r100(s)), need), why: ex('So weit darf der Rand von der Mitte weg sein. Das ist der halbe Durchmesser.', 'Das ist erst der halbe Durchmesser.') },
                { rule: 'kon-blechloch-aussen', setup: f`2 \cdot (${P} - ${texOf(need)})`, value: ratMul(rat(2), ratSub(r100(planned), need)) },
                { rule: 'kon-blechloch-radius', setup: f`2 \cdot (${P} - ${S} - 1{,}5 \cdot ${S})`, value: ratMul(rat(2), ratSub(ratSub(r100(planned), r100(s)), ratMul(HOLE_FACTOR, r100(s)))) },
                { rule: 'kon-mis-ut-mitte', setup: f`2 \cdot (${P} - ${S})`, value: r100(2 * (planned - s)), why: ex('So reicht der Lochrand bis an die Innenfläche des anderen Schenkels heran. Welcher Abstand muss dort bleiben?', 'So reicht der Lochrand bis an den anderen Schenkel.') },
              ]),
              hint: 'Wie weit darf der Lochrand von der Mitte höchstens weg sein, bis er den kleinsten Abstand erreicht?',
              explanation: ex(f`Von der Mitte bis zur Grenze sind es $${P} - ${S} - ${texOf(need)}\,\text{mm}$, das ist der größte halbe Durchmesser. Also $2 \cdot (${P} - ${S} - ${texOf(need)}) = ${texOf(ratMul(rat(2), ratSub(ratSub(r100(planned), r100(s)), need)))}\,\text{mm}$.`, f`$2 \cdot (${P} - ${S} - ${texOf(need)}) = ${texOf(ratMul(rat(2), ratSub(ratSub(r100(planned), r100(s)), need)))}\,\text{mm}$.`),
              cards,
            },
            focus,
          )
        : rest === 'versetzen'
          ? centreStep(rng, s, r, d, { id: 'blechloch-mitte', question: 'Welches Maß von der Außenfläche bis zur Lochmitte muss in die Zeichnung?' }, focus)
          : {
              id: 'blechloch-abhilfe',
              title: 'Abhilfe',
              question: 'Lage und Größe des Lochs stehen fest, Blech und Radius auch. Was hilft am sichersten?',
              choices: konChoices(
                rng,
                { content: 'Das Loch erst nach dem Biegen bohren' },
                rng.shuffle<KonWrong>([
                  { content: 'Den Lochrand vor dem Biegen entgraten', mis: 'kon-mis-ut-loch', why: ex('Gezogen wird am Loch genauso, egal wie glatt sein Rand ist. Wann ist das Blech an dieser Stelle fertig verformt?', 'Gezogen wird am Loch trotzdem.') },
                  { content: 'Den Lochdurchmesser enger tolerieren', mis: 'kon-mis-ut-eng' },
                  { content: 'Das Blech beim Biegen langsamer drücken', mis: 'kon-mis-ut-abhilfe', why: ex('Gedehnt wird das Blech dort genauso, egal wie schnell. Wann ist es an dieser Stelle fertig verformt?', 'Gedehnt wird das Blech dort trotzdem.') },
                  { content: 'Den Schenkel mit dem Loch länger machen', mis: 'kon-mis-ut-schenkel', why: ex('Der Abstand zwischen Loch und Biegung bleibt dabei gleich.', 'Der Abstand zur Biegung bleibt dabei gleich.') },
                ]),
                focus,
              ),
              hint: 'Wann ist das Blech an dieser Stelle fertig verformt?',
              explanation: ex('Nach dem Biegen verformt sich dort nichts mehr, das Loch bleibt rund. Der Preis: Bohren am gebogenen Teil ist umständlicher als am flachen Blech.', 'Nach dem Biegen verformt sich dort nichts mehr.'),
              cards,
            }
    const steps = [back, holeStep(rng, s, r, d, { id: 'blechloch-abstand' }, focus), decide, last]
    if (!complete(steps, focus)) return null
    const centre = minHoleCentre(r100(r), r100(s), rat(d))
    return {
      task: {
        ref,
        instruction: 'Zeichnung prüfen und ändern',
        situation: `${part} aus ${size}. Im waagerechten Schenkel sitzt ein Loch von ${mmTex(d)} Durchmesser. Laut Zeichnung sind es von der Außenfläche des senkrechten Schenkels bis zur Lochmitte ${mmTex(planned)}.`,
        steps,
        cards,
        resultQuestion: 'Ergebnis:',
        resultText: ok ? `Der Abstand reicht: ${mmTex(have)} statt mindestens ${mmTex(need)}.` : rest === 'fest' ? 'Das Loch liegt zu dicht an der Biegung. Es wird erst nach dem Biegen gebohrt.' : `Das Loch liegt zu dicht an der Biegung. Die Mitte muss mindestens ${mmTex(centre)} von der Außenfläche weg.`,
        resultFigure: bendHoleId(s, r, d, x, true),
      },
      form: `blechloch:3:${slug}:${rest}:${s < 2 ? 'duenn' : 'dick'}`,
      substance: `blechloch-${rest}`,
    }
  },
}

// ---------------------------------------------------------------- Stufe und Schenkel

const masse: KonGenerator = {
  kind: 'blechmasse',
  part: PART,
  weights: { 1: 5, 2: 4, 3: 4 },
  free: true,
  errors: ['kon-stufe-radius', 'kon-stufe-dicke', 'kon-stufe-geteilt', 'kon-schenkel-dicke', 'kon-schenkel-aussen', 'kon-schenkel-faktor', 'kon-masse-verwechselt', 'kon-masse-vergleich', 'kon-mis-ut-stufe', 'kon-mis-ut-schenkel'],
  generate(level, rng, ref, focus) {
    const cards = [SIZES]
    const part = sheetPart(rng)
    const slug = partSlug(part)
    const [s, r] = rng.pick(HOLE_SHEETS)
    const which = rng.pick(['stufe', 'schenkel'] as const)
    const step = which === 'stufe'
    const need = step ? minStep(r100(s)) : minLeg(r100(r))
    const n = ratToNumber(need)
    const ok = rng.chance(0.5)
    const have = half(n * (ok ? rng.pick([1.3, 1.6, 2]) : rng.pick([0.4, 0.55, 0.75])))
    if (Math.abs(have / n - 1) < 0.1 || have <= 0) return null
    const thing = step ? 'Stufe' : 'Schenkel'
    const YES = step ? 'Ja, die Stufe bleibt nach dem Biegen stehen' : 'Ja, der Schenkel liegt beim Biegen sicher auf'
    const NO = step ? 'Nein, die Stufe federt großenteils zurück' : 'Nein, der Schenkel rutscht vom Werkzeug'
    const min = (id: string, focusRule = focus) => (step ? stepHeightStep(rng, s, r, { id }, focusRule) : legStep(rng, s, r, { id }, focusRule))
    const decide: GuidedStep = {
      id: `blechmasse-${which}-passt`,
      title: 'Reicht das Maß?',
      question: step ? `Geplant ist eine ${mmTex(have)} hohe Stufe. Geht das?` : `Geplant ist ein ${mmTex(have)} langer Schenkel. Geht das?`,
      choices: konChoices(
        rng,
        { content: ok ? YES : NO },
        [
          { content: ok ? NO : YES, mis: 'kon-masse-vergleich' },
          step ? { content: 'Ja, eine Stufe darf beliebig niedrig sein', mis: 'kon-mis-ut-stufe', why: ex('Nach unten gibt es eine Grenze, du hast sie gerade ausgerechnet. Was macht eine winzige Stufe nach dem Loslassen?', 'Du hast gerade die Grenze nach unten ausgerechnet.') } : { content: 'Ja, ein Schenkel darf beliebig kurz sein', mis: 'kon-mis-ut-schenkel' },
          step ? { content: 'Nein, hohe Stufen lassen sich nicht biegen', mis: 'kon-mis-ut-stufe', why: ex('Nach oben setzt diese Regel keine Grenze. Vergleiche mit dem kleinsten erlaubten Wert.', 'Die Regel setzt nur nach unten eine Grenze.') } : { content: 'Nein, lange Schenkel lassen sich nicht biegen', mis: 'kon-mis-ut-schenkel', why: ex('Nach oben setzt diese Regel keine Grenze. Vergleiche mit dem kleinsten erlaubten Wert.', 'Die Regel setzt nur nach unten eine Grenze.') },
        ],
        focus,
      ),
      hint: 'Dein Ergebnis ist die untere Grenze.',
      explanation: ex(`Nötig sind mindestens ${mmTex(need)}, geplant sind ${mmTex(have)}.`, `Nötig ${mmTex(need)}, geplant ${mmTex(have)}.`),
      cards,
    }
    const rule = step ? `Regel für die Höhe $y$ einer Stufe: ${STEP_RULE}.` : `Regel für die Länge $b$ eines Schenkels: ${LEG_RULE}.`
    const size = `${mmTex(s)} dickem Blech, Innenradius ${mmTex(r)}`
    if (level < 3) {
      // Vertiefung: Blech bzw. Radius ändert sich, was heißt das für das Mindestmaß?
      const grown = step ? s + rng.pick([0.5, 1]) : r + rng.pick([1, 2])
      const after = step ? minStep(r100(grown)) : minLeg(r100(grown))
      const change: GuidedStep = {
        id: `blechmasse-${which}-neu`,
        title: 'Änderung',
        question: step ? `Das Blech wird ${mmTex(grown)} dick. Was gilt jetzt für die Mindesthöhe der Stufe?` : `Der Innenradius wird ${mmTex(grown)}. Was gilt jetzt für die Mindestlänge des Schenkels?`,
        choices: konChoices(
          rng,
          { content: `Sie wächst: mindestens ${mmTex(after)}` },
          [
            { content: `Sie bleibt: mindestens ${mmTex(need)}`, mis: step ? 'kon-mis-ut-stufe' : 'kon-mis-ut-schenkel', why: ex('Such die geänderte Größe in der Regel. Sie steht genau dort.', 'Such die geänderte Größe in der Regel.') },
            { content: `Sie wächst: mindestens ${mmTex(ratAdd(need, r100(step ? grown - s : grown - r)))}`, mis: 'kon-masse-verwechselt', why: ex('Du hast die Änderung einfach dazugezählt. In der Regel steht vor der Größe aber noch ein Faktor.', 'Vor der Größe steht noch ein Faktor.') },
            { content: `Sie sinkt: mindestens ${mmTex(ratSub(need, r100(step ? grown - s : grown - r)))}`, mis: 'kon-masse-vergleich', why: ex('In der Regel wird malgenommen. Wird die eine Größe größer, wächst auch die andere.', 'Wird die eine Größe größer, wächst auch die andere.') },
          ],
          focus,
        ),
        hint: 'Setz den neuen Wert in die Regel ein.',
        explanation: step ? ex(f`$1{,}2 \cdot ${texOf(grown)} ${resultTex(after, 2)}$. Dickeres Blech braucht eine höhere Stufe.`, f`$1{,}2 \cdot ${texOf(grown)} ${resultTex(after, 2)}$.`) : ex(f`$4 \cdot ${texOf(grown)} ${resultTex(after, 2)}$. Ein weiterer Bogen braucht einen längeren Schenkel.`, f`$4 \cdot ${texOf(grown)} ${resultTex(after, 2)}$.`),
        cards,
      }
      const steps = level === 1 ? [min(`blechmasse-${which}`), decide] : [min(`blechmasse-${which}`), decide, change]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: step ? 'Stufe im Blech' : 'Schenkel am Blech', situation: `${part} aus ${size}. ${rule}`, steps, cards, resultQuestion: 'Mindestmaß:', resultText: `${thing}: ${mmTex(level === 1 ? need : after)}${level === 1 ? '' : ' nach der Änderung'}.` },
        form: `blechmasse:${level}:${slug}:${which}:${ok ? 'passt' : 'zu-klein'}`,
        substance: `blechmasse-${which}`,
      }
    }
    // Klausurniveau rückwärts, ohne Regel in der Aufgabe
    const given = step ? rng.pick([1.8, 2.4, 3, 3.6, 4.2, 4.8, 6]) : rng.pick([6, 8, 10, 12, 16, 18, 20, 24])
    const most = ratDiv(r100(given), step ? STEP_FACTOR : LEG_FACTOR)
    const G = texOf(given)
    const back = workStep(
      rng,
      {
        id: `blechmasse-${which}-grenze`,
        title: step ? 'Größte Blechdicke' : 'Größter Radius',
        question: step ? `An einem anderen Teil ist nur Platz für eine ${mmTex(given)} hohe Stufe. Wie dick darf das Blech dort höchstens sein?` : `An einem anderen Teil ist nur Platz für einen ${mmTex(given)} langen Schenkel. Wie groß darf der Innenradius dort höchstens sein?`,
        correct: { setup: step ? f`\frac{${G}}{1{,}2}` : f`\frac{${G}}{4}`, value: most },
        unit: 'mm',
        digits: 2,
        wrongs: step
          ? [
              { rule: 'kon-stufe-geteilt', setup: f`1{,}2 \cdot ${G}`, value: ratMul(STEP_FACTOR, r100(given)), why: ex('So rechnet man von der Dicke zur Stufe. Hier ist die Stufe bekannt und die Dicke gesucht.', 'Hier ist die Stufe bekannt und die Dicke gesucht.') },
              { rule: 'kon-stufe-dicke', setup: f`1 \cdot ${G}`, value: r100(given), why: ex('Dann wäre die Stufe genau so hoch wie das Blech dick. Sie soll aber etwas höher sein.', 'Die Stufe soll höher sein als das Blech dick.') },
              { rule: 'kon-masse-verwechselt', setup: f`\frac{${G}}{1{,}5}`, value: ratDiv(r100(given), HOLE_FACTOR), why: ex('Dieser Faktor gehört zum Lochabstand, nicht zur Stufe.', 'Dieser Faktor gehört zum Lochabstand.') },
              { rule: 'kon-masse-verwechselt', setup: f`\frac{${G}}{4}`, value: ratDiv(r100(given), LEG_FACTOR), why: ex('Dieser Faktor gehört zum Schenkel, nicht zur Stufe.', 'Dieser Faktor gehört zum Schenkel.') },
            ]
          : [
              { rule: 'kon-schenkel-faktor', setup: f`4 \cdot ${G}`, value: ratMul(LEG_FACTOR, r100(given)), why: ex('So rechnet man vom Radius zum Schenkel. Hier ist der Schenkel bekannt und der Radius gesucht.', 'Hier ist der Schenkel bekannt und der Radius gesucht.') },
              { rule: 'kon-masse-verwechselt', setup: f`\frac{${G}}{1{,}2}`, value: ratDiv(r100(given), STEP_FACTOR), why: ex('Dieser Faktor gehört zur Stufe, nicht zum Schenkel.', 'Dieser Faktor gehört zur Stufe.') },
              { rule: 'kon-masse-verwechselt', setup: f`\frac{${G}}{1{,}5}`, value: ratDiv(r100(given), HOLE_FACTOR), why: ex('Dieser Faktor gehört zum Lochabstand, nicht zum Schenkel.', 'Dieser Faktor gehört zum Lochabstand.') },
              { rule: 'kon-schenkel-dicke', setup: f`\frac{${G}}{2}`, value: ratDiv(r100(given), rat(2)), why: ex('Der doppelte Radius reicht gerade über den Bogen hinaus. Damit der Schenkel aufliegt, braucht es mehr.', 'Damit der Schenkel aufliegt, braucht es mehr.') },
            ],
        hint: 'Schreib die Regel hin und stell sie nach der gesuchten Größe um.',
        explanation: step ? ex(f`Aus $y \ge 1{,}2 \cdot s_0$ folgt $s_0 \le \frac{${G}}{1{,}2} ${resultTex(most, 2)}$.`, f`$\frac{${G}}{1{,}2} ${resultTex(most, 2)}$.`) : ex(f`Aus $b \ge 4 \cdot r_i$ folgt $r_i \le \frac{${G}}{4} ${resultTex(most, 2)}$.`, f`$\frac{${G}}{4} ${resultTex(most, 2)}$.`),
        cards,
      },
      focus,
    )
    const steps = [min(`blechmasse-${which}`), decide, back]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: step ? 'Stufe im Blech' : 'Schenkel am Blech', situation: `${part} aus ${size}.`, steps, cards, resultQuestion: 'Ergebnis:', resultText: `Mindestens ${mmTex(need)}. Am anderen Teil höchstens $${texOf(most)}\\,\\text{mm}$ ${step ? 'dickes Blech' : 'Innenradius'}.` },
      form: `blechmasse:3:${slug}:${which}:${ok ? 'passt' : 'zu-klein'}`,
      substance: `blechmasse-rueckwaerts-${which}`,
    }
  },
}

// ---------------------------------------------------------------- Teil beurteilen

const SPOTS = ['stufe', 'loch', 'schenkel'] as const
type Spot = (typeof SPOTS)[number]
const SPOT_NAME: Readonly<Record<Spot, string>> = { stufe: 'Stelle 1, die Stufe', loch: 'Stelle 2, das Loch', schenkel: 'Stelle 3, der Schenkel' }
const SPOT_HARM: Readonly<Record<Spot, string>> = { stufe: 'Die Stufe federt großenteils zurück', loch: 'Das Loch wird oval gezogen', schenkel: 'Der Schenkel rutscht vom Werkzeug' }
// dasselbe ohne den Namen der Stelle, sonst verriete ihn die Antwort
const SPOT_EFFECT: Readonly<Record<Spot, string>> = { stufe: 'Das Blech federt dort großenteils zurück', loch: 'Das Blech wird dort mitgedehnt', schenkel: 'Das Blech rutscht dort vom Werkzeug' }
const SPOT_FIX: Readonly<Record<Spot, string>> = { stufe: 'Die Stufe höher machen', loch: 'Das Loch weiter von der Biegung wegrücken', schenkel: 'Den Schenkel länger machen' }
const SPOT_MIS: Readonly<Record<Spot, string>> = { stufe: 'kon-mis-ut-stufe', loch: 'kon-mis-ut-loch', schenkel: 'kon-mis-ut-schenkel' }

const pruefen: KonGenerator = {
  kind: 'teil-pruefen',
  part: JUDGE,
  weights: { 1: 5, 2: 7, 3: 8 },
  free: true,
  errors: [
    'kon-stufe-radius', 'kon-stufe-dicke', 'kon-stufe-geteilt', 'kon-schenkel-dicke', 'kon-schenkel-aussen', 'kon-schenkel-faktor', 'kon-blechloch-radius', 'kon-blechloch-dicke', 'kon-blechloch-vertauscht',
    'kon-masse-verwechselt', 'kon-masse-vergleich', 'kon-mis-ut-stufe', 'kon-mis-ut-loch', 'kon-mis-ut-schenkel', 'kon-mis-ut-eng', 'kon-mis-ut-abhilfe',
  ],
  generate(level, rng, ref, focus) {
    const cards = [SIZES, HOLE]
    const part = sheetPart(rng)
    const [s, r] = rng.pick(HOLE_SHEETS)
    const need: Readonly<Record<Spot, number>> = { stufe: ratToNumber(minStep(r100(s))), loch: ratToNumber(minHole(r100(r), r100(s))), schenkel: ratToNumber(minLeg(r100(r))) }
    // Klausurniveau manchmal: alles in Ordnung, bis das Blech dicker wird
    const bad: Spot = rng.pick(SPOTS)
    const values: Record<Spot, number> = { stufe: 0, loch: 0, schenkel: 0 }
    for (const x of SPOTS) values[x] = half(need[x] * (x === bad ? rng.pick([0.5, 0.65, 0.78]) : rng.pick([1.25, 1.5, 1.8])))
    values.schenkel = Math.round(values.schenkel)
    if (SPOTS.some((x) => Math.abs(values[x] / need[x] - 1) < 0.1) || values.schenkel < r + s + 1 || values.stufe <= 0) return null
    if (SPOTS.some((x) => values[x] < need[x] !== (x === bad))) return null
    const figure = bendPartId(s, r, values.stufe, values.loch, values.schenkel)
    // geprüft wird im Einstieg nur zwei Stellen, darunter die schlechte
    const checked = level === 1 ? SPOTS.filter((x) => x === bad || x === rng.pick(SPOTS.filter((o) => o !== bad))) : [...SPOTS]
    if (checked.length < 2) return null
    const stepOf: Readonly<Record<Spot, (figure?: string) => GuidedStep | null>> = {
      stufe: (fig) => stepHeightStep(rng, s, r, { id: 'teil-stufe', question: 'Stelle 1: Wie hoch muss die Stufe mindestens sein?', ...(fig ? { figure: fig } : {}) }, focus),
      loch: (fig) => holeStep(rng, s, r, null, { id: 'teil-loch', question: 'Stelle 2: Wie weit muss der Lochrand mindestens von der Innenfläche des Schenkels weg sein?', ...(fig ? { figure: fig } : {}) }, focus),
      schenkel: (fig) => legStep(rng, s, r, { id: 'teil-schenkel', question: 'Stelle 3: Wie lang muss der Schenkel mindestens sein?', ...(fig ? { figure: fig } : {}) }, focus),
    }
    const measured = checked.map((x, i) => stepOf[x](i === 0 ? figure : undefined))
    const others = SPOTS.filter((x) => x !== bad)
    const find: GuidedStep = {
      id: 'teil-stelle',
      title: 'Welche Stelle?',
      question: 'Vergleiche mit den Maßen im Bild: Welche Stelle ist zu klein?',
      choices: konChoices(
        rng,
        { content: SPOT_NAME[bad] },
        [...others.map((x): KonWrong => ({ content: SPOT_NAME[x], mis: 'kon-masse-vergleich', why: level === 1 && !checked.includes(x) ? ex('Diese Stelle ist in Ordnung. Vergleiche die beiden Maße, die du gerechnet hast.', 'Diese Stelle ist in Ordnung.') : ex('Leg hier das Maß im Bild neben dein Ergebnis. Es ist größer als nötig.', 'Dieses Maß ist größer als nötig.') })), { content: 'Keine, alle Maße reichen', mis: 'kon-masse-vergleich', why: ex('Geh die Maße einzeln durch. Eines davon liegt unter deinem Ergebnis.', 'Eines der Maße liegt unter deinem Ergebnis.') }],
        focus,
      ),
      hint: 'Leg für jede Stelle das Maß im Bild neben das Mindestmaß.',
      explanation: ex(checked.map((x) => `${SPOT_NAME[x]}: nötig ${mmTex(need[x])}, vorhanden ${mmTex(values[x])}.`).join('\n'), `${SPOT_NAME[bad]}: nötig ${mmTex(need[bad])}, vorhanden ${mmTex(values[bad])}.`),
      cards,
      figure,
    }
    const harm: GuidedStep = {
      id: 'teil-folge',
      title: 'Folge',
      question: `Was passiert dort beim Biegen? (${SPOT_NAME[bad]})`,
      choices: konChoices(rng, { content: SPOT_EFFECT[bad] }, [...others.map((x): KonWrong => ({ content: SPOT_EFFECT[x], mis: SPOT_MIS[x], why: ex(`Das passiert, wenn eine andere Stelle zu klein ist: ${SPOT_NAME[x]}.`, `Das gehört zu ${SPOT_NAME[x].split(',')[0]}.`) })), { content: 'Gar nichts, das Maß ist nur schwer zu messen', mis: 'kon-mis-ut-eng', why: ex('Um das Messen geht es nicht. Die Regel schützt vor einem Schaden beim Biegen.', 'Die Regel schützt vor einem Schaden beim Biegen.') }], focus),
      hint: 'Stell dir vor, wie das Werkzeug das Blech an dieser Stelle fasst und wieder loslässt.',
      explanation: ex(`${SPOT_HARM[bad]}, weil das Maß unter dem Mindestwert liegt.`, `${SPOT_HARM[bad]}.`),
      cards,
    }
    const enlarge = (x: Spot) => `Das zu kleine Maß auf ${mmTex(need[x])} vergrößern`
    const fix: GuidedStep = {
      id: 'teil-abhilfe',
      title: 'Abhilfe',
      question: 'Was ist die kleinste Änderung an der Zeichnung, mit der sich das Teil gut biegen lässt?',
      choices: konChoices(
        rng,
        { content: enlarge(bad) },
        rng.shuffle<KonWrong>([
          ...others.map((x): KonWrong => ({ content: enlarge(x), mis: 'kon-masse-verwechselt', why: ex('Das ist der Mindestwert einer anderen Stelle. Welchen hast du für diese hier gerechnet?', 'Das ist der Mindestwert einer anderen Stelle.') })),
          { content: 'Das zu kleine Maß enger tolerieren', mis: 'kon-mis-ut-eng' },
          { content: 'Das Teil nach dem Biegen von Hand richten', mis: 'kon-mis-ut-abhilfe' },
        ]),
        focus,
      ),
      hint: 'Welchen Mindestwert hast du für genau diese Stelle gerechnet?',
      explanation: ex(`${SPOT_FIX[bad]}, auf mindestens ${mmTex(need[bad])}.`, `${SPOT_FIX[bad]}.`),
      cards,
    }
    const rules = level === 3 ? '' : ` Regeln: ${[...(checked.includes('stufe') ? [`Stufe ${STEP_RULE}`] : []), ...(checked.includes('loch') ? [`Lochabstand ${HOLE_RULE}`] : []), ...(checked.includes('schenkel') ? [`Schenkel ${LEG_RULE}`] : [])].join(', ')}.`
    const steps = level === 1 ? [...measured, find] : level === 2 ? [...measured, find, harm] : [...measured, find, fix]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Biegeteil prüfen', situation: `${part} aus ${mmTex(s)} dickem Blech, alle Innenradien ${mmTex(r)}. Eine Stelle ist zu klein geraten. Der Lochabstand zählt von der Innenfläche des rechten Schenkels bis zum Lochrand.${rules}`, steps, cards, resultQuestion: 'Zu klein:', resultText: `${SPOT_NAME[bad]}: ${mmTex(values[bad])} statt mindestens ${mmTex(need[bad])}.`, resultFigure: figure },
      form: `teil-pruefen:${level}:${partSlug(part)}:${bad}:${s < 2 ? 'duenn' : 'dick'}`,
      substance: `teil-pruefen-${bad}`,
    }
  },
}

export const BLECH_MASSE_GENERATORS: readonly KonGenerator[] = [loch, masse, pruefen]
