import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { CAST_METALS, type CastMetal, type Designation, GRAPHITES, type Graphite, METAL_CASES, METAL_PROPERTIES, type MetalCase, NEEDS, type NeedId, PROPERTY_KIND, type PropertyKind, castMetal, needsAgainst, randomDesignation } from '../castMetals.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Eisen- und Nichteisenguss (M15 Schritt 1b), alles aus castMetals.ts:
// - eigenschaft-einteilen: Gebrauchs- oder Gießeigenschaft (Klausur: die zwei Gruppen)
// - graphit: Gefüge am Bild erkennen bzw. Bild wählen, dann eine Folge für das Teil
// - kurzzeichen: EN-GJS-400-15 lesen
// - werkstoff-wahl: passenden Gusswerkstoff wählen, Ausschluss begründen

const hasFocus = (steps: readonly GuidedStep[], focus?: string) =>
  !focus || steps.some((s) => s.choices.some((c) => c.errorRuleId === focus) || s.match?.rows.some((r) => r.traps.some((t) => t.errorRuleId === focus)))

export const KIND_WHY: Readonly<Record<PropertyKind, Explanation>> = {
  gebrauch: ex('Eine Gebrauchseigenschaft zählt, wenn das fertige Teil benutzt wird. Ist das hier so?', 'Zählt es beim Benutzen des fertigen Teils?'),
  giessen: ex('Eine Gießeigenschaft zählt, solange das Metall in die Form läuft und erstarrt. Ist das hier so?', 'Zählt es beim Gießen und Erstarren?'),
  keins: ex('Hier geht es sehr wohl um den Werkstoff selbst. Frag dich, ob es beim Gießen zählt oder beim Benutzen.', 'Es geht um den Werkstoff selbst.'),
}

const einteilen: KonGenerator = {
  kind: 'eigenschaft-einteilen',
  part: 'werkstoffe',
  weights: { 1: 1.5, 2: 1 },
  errors: ['kon-mis-gw-eigenschaft'],
  generate(level, rng, ref, focus) {
    const kinds: readonly PropertyKind[] = level === 1 ? ['gebrauch', 'giessen'] : ['gebrauch', 'giessen', 'keins']
    const counts: Readonly<Record<PropertyKind, number>> = level === 1 ? { gebrauch: rng.int(2, 3), giessen: 0, keins: 0 } : { gebrauch: 2, giessen: 2, keins: 1 }
    const shown = kinds.flatMap((k) => rng.shuffle(METAL_PROPERTIES.filter((p) => p.kind === k)).slice(0, level === 1 && k === 'giessen' ? 5 - counts.gebrauch : counts[k]))
    const rows: MatchRow[] = rng.shuffle(shown).map((p) => ({
      id: p.id,
      content: level === 1 ? p.name : p.told,
      answer: p.kind,
      traps: kinds.filter((k) => k !== p.kind).map((k) => rowTrap(k, 'kon-mis-gw-eigenschaft', KIND_WHY[k])),
    }))
    const step: GuidedStep = {
      id: 'eigenschaft',
      title: 'Zwei Gruppen von Eigenschaften',
      question: 'Welche Art von Eigenschaft ist das? Ordne zu.',
      choices: [],
      match: { rows, targets: kinds.map((k) => ({ id: k, content: PROPERTY_KIND[k] })) },
      hint: 'Wann zählt es: während das Metall in die Form läuft und erstarrt, oder wenn das fertige Teil benutzt wird?',
      explanation: ex(shown.map((p) => `${level === 1 ? p.name : p.told}: ${PROPERTY_KIND[p.kind]}. ${p.why}`).join('\n'), 'Gebrauch: das fertige Teil. Gießen: Schmelze und Erstarren.'),
      cards: ['kon-gusseigenschaften'],
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Gusswerkstoff wählen: Worauf kommt es an?',
        steps: [step],
        cards: ['kon-gusseigenschaften'],
        resultQuestion: 'Die Eigenschaften:',
        resultText: shown.map((p) => `${level === 1 ? p.name : p.told}: ${PROPERTY_KIND[p.kind]}`).join('\n'),
      },
      form: `eigenschaft:${level}:${shown.map((p) => p.id).sort().join('-')}`,
      substance: `eigenschaft-${shown[0].id}`,
    }
  },
}

// ---------------------------------------------------------------- Graphit

// Folgen für das Teil, je Sorte genau eine; falsch sind die der anderen Sorten
const EFFECTS: Readonly<Record<Graphite['id'], readonly { readonly text: string; readonly use: string }[]>> = {
  lamellen: [
    { text: 'Es dämpft Schwingungen gut, bricht aber leicht bei Stößen', use: 'Maschinenbett' },
    { text: 'Der Graphit kerbt das Eisen, deshalb ist es spröde', use: 'Maschinenständer' },
  ],
  kugeln: [
    { text: 'Der Graphit kerbt kaum, deshalb ist es ohne Glühen zäh', use: 'Kurbelwelle' },
    { text: 'Magnesium in der Schmelze hat den Graphit rund gemacht', use: 'Radnabe' },
  ],
  knoten: [
    { text: 'Es wurde erst durch langes Glühen nach dem Gießen zäh', use: 'Rohrverbinder' },
    { text: 'Es war nach dem Gießen spröde und wurde dann getempert', use: 'kleiner Hebel' },
  ],
  ohne: [
    { text: 'Es ist zäh und gut schweißbar, aber schwer zu gießen', use: 'Knoten im Stahlbau' },
    { text: 'Es enthält zu wenig Kohlenstoff für Graphit', use: 'geschweißtes Gehäuse' },
  ],
}
const EFFECT_MIS: Readonly<Record<Graphite['id'], string>> = { lamellen: 'kon-mis-gw-kugel-daempft', kugeln: 'kon-mis-gw-lamelle-zaeh', knoten: 'kon-mis-gw-temper', ohne: 'kon-mis-gw-stahl-giesst-gut' }

// So sähe das Bild beim falsch gewählten Werkstoff aus
const WOULD_SHOW: Readonly<Record<Graphite['id'], string>> = {
  lamellen: 'Dann lägen im Bild lauter dünne Blättchen.',
  kugeln: 'Dann wären im Bild lauter runde Punkte.',
  knoten: 'Temperguss hätte zerklüftete Knoten.',
  ohne: 'Stahlguss hätte gar keinen Graphit, im Bild wäre nichts Dunkles.',
}

const graphit: KonGenerator = {
  kind: 'graphit',
  part: 'werkstoffe',
  weights: { 1: 1.5, 2: 1.5 },
  errors: ['kon-mis-gw-graphit', 'kon-mis-gw-kugel-daempft', 'kon-mis-gw-lamelle-zaeh', 'kon-mis-gw-temper', 'kon-mis-gw-stahl-giesst-gut'],
  generate(level, rng, ref, focus) {
    const g = rng.pick(GRAPHITES)
    const turn = rng.int(0, 5)
    const figure = (x: Graphite) => `kon-gefuege:${x.id},${turn}`
    const others = rng.shuffle(GRAPHITES.filter((x) => x !== g))
    const toPicture = level === 2
    const first: GuidedStep = {
      id: toPicture ? 'gefuege-waehlen' : 'gefuege-erkennen',
      title: toPicture ? 'Bild wählen' : 'Gefüge erkennen',
      question: toPicture ? `So sieht das Metall unter dem Mikroskop aus. Welches Bild zeigt ${g.name}?` : 'Das Bild zeigt das Metall unter dem Mikroskop. Dunkel ist Graphit. Welcher Gusswerkstoff ist es?',
      choices: konChoices(
        rng,
        toPicture ? { content: g.seen, figure: figure(g) } : { content: g.name },
        others.map((x): KonWrong => ({ content: toPicture ? x.seen : x.name, mis: 'kon-mis-gw-graphit', ...(toPicture ? { figure: figure(x), why: ex(`Dieses Bild zeigt etwas anderes. ${x.why}`, `Dieses Bild zeigt: ${x.name}.`) } : { why: ex(`${WOULD_SHOW[x.id]} Vergleiche das mit dem Dunklen im Bild.`, WOULD_SHOW[x.id]) }) })),
        focus,
      ),
      hint: 'Welche Gestalt hat das Dunkle: Blättchen, Kugeln, zackige Knoten oder ist gar nichts Dunkles da?',
      explanation: ex(g.why, `${g.name}: ${g.seen}`),
      cards: ['kon-graphit'],
      ...(toPicture ? {} : { figure: figure(g) }),
    }
    const right = rng.pick(EFFECTS[g.id])
    const second: GuidedStep = {
      id: 'folge',
      title: 'Was heißt das für das Teil?',
      question: `Was stimmt für ${g.name}?`,
      choices: konChoices(
        rng,
        { content: right.text },
        others.map((x): KonWrong => ({ content: rng.pick(EFFECTS[x.id]).text, mis: EFFECT_MIS[x.id], why: ex(`Das passt zu einem anderen Werkstoff: ${x.name}. ${x.why}`, `Das passt zu: ${x.name}.`) })),
        focus,
      ),
      hint: 'Wie viel Graphit steckt darin, und wie stark kerbt seine Gestalt das Eisen?',
      explanation: ex(`${g.why} ${castMetal(g.metal).why}`, `${right.text}. Typisches Teil: ${right.use}.`),
      cards: ['kon-graphit'],
      figure: figure(g),
    }
    const steps = [first, second]
    if (!hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Gusswerkstoffe unter dem Mikroskop',
        steps,
        cards: ['kon-graphit'],
        resultQuestion: `${g.name}:`,
        resultText: `${right.text}. Typisches Teil: ${right.use}.`,
        resultFigure: figure(g),
      },
      form: `graphit:${level}:${g.id}:${turn}:${EFFECTS[g.id].indexOf(right)}`,
      substance: g.id,
    }
  },
}

// ---------------------------------------------------------------- Kurzzeichen

const mpa = (x: number) => `$${x}\\,\\frac{\\text{N}}{\\text{mm}^{2}}$`

const kurzzeichen: KonGenerator = {
  kind: 'kurzzeichen',
  part: 'werkstoffe',
  weights: { 1: 1.5, 2: 1 },
  errors: ['kon-mis-gw-kurzzeichen', 'kon-mis-gw-graphit', 'kon-mis-gw-temper'],
  generate(level, rng, ref, focus) {
    const d = randomDesignation(rng)
    const letter = letterStep(rng, d, focus)
    const numbers = numberSteps(rng, d, focus)
    const steps = level === 1 ? [letter, numbers[0]] : [letter, ...numbers, compareStep(rng, d, focus)]
    if (!hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `Kurzzeichen lesen: ${d.text}`,
        steps,
        cards: ['kon-kurzzeichen'],
        resultQuestion: `${d.text}:`,
        resultText: `${graphiteName(d)}, Zugfestigkeit mindestens ${mpa(d.strength)}${d.strain === null ? '' : `, Bruchdehnung mindestens $${d.strain}\\,\\%$`}`,
        resultFigure: `kon-gefuege:${d.graphite === 'L' ? 'lamellen' : 'kugeln'},0`,
      },
      form: `kurzzeichen:${level}:${d.text}:${steps.at(-1)!.id}`,
      substance: `kurz-${d.text}`,
    }
  },
}
const graphiteName = (d: Designation) => (d.graphite === 'L' ? 'Gusseisen mit Lamellengraphit' : 'Gusseisen mit Kugelgraphit')

function letterStep(rng: Rng, d: Designation, focus?: string): GuidedStep {
  const wrong: KonWrong[] = [
    { content: d.graphite === 'L' ? 'Gusseisen mit Kugelgraphit' : 'Gusseisen mit Lamellengraphit', mis: 'kon-mis-gw-graphit', why: ex('Der Buchstabe nach GJ ist der Anfang eines Fremdworts für die Gestalt des Graphits: blättchenförmig oder kugelförmig. Welcher steht hier?', 'Der Buchstabe nach GJ kürzt die Gestalt des Graphits ab.') },
    { content: 'Temperguss', mis: 'kon-mis-gw-temper', why: ex('Temperguss hat den Buchstaben M. Sieh dir den dritten Buchstaben nach „EN-“ noch einmal an.', 'Temperguss hat den Buchstaben M.') },
    { content: 'Stahlguss', mis: 'kon-mis-gw-kurzzeichen', why: ex('GJ steht immer für Gusseisen. Stahlguss erkennt man an einem G vor der Stahlsorte.', 'GJ steht für Gusseisen.') },
  ]
  return {
    id: 'buchstabe',
    title: 'Buchstaben',
    question: `Welcher Werkstoff ist ${d.text}?`,
    choices: konChoices(rng, { content: graphiteName(d) }, wrong, focus),
    hint: 'GJ steht für Gusseisen. Der Buchstabe danach nennt die Gestalt des Graphits.',
    explanation: ex(`GJ steht für Gusseisen, ${d.graphite === 'L' ? 'L für lamellar: Der Graphit liegt in dünnen Blättchen' : 'S für sphärisch: Der Graphit liegt in Kugeln'} im Eisen.`, d.graphite === 'L' ? 'GJ: Gusseisen, L: Lamellen.' : 'GJ: Gusseisen, S: Kugeln.'),
    cards: ['kon-kurzzeichen'],
  }
}

function numberSteps(rng: Rng, d: Designation, focus?: string): GuidedStep[] {
  const step = (id: string, value: number, correct: string, wrong: readonly KonWrong[], explanation: Explanation): GuidedStep => ({
    id,
    title: 'Zahlen',
    question: `Was sagt die Zahl $${value}$ in ${d.text}?`,
    choices: konChoices(rng, { content: correct }, wrong, focus),
    hint: 'Die Zahlen stammen aus dem Zugversuch.',
    explanation,
    cards: ['kon-kurzzeichen'],
  })
  const first = step(
    'festigkeit',
    d.strength,
    `Zugfestigkeit: mindestens ${mpa(d.strength)}`,
    [
      { content: `Gießtemperatur: $${d.strength}\\,°\\text{C}$`, mis: 'kon-mis-gw-kurzzeichen', why: ex('Gusseisen schmilzt erst bei etwa 1150 °C. Mit dieser Temperatur könnte man es gar nicht gießen.', 'Gusseisen schmilzt erst bei etwa 1150 °C.') },
      { content: `Bruchdehnung: mindestens $${d.strength}\\,\\%$`, mis: 'kon-mis-gw-kurzzeichen', why: ex('Dann ließe sich das Gusseisen auf ein Vielfaches seiner Länge ziehen wie Gummi. Das kann es nicht.', 'So weit dehnt sich kein Gusseisen.') },
      { content: `Kohlenstoff: $${(d.strength / 100).toString().replace('.', '{,}')}\\,\\%$`, mis: 'kon-mis-gw-kurzzeichen', why: ex('Den Kohlenstoff nennen Kurzzeichen mancher Stähle. Bei Gusseisen stehen hier Kennwerte aus dem Zugversuch.', 'Den Kohlenstoff nennen nur Kurzzeichen mancher Stähle.') },
    ],
    ex(`Die erste Zahl ist die Zugfestigkeit, die mindestens erreicht wird: ${mpa(d.strength)}.`, 'Erste Zahl: Zugfestigkeit.'),
  )
  if (d.strain === null) return [first]
  return [
    first,
    step(
      'dehnung',
      d.strain,
      `Bruchdehnung: mindestens $${d.strain}\\,\\%$`,
      [
        { content: `Schwindung: $${d.strain}\\,\\%$`, mis: 'kon-mis-gw-kurzzeichen', why: ex('So stark schrumpft kein Gusseisen, es sind nur rund 1 %. Die Zahl sagt, wie weit sich eine Probe ziehen lässt.', 'Gusseisen schrumpft nur um rund 1 %.') },
        { content: `Wanddicke: mindestens $${d.strain}\\,\\text{mm}$`, mis: 'kon-mis-gw-kurzzeichen', why: ex('Die Wanddicke steht auf der Zeichnung. Das Kurzzeichen beschreibt nur den Werkstoff.', 'Die Wanddicke steht auf der Zeichnung.') },
        { content: `Anteil des Graphits: $${d.strain}\\,\\%$`, mis: 'kon-mis-gw-kurzzeichen', why: ex('Über den Graphit sagt schon der Buchstabe etwas. Die Zahlen kommen aus dem Zugversuch.', 'Die Zahlen kommen aus dem Zugversuch.') },
      ],
      ex(`Die zweite Zahl ist die Bruchdehnung: Eine Probe lässt sich um mindestens $${d.strain}\\,\\%$ ziehen, bevor sie reißt.`, 'Zweite Zahl: Bruchdehnung.'),
    ),
  ]
}

function compareStep(rng: Rng, d: Designation, focus?: string): GuidedStep {
  const lamellar = d.graphite === 'L'
  return {
    id: 'warum-zahl',
    title: 'Eine oder zwei Zahlen?',
    question: lamellar ? 'Bei Kugelgraphit steht noch eine zweite Zahl. Warum hier nicht?' : 'Bei Lamellengraphit steht nur eine Zahl. Warum hier zwei?',
    choices: konChoices(
      rng,
      { content: lamellar ? 'Es bricht fast ohne sich zu dehnen' : 'Es dehnt sich messbar, bevor es bricht' },
      [
        { content: lamellar ? 'Es hat gar keine Zugfestigkeit' : 'Es hat zwei verschiedene Zugfestigkeiten', mis: 'kon-mis-gw-kurzzeichen', why: ex('Die erste Zahl ist die Zugfestigkeit, und davon gibt es genau eine. Die Frage ist, was die zweite beschreibt.', 'Zugfestigkeit gibt es genau eine.') },
        { content: lamellar ? 'Bei Lamellen kennt man den Graphit nicht' : 'Die zweite Zahl zählt die Kugeln', mis: 'kon-mis-gw-kurzzeichen', why: ex('Die Gestalt des Graphits steht schon im Buchstaben. Die Zahlen beschreiben, was die Probe beim Ziehen aushält.', 'Den Graphit beschreibt schon der Buchstabe.') },
        { content: lamellar ? 'Es wird nach dem Gießen nicht geglüht' : 'Es wird nach dem Gießen zweimal geglüht', mis: 'kon-mis-gw-temper', why: lamellar ? ex('Das stimmt meist, erklärt aber die fehlende Zahl nicht. Die Zahlen beschreiben das Verhalten im Zugversuch.', 'Das erklärt die fehlende Zahl nicht.') : ex('Kugelgraphit entsteht schon beim Gießen, nicht erst beim Glühen. Die Zahlen beschreiben das Verhalten im Zugversuch.', 'Kugelgraphit entsteht schon beim Gießen.') },
      ],
      focus,
    ),
    hint: 'Welcher Graphit kerbt das Eisen stark, welcher kaum?',
    explanation: ex('Lamellen wirken wie Kerben: Das Eisen bricht fast ohne Dehnung, eine Zahl dafür lohnt sich nicht. Kugeln kerben kaum, deshalb dehnt es sich vor dem Bruch, und das steht als zweite Zahl im Kurzzeichen.', 'Lamellen: kaum Dehnung. Kugeln: messbare Dehnung.'),
    cards: ['kon-kurzzeichen', 'kon-graphit'],
  }
}

// ---------------------------------------------------------------- Werkstoff wählen

const needText = (c: MetalCase) => c.needs.map((n) => NEEDS[n].text)
const joinNeeds = (parts: readonly string[]) => (parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`)

function chooseMetal(rng: Rng, c: MetalCase, focus?: string): GuidedStep {
  const out = CAST_METALS.filter((m) => m.id !== c.best && !c.skip?.includes(m.id))
  const iron = castMetal(c.best).ferrous
  const wrong = rng
    .shuffle(out)
    .sort((x, y) => Number(y.ferrous === iron) - Number(x.ferrous === iron))
    .map((m): KonWrong => {
      const reasons = needsAgainst(m, c)
      const r = reasons.find((x) => x.mis === focus) ?? reasons[0]
      return { content: m.name, mis: r.mis, why: ex(`${r.fail}. ${r.why}`, `${r.fail}.`) }
    })
  // ein Werkstoff der anderen Gruppe (Eisen, Nichteisen) ist immer dabei
  const near = wrong.filter((w) => CAST_METALS.find((m) => m.name === w.content)!.ferrous === iron)
  const far = wrong.filter((w) => !near.includes(w))
  return {
    id: 'werkstoff',
    title: 'Werkstoff wählen',
    question: 'Welcher Gusswerkstoff passt am besten?',
    choices: konChoices(rng, { content: castMetal(c.best).name }, near.length > 0 && far.length > 0 ? [...near.slice(0, 2), far[0], ...near.slice(2), ...far.slice(1)] : wrong, focus),
    hint: 'Prüfe jede Anforderung einzeln: Welche Werkstoffe scheiden aus?',
    explanation: ex(`${c.because} ${castMetal(c.best).why}`, c.because),
    cards: ['kon-gusswahl'],
  }
}

function whyNot(rng: Rng, c: MetalCase, m: CastMetal, focus?: string): GuidedStep | null {
  const against = needsAgainst(m, c)
  if (against.length === 0) return null
  const right = against[0]
  const wrong = rng.shuffle((Object.keys(NEEDS) as NeedId[]).map((id) => NEEDS[id]).filter((n) => n.ok(m))).map((n): KonWrong => ({ content: n.fail, mis: n.mis, why: ex(`Das trifft auf ${m.name} nicht zu. Geh die Anforderungen oben einzeln durch: Welche davon erfüllt er nicht?`, `Das trifft auf ${m.name} nicht zu.`) }))
  if (wrong.length < 3) {
    for (const n of rng.shuffle((Object.keys(NEEDS) as NeedId[]).map((id) => NEEDS[id]).filter((x) => !x.ok(m) && !c.needs.includes(x.id)))) wrong.push({ content: n.fail, mis: n.mis, why: ex('Das mag stimmen, ist hier aber nicht verlangt. Geh die Anforderungen oben einzeln durch.', 'Das ist hier nicht verlangt.') })
  }
  return {
    id: `warum-nicht-${m.id}`,
    title: 'Warum nicht?',
    question: `Warum scheidet der Werkstoff ${m.name} hier aus?`,
    choices: konChoices(rng, { content: right.fail }, wrong, focus),
    hint: 'Vergleiche den Werkstoff mit dem, was das Teil können muss.',
    explanation: ex(`${right.fail}. ${right.why}`, `${right.fail}.`),
    cards: ['kon-gusswahl'],
  }
}

const wahl: KonGenerator = {
  kind: 'werkstoff-wahl',
  part: 'werkstoffe',
  weights: { 1: 1, 2: 2, 3: 2.5 },
  errors: ['kon-mis-gw-kugel-daempft', 'kon-mis-gw-lamelle-zaeh', 'kon-mis-gw-gewicht', 'kon-mis-gw-gusseisen-schweissen', 'kon-mis-gw-alu-heiss', 'kon-mis-gw-stahl-giesst-gut', 'kon-mis-gw-stahl-billig'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(METAL_CASES)
    const first = chooseMetal(rng, c, focus)
    const shown = first.choices.filter((x) => !x.correct).map((x) => CAST_METALS.find((m) => m.name === x.content)!)
    const hidden = CAST_METALS.filter((m) => m.id !== c.best && !c.skip?.includes(m.id) && !shown.includes(m))
    const steps: GuidedStep[] = [first]
    if (level > 1) {
      const pool = rng.shuffle(level === 2 ? shown : [...hidden, ...rng.shuffle(shown)])
      for (const m of pool) {
        if (steps.length === level) break
        const step = whyNot(rng, c, m, focus)
        if (step && step.choices.length === 4) steps.push(step)
      }
      if (steps.length < level) return null
    }
    if (steps.some((s) => s.choices.length < 4) || !hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Gusswerkstoff wählen',
        situation: `${c.part}: Das Teil ${joinNeeds(needText(c))}.`,
        steps,
        cards: ['kon-gusswahl'],
        resultQuestion: 'Der passende Werkstoff:',
        resultText: `${castMetal(c.best).name}. ${c.because}`,
      },
      form: `werkstoff-wahl:${level}:${c.id}:${level === 1 ? shown.map((m) => m.id).sort().join('-') : steps.slice(1).map((s) => s.id.replace('warum-nicht-', '')).join('-')}`,
      substance: `wahl-${c.id}`,
    }
  },
}

export const WERKSTOFF_GENERATORS: readonly KonGenerator[] = [einteilen, graphit, kurzzeichen, wahl]
