import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat } from '../../rational.ts'
import { hoursTex, numberTex, percentTex } from '../format.ts'
import { effectStep, occasionMixup } from '../generators/auswahl.ts'
import { type KonWrong, ex, konChoices, rowTrap } from '../generators/shared.ts'
import { cutStep, leadStep, listed, pattern, product, shareStep, sketchStep } from '../generators/wert.ts'
import { GOAL_NAME, type Goal, OCCASIONS, OCCASION_CASES, type ReasonKind, TRADES, type Trade, betterGoals, worseGoals } from '../selection.ts'
import { type ValueChain, chainId, hoursOf, leadTime, randomChain } from '../valueChain.ts'
import { examBuilder, followItem, openItem, positive, rowItems, stepItem, typable } from './shared.ts'

// Klausuraufgabe 1 „Produktion und Verfahrenswahl“ (M15 Schritt 4), 11 Punkte, wie Nr. 1 der Musterprüfung aufgeteilt:
// a) Wert über der Zeit (5): Skizze auf Papier oder als Bild gewählt, Durchlaufzeit, Anteil der Bearbeitung oder Kürzen, Ziel der Planung
// b) Anlässe für ein neues Verfahren (3): nennen oder in Fällen erkennen
// c) Zeit, Kosten und Qualität (3): an einer Maßnahme erklären, ein eigenes Beispiel oder die Wirkung einer Maßnahme
// Die Hauptgruppen nach DIN 8580 kommen dazu, sobald es das Thema gibt (docs/PLAN-M15.md).

export const TASK1_POINTS = 11

const WAY = ['kon-wertlinie', 'kon-durchlaufzeit']

// ---------------------------------------------------------------- a) Wert über der Zeit

// Schritte, die mit der eigenen Durchlaufzeit weiterrechnen
function hoursStep(rng: Rng, step: GuidedStep, value: number, wrong: readonly KonWrong[], text: string): GuidedStep {
  return typable({ ...step, choices: konChoices(rng, { content: hoursTex(value) }, wrong), explanation: ex(text, text) }, rat(Math.round(value * 100), 100), '\\text{h}')
}
function ownCut(rng: Rng, chain: ValueChain, step: GuidedStep, lead: number): GuidedStep | null {
  const lying = hoursOf(chain, 'liegen')
  const next = lead - lying / 2
  if (next <= 0) return null
  const wrong: KonWrong[] = [
    { content: hoursTex(lead / 2), mis: 'kon-mis-pr-hebel', why: ex('Du hast alles halbiert. Kürzer wird aber nur das Liegen.', 'Halbiert wird nur das Liegen, nicht alles.') },
    ...(lead > lying ? [{ content: hoursTex(lead - lying), mis: 'kon-mis-pr-hebel', why: ex('Du hast das Liegen ganz gestrichen. Die Hälfte davon bleibt aber.', 'Die Hälfte des Liegens bleibt.') }] : []),
  ]
  return hoursStep(rng, step, next, wrong, `Mit deiner Durchlaufzeit: $${numberTex(lead)} - ${numberTex(lying / 2)} = ${numberTex(next)}$, also ${hoursTex(next)}.`)
}
function ownShare(rng: Rng, chain: ValueChain, step: GuidedStep, lead: number): GuidedStep | null {
  const work = hoursOf(chain, 'arbeit')
  if (work >= lead) return null
  const share = (100 * work) / lead
  const wrong: KonWrong[] = [{ content: percentTex(100 - share), mis: 'kon-mis-pr-anteil', why: ex('Das ist der Anteil, in dem das Teil liegt oder bewegt wird. Gefragt ist der andere.', 'Das ist der Anteil der Pausen.') }]
  const text = `Mit deiner Durchlaufzeit: $\\frac{${numberTex(work)}}{${numberTex(lead)}} \\cdot 100\\,\\% \\approx ${numberTex(share, 0)}\\,\\%$.`
  return typable({ ...step, choices: konChoices(rng, { content: percentTex(share) }, wrong), explanation: ex(text, text) }, rat(100 * work, lead), '\\%')
}

function valuePart(rng: Rng, key: string): { part: ExamPart; form: string } | null {
  const p = product(rng)
  const chain = randomChain(rng, p, rng.int(3, 4), rng.int(1, 2))
  const [work, lead] = [hoursOf(chain, 'arbeit'), leadTime(chain)]
  const draw = rng.chance(0.6)
  const [sketch, total, share, cut] = [sketchStep(rng, p, chain), leadStep(rng, chain), shareStep(rng, chain), cutStep(rng, chain)]
  if ([sketch, total, share, cut].some((s) => s.choices.length < 4)) return null
  const leadItem = stepItem(typable(total, rat(lead), '\\text{h}'), { id: 'a-durchlaufzeit', points: 1, question: 'Wie lang ist die Durchlaufzeit?' })
  const shareItem = followItem(key, typable(share, rat(100 * work, lead), '\\%'), { id: 'a-anteil', points: 1, dependsOn: ['a-durchlaufzeit'] }, (chosen, own) => {
    const l = positive(chosen, 'a-durchlaufzeit')
    return l && Number.isInteger(l) ? ownShare(own, chain, share, l) : null
  })
  const cutItem = followItem(key, typable(cut, rat(2 * lead - hoursOf(chain, 'liegen'), 2), '\\text{h}'), { id: 'a-kuerzen', points: 1, dependsOn: ['a-durchlaufzeit'] }, (chosen, own) => {
    const l = positive(chosen, 'a-durchlaufzeit')
    return l ? ownCut(own, chain, cut, l) : null
  })
  const goal = (points: 1 | 2): ExamItem =>
    openItem({
      id: 'a-ziel', title: 'Ziel der Planung', points, question: 'Was will die Fertigungsplanung an diesem Verlauf vor allem ändern, und warum gerade dort?',
      keys: [
        ['kuerzer', 'Die Durchlaufzeit soll kürzer werden, vor allem durch weniger Liegen und Transport', points / 2],
        ['warum', 'Dort kommt kein Wert dazu, das Geld steckt aber schon im Teil', points / 2],
      ],
      why: ex('Beim Liegen und beim Transport wächst der Wert nicht. Kürzt man diese Zeiten, ist das Teil früher fertig, und am Teil selbst ändert sich nichts.', 'Liegen und Transport kosten Zeit, ohne dass Wert dazukommt.'),
      cards: ['kon-durchlaufzeit'],
    })
  const drawItem = openItem({
    id: 'a-skizze', title: 'Skizze', points: 3, question: 'Skizziere, wie sich der Wert des Teils über der Zeit ändert, und beschrifte die Achsen.',
    keys: [
      ['achsen', 'Achsen beschriftet: nach rechts die Zeit, nach oben der Wert', 0.5],
      ['beginn', `Die Linie beginnt über null, denn das Material (${p.material}) hat schon Geld gekostet`, 0.5],
      ['steigt', 'Beim Bearbeiten steigt die Linie', 1],
      ['waagerecht', 'Beim Liegen und beim Transport verläuft sie waagerecht', 1],
    ],
    solution: chainId(chain),
    note: 'Auf die genauen Werte kommt es nicht an, nur auf den Verlauf.',
    why: sketch.explanation,
    cards: WAY,
  })
  // Kürzen und Ziel nie zusammen: Die Frage nach halben Liegezeiten verriete das Ziel
  const last = rng.pick(['ziel', 'anteil', 'kuerzen'] as const)
  const items = draw ? [drawItem, leadItem, { ziel: goal(1), anteil: shareItem, kuerzen: cutItem }[last]] : [stepItem(sketch, { id: 'a-skizze', points: 1, title: 'Skizze' }), leadItem, shareItem, goal(2)]
  return {
    part: {
      id: 'a',
      prompt: `Ein Betrieb fertigt ein Teil (${p.name}). Eingekauft wird: ${p.material}. Danach folgen: ${listed(chain)}.`,
      points: 5,
      items,
    },
    form: `${draw ? `zeichnen-${last}` : 'waehlen'}|${p.id}|${pattern(chain).length}`,
  }
}

// ---------------------------------------------------------------- b) Anlässe

const KINDS: readonly ReasonKind[] = ['neu', 'geaendert', 'menge', 'technik', 'keiner']
const REASON_KEYS: readonly (readonly [string, string, number])[] = [
  ['neu', 'Ein neues Produkt soll gefertigt werden', 1],
  ['geaendert', 'Das Teil wird stark geändert, in der Gestalt oder im Werkstoff', 1],
  ['menge', 'Es werden viel mehr Stück gebraucht als bisher', 1],
  ['technik', 'Das bisherige Verfahren ist technisch überholt', 1],
]

function reasonPart(rng: Rng): { part: ExamPart; form: string } {
  if (rng.chance(0.5))
    return {
      part: {
        id: 'b',
        prompt: 'Ein Betrieb wählt nicht für jeden Auftrag ein neues Fertigungsverfahren.',
        points: 3,
        items: [
          openItem({
            id: 'b-anlaesse', title: 'Anlässe', points: 3, question: 'Nenne drei Anlässe, bei denen er neu wählen muss.', keys: REASON_KEYS,
            note: 'Drei davon genügen. Eigene Beispiele zählen, wenn sie zu einem dieser Anlässe gehören.',
            why: ex(REASON_KEYS.map(([id]) => `${OCCASIONS[id as ReasonKind].name}: ${OCCASIONS[id as ReasonKind].why}`).join('\n'), 'Neues Produkt, geändertes Teil, mehr Stück oder veraltete Technik.'),
            cards: ['kon-anlaesse'],
          }),
        ],
      },
      form: 'nennen',
    }
  const kinds = rng.shuffle([...rng.shuffle(KINDS.slice(0, 4)).slice(0, 2), rng.pick(['keiner', ...KINDS.slice(0, 4)] as const)])
  const cases = kinds.map((k) => rng.pick(OCCASION_CASES.filter((c) => c.kind === k)))
  if (new Set(cases.map((c) => c.id)).size < 3) return reasonPart(rng)
  const step: GuidedStep = {
    id: 'anlass', title: 'Fall', question: '', choices: [], hint: '', cards: ['kon-anlaesse'], explanation: ex('', ''),
    match: {
      rows: cases.map((c) => ({ id: c.id, content: c.text, answer: c.kind, traps: KINDS.filter((k) => k !== c.kind).map((k) => rowTrap(k, occasionMixup(c, k).mis, occasionMixup(c, k).why)) })),
      targets: KINDS.map((k) => ({ id: k, content: OCCASIONS[k].name })),
    },
  }
  return {
    part: {
      id: 'b',
      prompt: 'Prüfe drei Fälle: Muss der Betrieb sein Fertigungsverfahren neu wählen, und aus welchem Anlass?',
      points: 3,
      items: rowItems(step, 'b-fall', 1, (row, i) => ({ title: `Fall ${i + 1}`, question: `${row}.` }), { explain: (k) => ex(OCCASIONS[k as ReasonKind].why, OCCASIONS[k as ReasonKind].why) }),
    },
    form: 'faelle',
  }
}

// ---------------------------------------------------------------- c) Zeit, Kosten und Qualität

const namesOf = (goals: readonly Goal[]) => goals.map((g) => GOAL_NAME[g]).join(' und ')
const COMPROMISE = 'Alle drei zugleich werden kaum besser, gesucht ist der beste Kompromiss'

function tradePart(rng: Rng): { part: ExamPart; form: string } {
  const t: Trade = rng.pick(TRADES)
  const kind = rng.pick(['beispiel', 'eigenes', 'wirkung'] as const)
  const why = ex(`${t.because} Bei Zeit und Kosten heißt besser: weniger davon.`, t.because)
  const cards = ['kon-dreieck']
  if (kind === 'wirkung') {
    const step = effectStep(rng, t)
    return {
      part: { id: 'c', prompt: `Ein Betrieb ändert seine Fertigung. Maßnahme: ${t.text}. Gib an, wie sich Zeit, Kosten und Qualität dadurch ändern. Bei Zeit und Kosten heißt besser: weniger davon.`, points: 3, items: rowItems(step, 'c-wirkung', 1, (row) => ({ title: row, question: `Wie ändert sich das Ziel „${row}“?` }), { explain: () => why }) },
      form: `wirkung|${t.id}`,
    }
  }
  const own = kind === 'eigenes'
  return {
    part: {
      id: 'c',
      prompt: own ? 'Zeit, Kosten und Qualität hängen in der Fertigung zusammen.' : `Zeit, Kosten und Qualität hängen in der Fertigung zusammen. Ein Beispiel: ${t.text}.`,
      points: 3,
      items: [
        openItem({
          id: 'c-ziele', title: 'Drei Ziele', points: 3,
          question: own ? 'Erkläre das an einem eigenen Beispiel: Was wird besser, was schlechter? Sage auch, was daraus für die Wahl eines Verfahrens folgt.' : 'Erkläre daran, was besser und was schlechter wird, und was daraus für die Wahl eines Verfahrens folgt.',
          keys: own
            ? [
                ['besser', `Eine Maßnahme, die ein Ziel verbessert, hier zum Beispiel: ${t.text}. Das verbessert: ${namesOf(betterGoals(t))}`, 1],
                ['schlechter', `Was dadurch schlechter wird, hier: ${namesOf(worseGoals(t))}`, 1],
                ['kompromiss', COMPROMISE, 1],
              ]
            : [
                ['besser', `Besser wird: ${namesOf(betterGoals(t))}`, 1],
                ['schlechter', `Schlechter wird: ${namesOf(worseGoals(t))}`, 1],
                ['kompromiss', COMPROMISE, 1],
              ],
          ...(own ? { note: 'Dein Beispiel darf ganz anders sein. Es zählt, wenn Verbesserung und Preis zusammenpassen.' } : {}),
          why,
          cards,
        }),
      ],
    },
    form: own ? 'eigenes' : `beispiel|${t.id}`,
  }
}

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const a = valuePart(rng, key)
  if (!a) return null
  const b = reasonPart(rng)
  const c = tradePart(rng)
  return {
    title: 'Produktion und Verfahrenswahl',
    intro: 'Drei Teile rund um die Planung einer Fertigung. Sie hängen nicht voneinander ab.',
    givenLatex: '',
    note: 'Alle Stunden sind erfunden.',
    parts: [a.part, b.part, c.part],
    form: `kon1|${a.form}|${b.form}|${c.form}`,
  }
}

// Klausuraufgabe 1 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask1 = examBuilder(1, attempt)
