import type { GuidedStep, MatchRow, OrderStepTrap } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { beamId, beamPlayId, beamSeen } from '../weldFigures.ts'
import { BEAMS, type Beam, type Bow, EFFECTS, type Effect, MEASURES, type Measure, STAGES, type Seam, type WeldSide, coldBow, hotBow } from '../welding.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap, swapTrap } from './shared.ts'
import { showsFocus } from './kostenShared.ts'

// Verzug beim Schweißen (M15 Schritt 6; Frageart der Prüfungen: Zustände zeichnen und begründen):
// - verzug-bilder: vier Bilder ordnen, dann erklären
// - verzug-naechstes: heiß oder kalt, wie sieht der Träger aus?
// - verzug-endform: Endgestalt aus der Lage der Naht und zurück, dann abhelfen
// - verzug-massnahme: Maßnahmen einteilen (weniger, mehr, ändert nichts)

const PART = 'verzug'
const CARD = 'kon-verzug-ablauf'
const LESS = 'kon-verzug-verringern'
const SIDE_NAME: Readonly<Record<WeldSide, string>> = { oben: 'Oberseite', unten: 'Unterseite' }
const sides: readonly WeldSide[] = ['oben', 'unten']
const caseOf = (rng: Rng) => ({ beam: rng.pick(BEAMS), side: rng.pick(sides) })

// Warum-Fragen zum Ablauf; dieselben in der Klausur
type Why = { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: GuidedStep['explanation'] }
export const DISTORTION_WHYS: readonly Why[] = [
  {
    id: 'heiss',
    question: 'Warum wölbt sich die Nahtseite gleich nach dem Schweißen nach außen?',
    correct: 'Weil sie heiß ist und sich ausgedehnt hat',
    wrong: [
      { content: 'Weil das Schweißgut sie mit seinem Gewicht verbiegt', mis: 'kon-mis-sn-richtung', why: ex('Das Schweißgut wiegt dafür viel zu wenig. Überlege, was Wärme mit Stahl macht.', 'Überlege, was Wärme mit Stahl macht.') },
      { content: 'Weil sie sich beim Erwärmen zusammengezogen hat', mis: 'kon-mis-sn-richtung' },
      { content: 'Weil der Schweißer den Brenner zu fest aufdrückt', mis: 'kon-mis-sn-sorgfalt', why: ex('Der Brenner berührt das Teil gar nicht. Überlege, was Wärme mit Stahl macht.', 'Der Brenner berührt das Teil gar nicht.') },
    ],
    hint: 'Welche Seite ist in diesem Augenblick wärmer?',
    explanation: ex('Warmer Stahl braucht mehr Platz. Die Nahtseite ist länger als die kalte Gegenseite, also biegt sich das Teil so, dass die längere Seite außen liegt.', 'Die heiße Seite ist länger und liegt deshalb außen.'),
  },
  {
    id: 'kalt',
    question: 'Warum bleibt das Teil nach dem Abkühlen krumm und wird nicht wieder gerade?',
    correct: 'Weil die Nahtseite am Ende kürzer ist als vorher',
    wrong: [
      { content: 'Weil die Naht innen noch lange flüssig bleibt', mis: 'kon-mis-sn-zurueck', why: ex('Kalt ist die Naht ganz fest. Überlege, was mit dem heißen Bereich passiert ist, als er sich ausdehnen wollte und nicht konnte.', 'Kalt ist die Naht ganz fest.') },
      { content: 'Weil sich kaltes Metall wieder ausdehnt', mis: 'kon-mis-sn-richtung', why: ex('Kaltes Metall braucht weniger Platz, nicht mehr.', 'Kaltes Metall braucht weniger Platz.') },
      { content: 'Weil die Gegenseite beim Schweißen geschmolzen ist', mis: 'kon-mis-sn-zurueck', why: ex('Auf der Gegenseite wurde gar nicht geschweißt. Was ist auf der Nahtseite anders als vor dem Schweißen?', 'Auf der Gegenseite wurde gar nicht geschweißt.') },
    ],
    hint: 'Der heiße Bereich wurde beim Ausdehnen vom kalten Rest behindert und dabei gestaucht.',
    explanation: ex('Die heiße Zone kann sich nicht frei ausdehnen, der kalte Rest hält dagegen. Sie wird gestaucht, solange sie weich ist. Kalt fehlt ihr dann Länge, und auch das erstarrte Schweißgut hat sich zusammengezogen.', 'Die heiße Zone wurde gestaucht. Kalt fehlt ihr Länge.'),
  },
  {
    id: 'mitte',
    question: 'Warum ist das Teil beim Abkühlen für einen Augenblick gerade?',
    correct: 'Weil dann beide Seiten gerade gleich lang sind',
    wrong: [
      { content: 'Weil die Naht dort noch nicht fest geworden ist', mis: 'kon-mis-sn-ablauf', why: ex('Fest ist die Naht schon kurz nach dem Schweißen. Vergleiche die beiden Seiten des Teils miteinander.', 'Vergleiche die beiden Seiten des Teils miteinander.') },
      { content: 'Weil der Verzug damit endgültig verschwunden ist', mis: 'kon-mis-sn-zurueck', why: ex('Das Teil ist noch warm und kühlt weiter ab. Danach geht es also weiter.', 'Das Teil ist noch warm, es geht also weiter.') },
      { content: 'Weil in diesem Augenblick keine Seite warm ist', mis: 'kon-mis-sn-ablauf', why: ex('Die Nahtseite ist hier noch deutlich warm. Vergleiche die beiden Seiten des Teils miteinander.', 'Die Nahtseite ist hier noch warm.') },
    ],
    hint: 'Erst ist die Nahtseite zu lang, am Ende ist sie zu kurz. Was liegt dazwischen?',
    explanation: ex('Beim Abkühlen wird die Nahtseite stetig kürzer. Auf dem Weg von „zu lang“ nach „zu kurz“ kommt sie einmal an der Länge der Gegenseite vorbei.', 'Auf dem Weg von „zu lang“ nach „zu kurz“ sind beide einmal gleich lang.'),
  },
]
export const whyStep = (rng: Rng, w: Why, figure?: string, focus?: string): GuidedStep => ({ id: 'verzug-warum', title: 'Warum?', question: w.question, choices: konChoices(rng, { content: w.correct }, w.wrong, focus), hint: w.hint, explanation: w.explanation, cards: [CARD], figure })

// ---------------------------------------------------------------- Bilder ordnen

const stagePicture = (beam: Beam, side: WeldSide, i: number) => {
  const { seam, bow } = STAGES[i].at(side)
  return { figure: beamId(beam.id, seam, bow), seen: beamSeen(beam, seam, bow) }
}

export function stageOrderStep(rng: Rng, beam: Beam, side: WeldSide, captions: boolean, focus?: string): GuidedStep {
  const ids = STAGES.map((s) => s.id)
  let start = rng.shuffle(ids)
  while (start.join() === ids.join()) start = rng.shuffle(ids)
  const swaps: OrderStepTrap[] = [
    swapTrap('kalt', 'heiss', 'kon-mis-sn-richtung'),
    swapTrap('dazwischen', 'heiss', 'kon-mis-sn-ablauf'),
    swapTrap('kalt', 'dazwischen', 'kon-mis-sn-zurueck'),
  ]
  return {
    id: 'verzug-bilder',
    title: 'Bilder ordnen',
    question: 'In welcher Reihenfolge sieht das Teil so aus? Tippe die Bilder der Reihe nach an.',
    choices: [],
    order: {
      items: STAGES.map((s, i) => ({ id: s.id, content: s.text, ...stagePicture(beam, side, i) })),
      start,
      first: 'zuerst',
      last: 'zuletzt',
      traps: [...swaps.filter((t) => t.errorRuleId === focus), ...swaps.filter((t) => t.errorRuleId !== focus), { ...swapTrap('heiss', 'vorher', 'kon-mis-sn-ablauf'), kind: 'reversed' }],
      ...(captions ? { captions: true } : {}),
    },
    hint: 'Frag dich bei jedem Bild, ob die Nahtseite länger oder kürzer ist als die Gegenseite.',
    explanation: { detailed: STAGES.map((s, i) => `${i + 1}. ${s.text}: ${s.why}`).join('\n'), short: 'Gerade, dann Nahtseite außen, kurz gerade, am Ende Nahtseite innen.' },
    cards: [CARD],
  }
}

const pictures: KonGenerator = {
  kind: 'verzug-bilder',
  part: PART,
  weights: { 1: 6, 2: 5, 3: 6 },
  errors: ['kon-mis-sn-richtung', 'kon-mis-sn-ablauf', 'kon-mis-sn-zurueck', 'kon-mis-sn-sorgfalt', 'kon-mis-sn-einseitig', 'kon-mis-sn-sicher', 'kon-mis-sn-kurz', 'kon-mis-sn-haeufen'],
  generate(level, rng, ref, focus) {
    const { beam, side } = caseOf(rng)
    const why = rng.pick(level === 1 ? DISTORTION_WHYS.slice(0, 2) : DISTORTION_WHYS)
    const steps = [stageOrderStep(rng, beam, side, level === 1, focus), whyStep(rng, why, undefined, focus)]
    let extra = ''
    if (level === 3) {
      const m = rng.pick(LESS_MEASURES)
      steps.push(remedyStep(rng, m, focus))
      extra = `:${m.id}`
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Verzug beim Schweißen',
        situation: `Auf der ${SIDE_NAME[side]} wird ${beam.name} der Länge nach geschweißt. Danach kühlt alles ab. Die Bilder zeigen das Teil von der Seite, stark übertrieben.`,
        steps,
        cards: [CARD, LESS],
        resultQuestion: 'So bleibt das Teil am Ende:',
        resultText: 'Die Nahtseite ist hohl: Sie hat sich beim Abkühlen zusammengezogen.',
        resultFigure: beamPlayId(beam.id, side),
      },
      form: `verzug-bilder:${level}:${beam.id}-${side}:${why.id}${extra}`,
      substance: `verzug-bilder-${why.id}`,
    }
  },
}

// ---------------------------------------------------------------- Gestalt heiß und kalt

const BOW_WHY = {
  hot: { gerade: ex('Eine Seite ist gerade sehr heiß, die andere kalt. Kann das Teil dann gerade bleiben?', 'Eine Seite ist heiß, die andere kalt.'), other: ex('Überlege, welche der beiden Seiten jetzt länger ist. Die längere liegt außen am Bogen.', 'Die längere Seite liegt außen am Bogen.') },
  cold: { gerade: ex('Ganz wird der Verzug nicht rückgängig. Was ist mit der Nahtseite passiert, als sie abkühlte?', 'Was ist mit der Nahtseite beim Abkühlen passiert?'), other: ex('So sah das Teil aus, als es noch heiß war. Was macht die Nahtseite, wenn sie abkühlt?', 'So sah das Teil aus, als es noch heiß war.') },
  welle: ex('Eine durchgehende Naht wirkt überall gleich. Das Teil biegt sich deshalb in einem einzigen Bogen.', 'Eine durchgehende Naht wirkt überall gleich.'),
}

export function bowStep(rng: Rng, beam: Beam, side: WeldSide, state: 'hot' | 'cold', focus?: string, question?: string): GuidedStep {
  const right = state === 'hot' ? hotBow(side) : coldBow(side)
  const picture = (bow: Bow) => ({ content: beamSeen(beam, side, bow), figure: beamId(beam.id, side, bow) })
  const wrong: KonWrong[] = [
    { ...picture(state === 'hot' ? coldBow(side) : hotBow(side)), mis: 'kon-mis-sn-richtung', why: BOW_WHY[state].other },
    { ...picture('gerade'), mis: state === 'hot' ? 'kon-mis-sn-ablauf' : 'kon-mis-sn-zurueck', why: BOW_WHY[state].gerade },
    { ...picture('welle'), mis: 'kon-mis-sn-welle', why: BOW_WHY.welle },
  ]
  return {
    id: state === 'hot' ? 'verzug-heiss' : 'verzug-kalt',
    title: state === 'hot' ? 'Gleich nach dem Schweißen' : 'Ganz abgekühlt',
    question: question ?? (state === 'hot' ? 'Wie sieht das Teil aus, wenn die Naht gerade fertig und noch heiß ist?' : 'Wie sieht es aus, wenn alles kalt ist?'),
    choices: konChoices(rng, picture(right), wrong, focus),
    hint: state === 'hot' ? 'Was macht Stahl, wenn er heiß wird? Und welche Seite ist heiß?' : 'Was macht Stahl beim Abkühlen? Und welche Seite hat sich mehr verändert?',
    explanation: state === 'hot' ? ex('Die heiße Nahtseite hat sich ausgedehnt. Sie ist länger und liegt außen am Bogen.', 'Die heiße Nahtseite ist länger und liegt außen.') : ex('Beim Abkühlen zieht sich die Nahtseite zusammen, und zwar weiter, als sie sich vorher ausgedehnt hat. Sie ist jetzt kürzer und liegt innen am Bogen.', 'Die kalte Nahtseite ist kürzer und liegt innen.'),
    cards: [CARD],
  }
}

const next: KonGenerator = {
  kind: 'verzug-naechstes',
  part: PART,
  weights: { 1: 6, 2: 4 },
  errors: ['kon-mis-sn-richtung', 'kon-mis-sn-ablauf', 'kon-mis-sn-zurueck', 'kon-mis-sn-welle', 'kon-mis-sn-sorgfalt'],
  generate(level, rng, ref, focus) {
    const { beam, side } = caseOf(rng)
    const why = rng.pick(DISTORTION_WHYS.slice(0, 2))
    const steps = level === 1 ? [bowStep(rng, beam, side, why.id === 'heiss' ? 'hot' : 'cold', focus, `Wie sieht das Teil aus, wenn ${why.id === 'heiss' ? 'die Naht gerade fertig und noch heiß' : 'es ganz abgekühlt'} ist?`), whyStep(rng, why, undefined, focus)] : [bowStep(rng, beam, side, 'hot', focus), bowStep(rng, beam, side, 'cold', focus), whyStep(rng, why, undefined, focus)]
    if (!showsFocus(steps, focus)) return null
    const state = level === 1 && why.id === 'heiss' ? hotBow(side) : coldBow(side)
    return {
      task: {
        ref,
        instruction: 'Wie verzieht sich das Teil?',
        situation: `Auf der ${SIDE_NAME[side]} bekommt ${beam.name} eine lange Naht. Vorher ist das Teil gerade. Die Bilder übertreiben stark.`,
        steps,
        cards: [CARD],
        resultQuestion: level === 1 && why.id === 'heiss' ? 'Heiß:' : 'Kalt:',
        resultText: level === 1 && why.id === 'heiss' ? 'Die Nahtseite ist länger und liegt außen.' : 'Die Nahtseite ist kürzer und liegt innen.',
        resultFigure: beamId(beam.id, side, state),
      },
      form: `verzug-naechstes:${level}:${beam.id}-${side}:${why.id}`,
      substance: `verzug-${why.id}`,
    }
  },
}

// ---------------------------------------------------------------- Endform und Abhilfe

// an Rohr, Flachstahl oder Träger gibt es keine Kante, die man biegen könnte
const LESS_MEASURES = MEASURES.filter((m) => m.effect === 'weniger' && m.id !== 'biegen')
const MEASURE_MIS: Readonly<Record<string, string>> = { dick: 'kon-mis-sn-sicher', eineseite: 'kon-mis-sn-einseitig', durchzug: 'kon-mis-sn-kurz', doppelt: 'kon-mis-sn-haeufen', toleranz: 'kon-mis-sn-sorgfalt', lack: 'kon-mis-sn-ablauf', messen: 'kon-mis-sn-sorgfalt', duenn: 'kon-mis-sn-dick', kuerzer: 'kon-mis-sn-sicher', symmetrisch: 'kon-mis-sn-einseitig', schritte: 'kon-mis-sn-kurz', biegen: 'kon-mis-sn-kante' }
const measureWhy: Readonly<Record<Effect, GuidedStep['explanation']>> = {
  weniger: ex('Überlege, wie viel Schweißgut und Wärme dabei auf einmal ins Teil kommt und auf welche Seite.', 'Wie viel Wärme kommt auf einmal ins Teil, und auf welche Seite?'),
  mehr: ex('Überlege, was sich nachher zusammenzieht: mehr oder weniger als sonst, auf einer Seite oder auf beiden?', 'Was zieht sich nachher zusammen, und auf welcher Seite?'),
  nichts: ex('Überlege, wann der Verzug entsteht und ob diese Maßnahme daran überhaupt etwas ändert.', 'Wann entsteht der Verzug?'),
}

export function remedyStep(rng: Rng, m: Measure, focus?: string, figure?: string): GuidedStep {
  const wrong = [...rng.shuffle(MEASURES.filter((x) => x.effect === 'mehr')).slice(0, 2), rng.pick(MEASURES.filter((x) => x.effect === 'nichts'))]
  const forced = focus ? MEASURES.filter((x) => x.effect !== 'weniger' && MEASURE_MIS[x.id] === focus) : []
  return {
    id: 'verzug-abhilfe',
    title: 'Abhilfe',
    question: 'Womit verzieht sich ein Schweißteil weniger?',
    choices: konChoices(rng, { content: m.text }, [...forced, ...wrong].map((x): KonWrong => ({ content: x.text, mis: MEASURE_MIS[x.id], why: measureWhy[x.effect] })), focus),
    hint: 'Weniger Schweißgut, weniger Wärme auf einmal, auf beiden Seiten gleich: Eines davon muss zutreffen.',
    explanation: ex(`${m.why}.`, `${m.why}.`),
    cards: [LESS],
    figure,
  }
}

const SEAM_ANSWER: Readonly<Record<'oben' | 'unten' | 'beide' | 'ringsum', string>> = { oben: 'Auf der Oberseite', unten: 'Auf der Unterseite', beide: 'Je eine gleiche auf der Ober- und der Unterseite', ringsum: 'Einmal gleichmäßig um das Teil herum' }

// rückwärts: aus dem kalten Teil auf die Lage der Naht schließen
export function whereStep(rng: Rng, beam: Beam, side: WeldSide, focus?: string): GuidedStep {
  const wrong: KonWrong[] = [
    { content: SEAM_ANSWER[side === 'oben' ? 'unten' : 'oben'], mis: 'kon-mis-sn-richtung', why: ex('Die Naht zieht sich beim Abkühlen zusammen. Welche Seite des gebogenen Teils ist die kürzere?', 'Welche Seite des gebogenen Teils ist die kürzere?') },
    { content: SEAM_ANSWER.beide, mis: 'kon-mis-sn-einseitig', why: ex('Zwei gleiche Nähte auf beiden Seiten ziehen gegeneinander. Wäre das Teil dann so krumm?', 'Zwei gleiche Nähte ziehen gegeneinander.') },
    { content: SEAM_ANSWER.ringsum, mis: 'kon-mis-sn-einseitig', why: ex('Eine Naht ganz herum zieht auf allen Seiten gleich. Wäre das Teil dann so krumm?', 'Eine Naht ganz herum zieht auf allen Seiten gleich.') },
  ]
  return {
    id: 'verzug-woher',
    title: 'Wo war die Naht?',
    question: 'Das Teil war vorher gerade und ist wieder ganz kalt. Wo wurde es geschweißt?',
    choices: konChoices(rng, { content: SEAM_ANSWER[side] }, wrong, focus),
    hint: 'Eine Seite des Bogens ist kürzer als die andere. Was macht eine Naht beim Abkühlen?',
    explanation: ex(`Kalt ist die Nahtseite zu kurz und liegt innen am Bogen. Hier liegt die ${SIDE_NAME[side]} innen, also war die Naht dort.`, `Die ${SIDE_NAME[side]} liegt innen am Bogen, dort war die Naht.`),
    cards: [CARD],
    figure: beamId(beam.id, 'ohne', coldBow(side)),
  }
}

export function bothStep(rng: Rng, beam: Beam, focus?: string): GuidedStep {
  const picture = (seam: Seam, bow: Bow) => ({ content: beamSeen(beam, seam, bow), figure: beamId(beam.id, seam, bow) })
  const why = ex('Beide Nähte ziehen gleich stark, aber auf verschiedenen Seiten. Welche sollte gewinnen?', 'Beide Nähte ziehen gleich stark.')
  return {
    id: 'verzug-beide',
    title: 'Zwei gleiche Nähte',
    question: 'Ein gleiches Teil bekommt oben und unten zugleich je eine gleiche Naht. Wie sieht es kalt aus?',
    choices: konChoices(
      rng,
      picture('beide', 'gerade'),
      [
        { ...picture('beide', 'auf'), mis: 'kon-mis-sn-einseitig', why },
        { ...picture('beide', 'ab'), mis: 'kon-mis-sn-einseitig', why },
        { ...picture('beide', 'welle'), mis: 'kon-mis-sn-welle', why: ex('Eine Welle entsteht so nicht. Überlege, wohin jede der beiden Nähte zieht.', 'Wohin zieht jede der beiden Nähte?') },
      ],
      focus,
    ),
    hint: 'In welche Richtung zieht jede Naht für sich allein?',
    explanation: ex('Beide Seiten ziehen sich gleich stark zusammen. Das Teil wird ein wenig kürzer, bleibt aber gerade.', 'Beide Seiten ziehen gleich stark, das Teil bleibt gerade.'),
    cards: [LESS],
  }
}

const endShape: KonGenerator = {
  kind: 'verzug-endform',
  part: PART,
  weights: { 2: 6, 3: 7 },
  errors: ['kon-mis-sn-richtung', 'kon-mis-sn-einseitig', 'kon-mis-sn-welle', 'kon-mis-sn-sicher', 'kon-mis-sn-kurz', 'kon-mis-sn-haeufen', 'kon-mis-sn-sorgfalt', 'kon-mis-sn-ablauf'],
  generate(level, rng, ref, focus) {
    const { beam, side } = caseOf(rng)
    const m = rng.pick(LESS_MEASURES)
    const steps = [whereStep(rng, beam, side, focus), ...(level === 3 ? [bothStep(rng, beam, focus)] : []), remedyStep(rng, m, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Vom krummen Teil zur Ursache',
        situation: `Im Lager liegt ${beam.name} mit einer langen Schweißnaht. Das Teil ist krumm geworden. Im Bild fehlt die Naht, die Krümmung ist stark übertrieben.`,
        steps,
        cards: [CARD, LESS],
        resultQuestion: 'Ursache und Abhilfe:',
        resultText: `Die Naht liegt auf der ${SIDE_NAME[side]}.\nAbhilfe: ${m.text}. ${m.why}.`,
        resultFigure: beamId(beam.id, side, coldBow(side)),
      },
      form: `verzug-endform:${level}:${beam.id}-${side}:${m.id}`,
      substance: `verzug-endform-${side}`,
    }
  },
}

// ---------------------------------------------------------------- Maßnahmen einteilen

// Teile mit Blechkanten: Dort passt auch „Kante biegen“
const WARPED = ['Gehäuse aus Blech', 'Kästen aus Stahlblech', 'Maschinengestelle', 'Konsolen', 'Schutzhauben', 'Behälter'] as const
const EFFECT_IDS: readonly Effect[] = ['weniger', 'mehr', 'nichts']
export function measureStep(chosen: readonly Measure[]): GuidedStep {
  return {
    id: 'verzug-massnahmen',
    title: 'Maßnahmen einteilen',
    question: 'Was bewirkt jede Maßnahme beim Verzug?',
    choices: [],
    match: {
      rows: chosen.map((m): MatchRow => ({ id: m.id, content: m.text, answer: m.effect, traps: EFFECT_IDS.filter((e) => e !== m.effect).map((e) => rowTrap(e, MEASURE_MIS[m.id], measureWhy[m.effect])) })),
      targets: EFFECT_IDS.map((e) => ({ id: e, content: EFFECTS[e] })),
    },
    hint: 'Verzug entsteht, wenn viel Schweißgut auf einer Seite zugleich heiß wird und sich danach zusammenzieht.',
    explanation: { detailed: chosen.map((m) => `${m.text}: ${m.why}.`).join('\n'), short: chosen.map((m) => `${m.text}: ${EFFECTS[m.effect]}.`).join('\n') },
    cards: [LESS],
  }
}
export function drawMeasures(rng: Rng, count: number): Measure[] {
  const of = (e: Effect) => rng.shuffle(MEASURES.filter((m) => m.effect === e))
  // jede Wirkung kommt vor, sonst fällt die übrige weg
  const [less, more, none] = EFFECT_IDS.map(of)
  return rng.shuffle([less[0], more[0], none[0], ...rng.shuffle([less[1], more[1], less[2], more[2]]).slice(0, count - 3)])
}

const measures: KonGenerator = {
  kind: 'verzug-massnahme',
  part: PART,
  weights: { 1: 5, 2: 5, 3: 5 },
  errors: ['kon-mis-sn-sicher', 'kon-mis-sn-einseitig', 'kon-mis-sn-kurz', 'kon-mis-sn-haeufen', 'kon-mis-sn-sorgfalt', 'kon-mis-sn-ablauf', 'kon-mis-sn-dick', 'kon-mis-sn-kante', 'kon-mis-sn-zurueck', 'kon-mis-sn-richtung'],
  generate(level, rng, ref, focus) {
    const chosen = drawMeasures(rng, level === 1 ? 4 : 5)
    const steps = [measureStep(chosen), ...(level === 3 ? [whyStep(rng, DISTORTION_WHYS[1], undefined, focus)] : [])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Verzug verringern',
        situation: `In einer Werkstatt verziehen sich ${rng.pick(WARPED)} beim Schweißen jedes Mal. Mehrere Vorschläge liegen auf dem Tisch.`,
        steps,
        cards: [LESS],
        resultQuestion: 'Das hilft gegen Verzug:',
        resultText: chosen.filter((m) => m.effect === 'weniger').map((m) => `${m.text}.`).join('\n'),
      },
      form: `verzug-massnahme:${level}:${chosen.map((m) => m.id).sort().join('+')}`,
      substance: `verzug-massnahme-${chosen.find((m) => m.effect === 'weniger')!.id}`,
    }
  },
}

export const SCHWEISS_VERZUG_GENERATORS: readonly KonGenerator[] = [pictures, next, endShape, measures]
export const sideName = (side: WeldSide) => SIDE_NAME[side]
