import type { GuidedStep, OrderStepTrap } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level } from '../../tasks/taskNumber.ts'
import { SAND_STEPS, type SandStep, WORKPIECES, type Workpiece, sandFigureId, sandFlowId, sandStep } from '../sandCasting.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, subset, swapTrap } from './shared.ts'

// Sandguss von Hand in elf Bildern (M15 Schritt 1a; Frageart der Klausur: Bilder in die richtige Reihenfolge bringen):
// - sandbilder: Bilder ordnen. Grundlagen fünf Bilder mit Unterschrift, Vertiefung sieben ohne, Klausurniveau alle elf ohne und
//   danach eine Warum-Frage zum Ablauf
// - naechstes: ein Bild, „Was kommt als Nächstes?“ (Grundlagen als Text, Vertiefung als Bilder)
// Der Kern entsteht vorab: Wann genau, ist sonst nicht eindeutig (er könnte neben dem Formen entstehen). Deshalb sagt es die
// Aufgabe, sobald sein Bild dabei ist.

const KARTE = ['kon-sandguss']
export const KERN_NOTE = 'Der Kern wird hier gleich nach dem Bereitlegen gebaut, noch vor dem Formen.'

// typische Vertauschungen; before steht im Ablauf nach after
const SWAPS: readonly (readonly [before: number, after: number, mis: string])[] = [
  [9, 8, 'kon-mis-kern-vor-ziehen'],
  [10, 6, 'kon-mis-einguss-spaet'],
  [6, 5, 'kon-mis-verdichten-spaet'],
  [11, 8, 'kon-mis-modell-bleibt'],
]

const stepId = (n: number) => `schritt-${n}`

export function pictureOrderStep(rng: Rng, w: Workpiece, steps: readonly SandStep[], captions: boolean, focus?: string): GuidedStep {
  const ids = steps.map((s) => stepId(s.n))
  let start = rng.shuffle(ids)
  while (start.join() === ids.join()) start = rng.shuffle(ids)
  const has = (n: number) => ids.includes(stepId(n))
  const swaps = SWAPS.filter(([b, a]) => has(b) && has(a)).map(([b, a, mis]) => swapTrap(stepId(b), stepId(a), mis))
  // andere Vertauschungen: benachbarte Bilder ohne eigenen Denkfehler, gemeinsam „Ablauf vertauscht“, nur wenn sonst nichts passt
  const traps: OrderStepTrap[] = [{ ...swapTrap(ids[0], ids[1], 'kon-mis-ablauf'), kind: 'reversed' }, ...swaps.filter((t) => !focus || t.errorRuleId === focus), ...swaps.filter((t) => focus && t.errorRuleId !== focus)]
  return {
    id: 'sandbilder',
    title: 'Bilder ordnen',
    question: 'In welcher Reihenfolge entsteht das Gussteil? Tippe die Bilder der Reihe nach an.',
    choices: [],
    order: {
      items: steps.map((s) => ({ id: stepId(s.n), content: s.text, figure: sandFigureId(w, s.n), seen: s.seen })),
      start,
      first: 'zuerst',
      last: 'zuletzt',
      traps,
      ...(captions ? { captions: true } : {}),
    },
    hint: 'Frag bei jedem Bild: Ist das Modell noch im Sand? Ist der Kern schon in der Form? Sind die Kästen offen?',
    explanation: {
      detailed: steps.map((s, i) => `${i + 1}. ${s.text}: ${s.why}`).join('\n'),
      short: 'Erst Modell und Sand, Hälfte für Hälfte. Dann Modell heraus, Kern hinein, schließen, gießen.',
    },
    cards: KARTE,
  }
}

// ---------------------------------------------------------------- Warum-Fragen zum Ablauf

type Why = { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly explanation: Explanation; readonly hint: string }

const WHYS: readonly Why[] = [
  {
    id: 'kern',
    question: 'Warum kommt der Kern erst in die Form, wenn das Modell draußen ist?',
    correct: 'Weil er dort liegt, wo vorher das Modell war',
    wrong: [
      { content: 'Weil er erst im Hohlraum hart wird', mis: 'kon-mis-kaltharz-gas', why: ex('Einen weichen Kern könnte man gar nicht einlegen. Er härtet vorher im Kernkasten.', 'Der Kern härtet vorher im Kernkasten.') },
      { content: 'Weil das Modell sonst am Kern festklebt und mit vergossen wird', mis: 'kon-mis-modell-bleibt' },
      { content: 'Weil der Kern die Außenseite glatt streicht', mis: 'kon-mis-kern-aussen' },
    ],
    explanation: ex('Kern und Modell brauchen denselben Platz. Der Kern liegt in den Vertiefungen (Kernmarken), die das Modell im Sand hinterlassen hat.', 'Erst Platz schaffen, dann einlegen.'),
    hint: 'Schau, welcher Platz im Sand frei wird, wenn man das Modell zieht.',
  },
  {
    id: 'einguss',
    question: 'Warum stehen die Teile für Einguss und Speiser schon da, bevor der zweite Kasten gefüllt wird?',
    correct: 'Weil der Sand um sie herum verdichtet werden muss',
    wrong: [
      { content: 'Weil sie das Modell beim Verdichten festhalten', mis: 'kon-mis-teil-verwechselt', why: ex('Das Modell liegt fest auf der Teilung. Die Stäbe berühren es kaum und tragen nichts.', 'Die Stäbe halten nichts fest.') },
      { content: 'Weil sie in der Form bleiben und mitgegossen werden', mis: 'kon-mis-modell-bleibt', why: ex('Auch diese Teile zieht man heraus, bevor gegossen wird. Übrig bleiben Öffnungen im Sand.', 'Auch sie werden vor dem Gießen gezogen.') },
      { content: 'Das ist Zufall, man könnte sie auch nach dem Schließen einbauen', mis: 'kon-mis-einguss-spaet' },
    ],
    explanation: ex('Jede Öffnung im Sand entsteht gleich: etwas aufstellen, Sand darum verdichten, wieder herausziehen. Nachträglich gegrabene Löcher wären rau, und loser Sand fiele in den Hohlraum.', 'Aufstellen, verdichten, ziehen: So entstehen saubere Kanäle.'),
    hint: 'Wie entsteht der Hohlraum für das Gussteil? Bei den Kanälen geht es genauso.',
  },
  {
    id: 'verdichten',
    question: 'Warum verdichtet man den ersten Kasten, bevor man ihn wendet?',
    correct: 'Weil loser Sand beim Wenden herausfiele',
    wrong: [
      { content: 'Weil der Kern schon darin steckt und sonst verrutscht', mis: 'kon-mis-kern-vor-ziehen' },
      { content: 'Weil sich das Modell nur in weichem Sand drehen lässt', mis: 'kon-mis-modell-bleibt', why: ex('Gedreht wird der ganze Kasten samt Modell. Das geht nur, wenn der Sand beides fest hält.', 'Der Kasten wird samt Modell gedreht.') },
      { content: 'Es ist nicht nötig, verdichtet wird am Schluss alles auf einmal', mis: 'kon-mis-verdichten-spaet', why: ex('Später steht der zweite Kasten auf dem ersten. An dessen Sand kommt man dann nicht mehr heran.', 'Später kommt man an diesen Sand nicht mehr heran.') },
    ],
    explanation: ex('Der Kasten hat keinen Boden. Nur verdichteter Sand hält sich selbst und das Modell, wenn man ihn umdreht und die zweite Hälfte darauf aufbaut.', 'Verdichteter Sand trägt sich selbst.'),
    hint: 'Der Formkasten ist nur ein Rahmen ohne Boden.',
  },
  {
    id: 'modell',
    question: 'Warum zieht man das Modell heraus, bevor man die Form schließt?',
    correct: 'Weil die Schmelze seinen Platz braucht',
    wrong: [
      { content: 'Weil es aus Schaumstoff besteht und sonst in der Schmelze vergast', mis: 'kon-mis-schaum-ziehen', why: ex('Ein Modell aus Schaumstoff ließe man gerade absichtlich in der Form. Hier ist es ein festes Modell, das man wieder verwendet.', 'Hier ist das Modell fest und nicht aus Schaumstoff.') },
      { content: 'Weil man es für den Kern als Kernkasten braucht', mis: 'kon-mis-form-modell', why: ex('Der Kern entsteht in einem eigenen Kernkasten und ist längst fertig.', 'Der Kern hat einen eigenen Kasten.') },
      { content: 'Man muss es nicht ziehen, die Schmelze fließt darum herum', mis: 'kon-mis-modell-bleibt', why: ex('Überlege, was am Ende dort sein soll, wo jetzt das Modell steckt.', 'Was soll am Ende dort sein, wo jetzt das Modell steckt?') },
    ],
    explanation: ex('Das Modell hat dem Sand die Gestalt gegeben. Jetzt muss es Platz machen: Aus dem Hohlraum wird das Gussteil. Das Modell selbst bleibt heil und dient für die nächste Form.', 'Der Hohlraum muss leer sein.'),
    hint: 'Was soll am Ende dort sein, wo jetzt das Modell steckt?',
  },
  {
    id: 'offen',
    question: 'Warum bleiben Einguss und Speiser oben offen, wenn die Form geschlossen ist?',
    correct: 'Durch den einen läuft Schmelze hinein, durch den anderen entweicht auch die Luft',
    wrong: [
      { content: 'Damit man den Kern nach dem Gießen herausziehen kann', mis: 'kon-mis-kernmarke', why: ex('Der Kern steckt fest im Gussteil. Man zerbröselt ihn, nachdem die Form zerschlagen ist.', 'Der Kern kommt erst nach dem Zerschlagen der Form heraus.') },
      { content: 'Damit der Speiser schneller fest wird als das Gussteil', mis: 'kon-mis-speiser-zuerst' },
      { content: 'Damit man durch beide abwechselnd Schmelze eingießen kann, bis alles voll ist', mis: 'kon-mis-speiser-einguss' },
    ],
    explanation: ex('Die Schmelze kommt durch den Einguss. Steigt sie im Speiser hoch, sieht man, dass die Form voll ist, und die verdrängte Luft kann hinaus. Danach liefert der Speiser Schmelze nach, während das Teil erstarrt.', 'Einguss füllt, der Speiser lässt Luft hinaus und liefert nach.'),
    hint: 'In der leeren Form ist noch etwas, das hinausmuss.',
  },
]

function whyStep(rng: Rng, focus?: string): { step: GuidedStep; id: string } {
  const focused = focus ? WHYS.filter((w) => w.wrong.some((x) => x.mis === focus)) : []
  const why = rng.pick(focused.length > 0 ? focused : WHYS)
  return {
    id: why.id,
    step: { id: `warum-${why.id}`, title: 'Warum so?', question: why.question, choices: konChoices(rng, { content: why.correct }, why.wrong, focus), hint: why.hint, explanation: why.explanation, cards: ['kon-sandguss', 'kon-einguss'] },
  }
}

const COUNT: Partial<Readonly<Record<Level, number>>> = { 1: 5, 2: 7, 3: 11 }

const sandbilder: KonGenerator = {
  kind: 'sandbilder',
  part: 'verloreneform',
  weights: { 1: 3, 2: 2, 3: 2 },
  errors: ['kon-mis-kern-vor-ziehen', 'kon-mis-einguss-spaet', 'kon-mis-verdichten-spaet', 'kon-mis-modell-bleibt', 'kon-mis-ablauf'],
  generate(level, rng, ref, focus) {
    const w = rng.pick(WORKPIECES)
    const steps = subset(rng, SAND_STEPS, COUNT[level]!)
    // beim gezielten Üben müssen beide Bilder der Verwechslung dabei sein
    const wanted = SWAPS.find(([, , mis]) => mis === focus)
    if (wanted && !(steps.some((s) => s.n === wanted[0]) && steps.some((s) => s.n === wanted[1]))) return null
    const order = pictureOrderStep(rng, w, steps, level === 1, focus)
    const why = level === 3 ? whyStep(rng, focus) : null
    return {
      task: {
        ref,
        instruction: `Sandguss von Hand: ${w.name}`,
        ...(steps.some((s) => s.n === 2) ? { note: KERN_NOTE } : {}),
        steps: why ? [order, why.step] : [order],
        cards: KARTE,
        resultQuestion: 'So entsteht das Gussteil:',
        resultText: steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n'),
        resultFigure: sandFlowId(w),
      },
      form: `sandbilder:${level}:${w.id}:${why ? why.id : steps.map((s) => s.n).join('-')}`,
      substance: w.id,
    }
  },
}

// ---------------------------------------------------------------- Was kommt als Nächstes?

// Denkfehler, wenn man nach dem Bild n den Schritt m für den nächsten hält; null: kein eigener, dann „Ablauf vertauscht“
function nextMixup(next: number, m: number): string {
  if (m === 9 && next <= 8) return 'kon-mis-kern-vor-ziehen'
  if (m === 11 && next <= 8) return 'kon-mis-modell-bleibt'
  if (m === 10 && next <= 6) return 'kon-mis-einguss-spaet'
  if (m === 6 && next === 5) return 'kon-mis-verdichten-spaet'
  if (m === 8 && next === 5) return 'kon-mis-verdichten-spaet'
  return 'kon-mis-ablauf'
}

// Erklärung zu „Ablauf vertauscht“: schon erledigt oder zu früh
const nextWhy = (next: number, m: number): Explanation | undefined =>
  nextMixup(next, m) !== 'kon-mis-ablauf'
    ? undefined
    : m < next
      ? ex('Dieser Schritt ist im Bild schon erledigt. Suche nach etwas, das noch fehlt.', 'Dieser Schritt ist schon erledigt.')
      : ex('Dafür ist es noch zu früh: Dieser Schritt setzt etwas voraus, das im Bild noch nicht getan ist.', 'Dafür fehlt vorher noch ein Schritt.')

const naechstes: KonGenerator = {
  kind: 'naechstes',
  part: 'verloreneform',
  weights: { 1: 2, 2: 2 },
  errors: ['kon-mis-kern-vor-ziehen', 'kon-mis-einguss-spaet', 'kon-mis-verdichten-spaet', 'kon-mis-modell-bleibt', 'kon-mis-ablauf'],
  generate(level, rng, ref, focus) {
    const w = rng.pick(WORKPIECES)
    // ab Bild 3: Davor stehen Bereitlegen und Kern, deren Platz nicht zwingend ist
    const n = rng.int(3, 10)
    const next = sandStep(n + 1)
    const pictures = level === 2
    const others = rng.shuffle(SAND_STEPS.filter((s) => s.n !== n && s.n !== next.n && s.n >= 3))
    const typical = others.filter((s) => nextMixup(next.n, s.n) !== 'kon-mis-ablauf')
    const wrong = [...typical.slice(0, 2), ...others.filter((s) => !typical.includes(s)), ...typical.slice(2)].map((s): KonWrong => {
      const why = nextWhy(next.n, s.n)
      return { content: pictures ? s.seen : s.text, mis: nextMixup(next.n, s.n), ...(why ? { why } : {}), ...(pictures ? { figure: sandFigureId(w, s.n) } : {}) }
    })
    if (focus && !wrong.some((x) => x.mis === focus)) return null
    return {
      task: {
        ref,
        instruction: `Sandguss von Hand: ${w.name}`,
        steps: [
          {
            id: 'naechstes',
            title: pictures ? 'Das nächste Bild' : 'Der nächste Schritt',
            question: pictures ? 'Welches Bild kommt als Nächstes?' : 'Was kommt als Nächstes?',
            choices: konChoices(rng, { content: pictures ? next.seen : next.text, ...(pictures ? { figure: sandFigureId(w, next.n) } : {}) }, wrong, focus),
            hint: 'Schau genau hin: Wo ist das Modell, wo der Kern, wie voll sind die Kästen?',
            explanation: ex(`Das Bild zeigt: ${sandStep(n).text}. Danach folgt: ${next.text}. ${next.why}`, `Danach folgt: ${next.text}.`),
            cards: KARTE,
            figure: sandFigureId(w, n),
          },
        ],
        cards: KARTE,
        resultQuestion: `Nach „${sandStep(n).text}“ kommt:`,
        resultText: next.text,
        resultFigure: sandFlowId(w),
      },
      form: `naechstes:${level}:${w.id}:${n}`,
      substance: w.id,
    }
  },
}

export const SANDGUSS_GENERATORS: readonly KonGenerator[] = [sandbilder, naechstes]
