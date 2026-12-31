import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { STRUCTS, type SampleSet, type Struct, TERMS, TERM_FACTS, TERM_IDS, TEXTURE_KINDS, type Term, type TermFact, type TextureKind, structById } from '../texture.ts'
import { cupId, grainId, samplesId, texturePlayId } from '../umFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Anisotropie, Quasi-Isotropie, Textur (M15 Schritt 8, Vorlesung FV-Um 8–11; Musterprüfung Aufgabe 6):
// - um-gefuegebild: Gefüge am Bild benennen, Richtung ja oder nein, Grund
// - um-begriffe: Aussagen zuordnen
// - um-texturart: Lage der Gitter oder Form der Körner
// - um-proben: Zugproben in drei Richtungen deuten, Folge beim Tiefziehen, Abhilfe

const PART = 'gefuege'
export const [RICHTUNG, TEXTUR] = ['kon-anisotropie', 'kon-textur']

// Denkfehler, wenn man den richtigen Begriff right für chosen hält
export const termMixup = (right: Term, chosen: Term): string => {
  if (chosen === 'quasi') return right === 'textur' ? 'kon-mis-um-regellos' : 'kon-mis-um-korn'
  if (chosen === 'textur') return right === 'quasi' ? 'kon-mis-um-regellos' : 'kon-mis-um-einkristall'
  return right === 'quasi' ? 'kon-mis-um-korn' : 'kon-mis-um-einkristall'
}
const termTargets = TERM_IDS.map((id) => ({ id, content: TERMS[id].label }))

// Begriff zum Bild
export function structNameStep(rng: Rng, s: Struct, variant: number, focus?: string): GuidedStep {
  const wrong: KonWrong[] = TERM_IDS.filter((t) => t !== s.term).map((t) => ({ content: TERMS[t].label, mis: termMixup(s.term, t), why: TERMS[t].test }))
  return {
    id: 'um-begriff', title: 'Begriff', question: 'Die Striche zeigen, wie das Kristallgitter liegt. Welcher Begriff passt zu diesem Werkstoff?', figure: grainId(s.id, variant),
    choices: konChoices(rng, { content: TERMS[s.term].label }, [...wrong, { content: 'Verfestigung', mis: 'kon-mis-um-textur-fest', why: ex('Verfestigung ist ein Vorgang: Der Werkstoff wird beim Umformen fester. Das Bild zeigt nur, wie die Körner und ihre Gitter liegen.', 'Das Bild zeigt nur, wie Körner und Gitter liegen.') }], focus),
    hint: 'Gibt es Korngrenzen? Und zeigen die Striche oder die Körner in eine gemeinsame Richtung?',
    explanation: ex(`${s.cause}. Das nennt man ${TERMS[s.term].name}.`, `${s.cause}.`),
    cards: [RICHTUNG],
  }
}

// Hängt das Verhalten von der Richtung ab, und warum?
const REASONS: Readonly<Record<Struct['id'], string>> = {
  einkristall: 'Ja, denn ein Gitter ist nicht in jeder Richtung gleich dicht',
  regellos: 'Nein, denn die Unterschiede der vielen Körner gleichen sich aus',
  gitter: 'Ja, denn die Gitter der Körner liegen fast alle gleich',
  gestreckt: 'Ja, denn die Körner sind alle in derselben Richtung lang gezogen',
}
// variant: Das Bild steht nur dabei, wenn der Schritt der erste ist
export function directionStep(rng: Rng, s: Struct, focus?: string, variant?: number): GuidedStep {
  const all: Readonly<Record<Struct['id'], readonly KonWrong[]>> = {
    einkristall: [
      { content: 'Nein, denn ohne Korngrenzen ist das Stück überall gleich', mis: 'kon-mis-um-einkristall', why: ex('An jeder Stelle gleich ist nicht dasselbe wie in jeder Richtung gleich. Folge im Bild einmal den Strichen und einmal quer zu ihnen.', 'An jeder Stelle gleich heißt nicht: in jeder Richtung gleich.') },
      { content: 'Nein, denn Metalle sind immer in jeder Richtung gleich', mis: 'kon-mis-um-korn', why: ex('Das merkt man nur, wenn viele Körner durcheinanderliegen. Wie viele siehst du im Bild?', 'Wie viele Körner siehst du im Bild?') },
      { content: 'Ja, denn das Stück wurde gewalzt', mis: 'kon-mis-um-einkristall', why: ex('Siehst du im Bild gestreckte oder ausgerichtete Körner? Es gibt nur ein einziges.', 'Siehst du überhaupt mehrere Körner?') },
    ],
    regellos: [
      { content: 'Nein, denn jedes einzelne Korn ist in allen Richtungen gleich fest', mis: 'kon-mis-um-korn' },
      { content: 'Ja, denn jedes Korn hat eine andere Richtung', mis: 'kon-mis-um-regellos', why: ex('Das Durcheinander stimmt. Was bleibt aber übrig, wenn man über Tausende Körner mittelt?', 'Was bleibt übrig, wenn man über Tausende Körner mittelt?') },
      { content: 'Ja, denn an den Korngrenzen ist der Werkstoff ausgerichtet', mis: 'kon-mis-um-regellos', why: ex('Korngrenzen verlaufen hier in alle Richtungen. Findest du im Bild eine bevorzugte?', 'Findest du im Bild eine bevorzugte Richtung?') },
    ],
    gitter: [
      { content: 'Nein, denn die Körner sind etwa so breit wie hoch', mis: 'kon-mis-um-texturart', why: ex('Die Form der Körner ist nur das eine. Sieh dir auch die Striche in ihnen an.', 'Sieh dir auch die Striche in den Körnern an.') },
      { content: 'Nein, denn ein Vielkristall ist immer in jeder Richtung gleich', mis: 'kon-mis-um-regellos' },
      { content: 'Ja, denn die Körner sind lang gestreckt', mis: 'kon-mis-um-texturart', why: ex('Sind die Körner im Bild wirklich länger als breit? Vergleiche ihre Form mit den Strichen darin.', 'Sind die Körner im Bild länger als breit?') },
    ],
    gestreckt: [
      { content: 'Nein, denn die Striche zeigen in jedem Korn woandershin', mis: 'kon-mis-um-texturart', why: ex('Die Lage der Gitter ist nur das eine. Sieh dir auch die Form der Körner an.', 'Sieh dir auch die Form der Körner an.') },
      { content: 'Nein, denn ein Vielkristall ist immer in jeder Richtung gleich', mis: 'kon-mis-um-regellos' },
      { content: 'Ja, denn die Gitter der Körner liegen fast alle gleich', mis: 'kon-mis-um-texturart', why: ex('Vergleiche die Striche in mehreren Körnern: Laufen sie wirklich gleich?', 'Laufen die Striche wirklich gleich?') },
    ],
  }
  return {
    id: 'um-richtung', title: 'Richtung', question: variant === undefined ? 'Hängt die Festigkeit bei diesem Werkstoff von der Richtung ab?' : 'Die Striche zeigen, wie das Kristallgitter liegt. Hängt die Festigkeit bei diesem Werkstoff von der Richtung ab?', ...(variant === undefined ? {} : { figure: grainId(s.id, variant) }),
    choices: konChoices(rng, { content: REASONS[s.id] }, rng.shuffle(all[s.id]), focus),
    hint: 'Stell dir vor, du ziehst einmal quer und einmal längs. Trifft der Zug beide Male auf dasselbe?',
    explanation: s.directional ? ex(`Man sieht im Bild eine bevorzugte Richtung. ${s.cause}. Quer dazu verhält sich der Werkstoff anders als längs.`, `${s.cause}: Es gibt eine bevorzugte Richtung.`) : ex(`Es gibt keine bevorzugte Richtung. ${s.cause}. Nach außen verhält sich das Teil in jeder Richtung etwa gleich.`, `${s.cause}.`),
    cards: [RICHTUNG],
  }
}

// Herkunft: Wie entsteht so ein Gefüge?
const ORIGINS: Readonly<Record<'gegossen' | 'gewalzt' | 'gezuechtet', string>> = { gegossen: 'Durch Gießen, danach wurde nichts umgeformt', gewalzt: 'Durch Umformen, zum Beispiel durch Walzen zu Blech', gezuechtet: 'Aus der Schmelze ganz langsam als ein Kristall gezogen' }
export function originStep(rng: Rng, s: Struct, focus?: string): GuidedStep {
  const right = s.id === 'einkristall' ? 'gezuechtet' : s.id === 'regellos' ? 'gegossen' : 'gewalzt'
  const why: Readonly<Record<keyof typeof ORIGINS, Explanation>> = {
    gegossen: ex('Beim Erstarren wachsen viele Körner von vielen Stellen aus los. Wie lägen sie dann, und sieht das Bild so aus?', 'Wie liegen Körner nach dem Erstarren?'),
    gewalzt: ex('Beim Umformen werden Körner gestreckt und ausgerichtet. Siehst du davon etwas im Bild?', 'Siehst du ausgerichtete Körner im Bild?'),
    gezuechtet: ex('Dann gäbe es im ganzen Stück keine einzige Korngrenze. Zähl die Körner im Bild.', 'Dann gäbe es keine einzige Korngrenze.'),
  }
  const mis = (id: keyof typeof ORIGINS) => (id === 'gezuechtet' || right === 'gezuechtet' ? 'kon-mis-um-einkristall' : 'kon-mis-um-herkunft')
  const wrong: KonWrong[] = [
    ...(Object.keys(ORIGINS) as (keyof typeof ORIGINS)[]).filter((id) => id !== right).map((id): KonWrong => ({ content: ORIGINS[id], mis: mis(id), why: why[id] })),
    { content: 'Durch Schleifen und Polieren der Oberfläche', mis: 'kon-mis-um-oberflaeche', why: ex('Das ändert nur die Oberfläche. Das Bild zeigt, wie es im Inneren aussieht.', 'Das Bild zeigt das Innere, nicht die Oberfläche.') },
  ]
  return {
    id: 'um-herkunft', title: 'Herkunft', question: 'Wie ist dieses Gefüge wohl entstanden?',
    choices: konChoices(rng, { content: ORIGINS[right] }, wrong, focus),
    hint: 'Beim Erstarren wachsen Körner in zufälliger Lage. Was macht das Umformen mit ihnen?',
    explanation: right === 'gegossen' ? ex('Beim Erstarren entstehen viele Körner, jedes mit einer zufälligen Lage. Hier hat noch nichts sie ausgerichtet.', 'Beim Erstarren entstehen Körner in zufälliger Lage.') : right === 'gewalzt' ? ex('Beim Umformen werden Körner gestreckt, und ihre Gitter drehen sich in eine gemeinsame Lage. Welches von beidem man stärker sieht, hängt vom Werkstoff und von der Behandlung danach ab.', 'Umformen streckt Körner und richtet sie aus.') : ex('Damit im ganzen Stück nur ein Gitter entsteht, darf die Schmelze nur an einer Stelle und sehr langsam erstarren. So stellt man zum Beispiel Silizium für Computerchips her.', 'Ein einziges Gitter wächst nur sehr langsam.'),
    cards: [RICHTUNG, TEXTUR],
  }
}

const gefuegebild: KonGenerator = {
  kind: 'um-gefuegebild',
  part: PART,
  weights: { 1: 1.5, 2: 1 },
  errors: ['kon-mis-um-regellos', 'kon-mis-um-korn', 'kon-mis-um-einkristall', 'kon-mis-um-textur-fest', 'kon-mis-um-texturart', 'kon-mis-um-herkunft', 'kon-mis-um-oberflaeche'],
  generate(level, rng, ref, focus) {
    const s = rng.pick(STRUCTS)
    const variant = rng.int(0, 2)
    const facts = level === 1 ? [] : drawFacts(rng, 4, false)
    // erst hinsehen, dann benennen: Umgekehrt nähme die Erklärung zum Begriff den Grund vorweg
    const steps = level === 1 ? [directionStep(rng, s, focus, variant), structNameStep(rng, s, variant, focus)] : [structNameStep(rng, s, variant, focus), originStep(rng, s, focus), factStep(facts)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Gefüge lesen', steps, cards: [RICHTUNG, ...(s.term === 'textur' ? [TEXTUR] : [])], resultQuestion: 'Im Bild:', resultText: `${TERMS[s.term].name}: ${s.cause}`, resultFigure: s.term === 'textur' ? texturePlayId() : grainId(s.id, variant) },
      form: `um-gefuegebild:${level}:${s.id}${level === 1 ? `-${variant}` : `:${facts.map((f) => f.id).sort().join('-')}`}`,
      substance: `um-gefuegebild-${s.id}`,
    }
  },
}

export function drawFacts(rng: Rng, count: number, hard: boolean, pool: readonly TermFact[] = TERM_FACTS): TermFact[] {
  const usable = pool.filter((f) => hard || !f.hard)
  const chosen = TERM_IDS.map((t) => rng.pick(usable.filter((f) => f.term === t)))
  return rng.shuffle([...chosen, ...rng.shuffle(usable.filter((f) => !chosen.includes(f))).slice(0, count - 3)])
}
export const factRow = (f: TermFact): MatchRow => ({ id: f.id, content: f.text, answer: f.term, traps: TERM_IDS.filter((t) => t !== f.term).map((t) => rowTrap(t, termMixup(f.term, t), TERMS[t].test)) })
export const factStep = (list: readonly TermFact[]): GuidedStep => ({
  id: 'um-aussagen', title: 'Zuordnen', question: 'Welcher Begriff passt am besten zu welcher Aussage?', choices: [],
  match: { rows: list.map(factRow), targets: termTargets },
  hint: 'Frag dich: ein Kristall oder viele? Und wenn viele: durcheinander oder ausgerichtet?',
  explanation: ex(list.map((f) => `${f.text}: ${TERMS[f.term].name}. ${f.why}.`).join('\n'), list.map((f) => `${f.text}: ${TERMS[f.term].name}.`).join('\n')),
  cards: [RICHTUNG],
})
const begriffe: KonGenerator = {
  kind: 'um-begriffe',
  part: PART,
  weights: { 1: 1, 2: 1.5 },
  errors: ['kon-mis-um-regellos', 'kon-mis-um-korn', 'kon-mis-um-einkristall'],
  generate(level, rng, ref, focus) {
    const list = drawFacts(rng, level === 1 ? 4 : 5, level > 1)
    const step = factStep(list)
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Anisotropie, Quasi-Isotropie oder Textur?', steps: [step], cards: [RICHTUNG], resultQuestion: 'Die Begriffe:', resultText: list.map((f) => `${f.text}: ${TERMS[f.term].name}`).join('\n') },
      form: `um-begriffe:${level}:${list.map((f) => f.id).sort().join('-')}`,
      substance: `um-begriffe-${list[0].id}`,
    }
  },
}

// ---------------------------------------------------------------- Arten der Textur

export type KindFact = { readonly id: string; readonly kind: TextureKind; readonly text: string; readonly why: string }
export const KIND_FACTS: readonly KindFact[] = [
  { id: 'gitterlage', kind: 'kristall', text: 'Die Kristallgitter der meisten Körner sind gleich gedreht', why: 'Es geht um die Lage der Gitter' },
  { id: 'rund', kind: 'kristall', text: 'Die Körner sind so breit wie hoch, trotzdem zählt die Richtung', why: 'An der Form kann es nicht liegen, also an den Gittern' },
  { id: 'dicht', kind: 'kristall', text: 'In einer Richtung liegen die Atome in fast allen Körnern besonders dicht', why: 'Es geht um die Anordnung der Atome im Gitter' },
  { id: 'lang', kind: 'gefuege', text: 'Die Körner sind in Walzrichtung lang und quer dazu flach', why: 'Es geht um die Form der Körner' },
  { id: 'zeilen', kind: 'gefuege', text: 'Eine zweite Kornsorte liegt in Zeilen hintereinander', why: 'Es geht um die Anordnung im Gefüge' },
  { id: 'grenzen', kind: 'gefuege', text: 'Quer zur Walzrichtung trifft man auf viel mehr Korngrenzen als längs', why: 'Das liegt an der gestreckten Form der Körner' },
]
const kindTargets = (['kristall', 'gefuege'] as const).map((id) => ({ id, content: TEXTURE_KINDS[id].name }))
const kindTest: Readonly<Record<TextureKind, Explanation>> = {
  kristall: ex('Der Name sagt es: Hier müsste es um die Lage der Kristallgitter gehen. Beschreibt der Satz das?', 'Beschreibt der Satz die Lage der Gitter?'),
  gefuege: ex('Der Name sagt es: Hier müsste es um Form und Anordnung der Körner gehen. Beschreibt der Satz das?', 'Beschreibt der Satz Form oder Anordnung der Körner?'),
}
export const kindRow = (f: KindFact): MatchRow => ({ id: f.id, content: f.text, answer: f.kind, traps: (['kristall', 'gefuege'] as const).filter((k) => k !== f.kind).map((k) => rowTrap(k, 'kon-mis-um-texturart', kindTest[k])) })
export const kindStep = (list: readonly KindFact[]): GuidedStep => ({
  id: 'um-arten', title: 'Zuordnen', question: 'Welche Art beschreibt der Satz?', choices: [],
  match: { rows: list.map(kindRow), targets: kindTargets },
  hint: 'Geht es um das Gitter in den Körnern oder um die Körner selbst?',
  explanation: ex(list.map((f) => `${f.text}: ${TEXTURE_KINDS[f.kind].name}. ${f.why}.`).join('\n'), list.map((f) => `${f.text}: ${TEXTURE_KINDS[f.kind].name}.`).join('\n')),
  cards: [TEXTUR],
})
const texturart: KonGenerator = {
  kind: 'um-texturart',
  part: PART,
  weights: { 2: 0.5, 3: 1.5 },
  errors: ['kon-mis-um-texturart', 'kon-mis-um-regellos', 'kon-mis-um-einkristall', 'kon-mis-um-herkunft', 'kon-mis-um-oberflaeche'],
  generate(level, rng, ref, focus) {
    const of = (k: TextureKind, count: number) => rng.shuffle(KIND_FACTS.filter((f) => f.kind === k)).slice(0, count)
    const list = rng.shuffle(rng.chance(0.5) ? [...of('kristall', 2), ...of('gefuege', 2)] : rng.chance(0.5) ? [...of('kristall', 1), ...of('gefuege', 3)] : [...of('kristall', 3), ...of('gefuege', 1)])
    const s = structById(rng.pick(['gitter', 'gestreckt']))!
    const variant = rng.int(0, 2)
    const kind: TextureKind = s.id === 'gitter' ? 'kristall' : 'gefuege'
    const other: TextureKind = kind === 'kristall' ? 'gefuege' : 'kristall'
    const first: GuidedStep = {
      id: 'um-art', title: 'Art der Textur', question: 'Dieses Blech hat eine Textur. Wodurch zählt hier die Richtung?', figure: grainId(s.id, variant),
      choices: konChoices(
        rng,
        { content: `${TEXTURE_KINDS[kind].name}: durch ${TEXTURE_KINDS[kind].cause}` },
        [
          { content: `${TEXTURE_KINDS[other].name}: durch ${TEXTURE_KINDS[other].cause}`, mis: 'kon-mis-um-texturart', why: other === 'kristall' ? ex('Vergleiche die Striche in mehreren Körnern. Zeigen sie in eine gemeinsame Richtung?', 'Zeigen die Striche in eine gemeinsame Richtung?') : ex('Vergleiche Breite und Höhe der Körner. Sind sie in einer Richtung länger?', 'Sind die Körner in einer Richtung länger?') },
          { content: 'Quasi-Isotropie: durch das Durcheinander der Körner', mis: 'kon-mis-um-regellos' },
          { content: 'Rauheit: durch feine Riefen auf der Oberfläche', mis: 'kon-mis-um-oberflaeche' },
        ],
        focus,
      ),
      hint: 'Zwei Dinge kannst du vergleichen: die Striche in den Körnern und die Form der Körner.',
      explanation: ex(`${s.cause}. Das ist die ${TEXTURE_KINDS[kind].name}.`, `${s.cause}: ${TEXTURE_KINDS[kind].name}.`),
      cards: [TEXTUR],
    }
    const second = kindStep(list)
    const steps = level === 2 ? [first, second] : [first, second, originStep(rng, s, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zwei Arten der Textur', steps, cards: [TEXTUR, RICHTUNG], resultQuestion: 'Im Bild:', resultText: `${TEXTURE_KINDS[kind].name}, denn: ${s.cause}`, resultFigure: texturePlayId() },
      form: `um-texturart:${level}:${s.id}:${list.map((f) => f.id).sort().join('-')}`,
      substance: `um-texturart-${s.id}`,
    }
  },
}

// ---------------------------------------------------------------- Proben in drei Richtungen

export const SAMPLE_JOBS = [
  { id: 'tuer', text: 'Blech für eine Autotür' }, { id: 'topf', text: 'Blech für Kochtöpfe' }, { id: 'dose', text: 'Aluminiumblech für Dosen' }, { id: 'filter', text: 'Blech für Ölfilter' }, { id: 'lampe', text: 'Blech für Lampenschirme' }, { id: 'spuele', text: 'Blech für Spülbecken' },
] as const
export function drawSamples(rng: Rng, directional: boolean): SampleSet {
  const base = rng.int(24, 62) * 10
  if (!directional) return [base, base + rng.pick([-2, 0, 2]), base + rng.pick([-3, 1, 3])]
  const step = Math.round((base * (0.09 + 0.09 * rng.next())) / 5) * 5
  return rng.pick([[base, base + step, base + 2 * step], [base + 2 * step, base + step, base], [base, base - step, base], [base, base + step, base]] as const)
}
const sampleWord = (d: boolean) => (d ? 'Das Blech hat eine Textur, die Festigkeit hängt an der Richtung' : 'Das Blech ist quasi-isotrop, auf die Richtung kommt es kaum an')
export function sampleStep(rng: Rng, list: SampleSet, directional: boolean, focus?: string): GuidedStep {
  const wrong: KonWrong[] = directional
    ? [
        { content: 'Das Blech ist quasi-isotrop, denn es hat viele Körner', mis: 'kon-mis-um-regellos', why: ex('Viele Körner allein genügen nicht. Vergleiche die drei Messwerte miteinander.', 'Vergleiche die drei Messwerte.') },
        { content: 'Die Messung ist falsch, denn ein Blech hat nur eine Festigkeit', mis: 'kon-mis-um-regellos', why: ex('Die Unterschiede sind viel größer als übliche Messfehler. Was unterscheidet die drei Proben?', 'Was unterscheidet die drei Proben?') },
        { content: 'Das Blech ist ein Einkristall, nur dort zählt die Richtung', mis: 'kon-mis-um-einkristall', why: ex('Übliches Blech besteht aus sehr vielen Körnern. Können auch die gemeinsam eine Richtung bevorzugen?', 'Übliches Blech besteht aus sehr vielen Körnern.') },
      ]
    : [
        { content: 'Das Blech hat eine starke Textur, denn die Werte sind nicht genau gleich', mis: 'kon-mis-um-regellos', why: ex('So kleine Unterschiede hat jede Messung. Wie viel Prozent sind es?', 'So kleine Unterschiede hat jede Messung.') },
        { content: 'Jedes einzelne Korn im Blech ist in allen Richtungen gleich fest', mis: 'kon-mis-um-korn', why: ex('Gemessen wurde das ganze Blech, nicht ein Korn. Können sich Unterschiede der Körner auch ausgleichen?', 'Gemessen wurde das ganze Blech, nicht ein Korn.') },
        { content: 'Das Blech ist ein Einkristall, denn alle Werte sind gleich', mis: 'kon-mis-um-einkristall' },
      ]
  return {
    id: 'um-messung', title: 'Messung deuten', question: 'Was sagen die Messwerte?', figure: samplesId(list),
    choices: konChoices(rng, { content: sampleWord(directional) }, wrong, focus),
    hint: 'Vergleiche den größten mit dem kleinsten Wert. Ist der Unterschied größer als ein übliches Schwanken beim Messen?',
    explanation: directional ? ex('Die Werte unterscheiden sich deutlich, je nachdem, in welcher Richtung die Probe herausgeschnitten wurde. Das Walzen hat die Körner ausgerichtet.', 'Deutliche Unterschiede je nach Richtung: Textur.') : ex('Die Werte liegen fast gleichauf. Nach außen gleichen sich die Körner aus.', 'Die Werte liegen fast gleichauf.'),
    cards: [RICHTUNG],
  }
}
export function earStep(rng: Rng, directional: boolean, focus?: string): GuidedStep {
  const ears = 'Der Rand des Napfs wird wellig, es entstehen Zipfel'
  const even = 'Der Rand des Napfs bleibt fast gleich hoch'
  const wrong: KonWrong[] = [
    directional ? { content: even, mis: 'kon-mis-um-zipfel' } : { content: ears, mis: 'kon-mis-um-zipfel', why: ex('Zipfel entstehen, wenn das Blech in manchen Richtungen leichter nachgibt. Passt das zu den Messwerten?', 'Gibt dieses Blech in manchen Richtungen leichter nach?') },
    { content: 'Das Blech lässt sich gar nicht tiefziehen', mis: 'kon-mis-um-zipfel', why: ex('Auch solches Blech wird jeden Tag tiefgezogen. Die Frage ist, wie der Rand danach aussieht.', 'Tiefziehen geht. Wie sieht der Rand danach aus?') },
    { content: 'Das Blech verliert beim Ziehen Volumen, der Napf wird leichter', mis: 'kon-mis-um-volumen' },
  ]
  return {
    id: 'um-zipfel', title: 'Folge', question: 'Aus einer runden Scheibe dieses Blechs wird ein Napf tiefgezogen. Was ist zu erwarten?',
    choices: konChoices(rng, { content: directional ? ears : even }, wrong, focus),
    hint: 'Das Blech fließt von allen Seiten nach innen. Kommt es überall gleich leicht nach?',
    explanation: directional ? ex('Das Blech gibt in manchen Richtungen leichter nach als in anderen. Deshalb wird die Wand dort höher, und der Rand bekommt Wellen. Diese Zipfel muss man abschneiden. Genau genommen zählt, wie sich das Blech dehnt. Verschieden feste Proben sind dafür ein Hinweis.', 'In manchen Richtungen gibt das Blech leichter nach: Zipfel.') : ex('Das Blech gibt ringsum etwa gleich nach. Deshalb wird die Wand überall etwa gleich hoch. Genau genommen zählt, wie sich das Blech dehnt. Gleich feste Proben sind dafür ein Hinweis.', 'Ringsum gibt das Blech etwa gleich nach.'),
    cards: [TEXTUR],
  }
}
const CURE = 'Das Blech vorher rekristallisierend glühen'
export function cureStep(rng: Rng, focus?: string): GuidedStep {
  return {
    id: 'um-abhilfe', title: 'Abhilfe', question: 'Was hilft am ehesten gegen den welligen Rand?', figure: cupId('zipfel'),
    choices: konChoices(rng, { content: CURE }, rng.shuffle<KonWrong>([
      { content: 'Das Blech vorher noch einmal in derselben Richtung kalt walzen', mis: 'kon-mis-um-herkunft', why: ex('Was hat die Körner überhaupt erst ausgerichtet?', 'Was hat die Körner überhaupt ausgerichtet?') },
      { content: 'Das Blech vorher polieren', mis: 'kon-mis-um-oberflaeche', why: ex('Polieren ändert nur die Oberfläche. So gleichmäßige Wellen kommen aus dem Inneren des Blechs.', 'Polieren ändert nur die Oberfläche.') },
      { content: 'Die runde Scheibe vor dem Ziehen um 90° drehen', mis: 'kon-mis-um-zipfel', why: ex('Dann drehen sich die Wellen einfach mit. Woher kommen sie?', 'Dann drehen sich die Wellen einfach mit.') },
      { content: 'Eine stärkere Presse verwenden', mis: 'kon-mis-um-zipfel', why: ex('Mehr Kraft ändert nichts daran, dass das Blech je nach Richtung verschieden nachgibt.', 'Mehr Kraft ändert nichts an den Richtungen.') },
    ]), focus),
    hint: 'Die Ursache steckt im Gefüge des Blechs.',
    explanation: ex('Die Ursache ist die Ausrichtung der Körner. Beim rekristallisierenden Glühen wachsen neue Körner, die Textur wird meist schwächer. Sonst hilft eine Blechsorte, die von Anfang an gleichmäßiger ist.', 'Die Ausrichtung der Körner muss schwächer werden.'),
    cards: [TEXTUR],
  }
}
const proben: KonGenerator = {
  kind: 'um-proben',
  part: PART,
  weights: { 2: 1, 3: 2 },
  errors: ['kon-mis-um-regellos', 'kon-mis-um-korn', 'kon-mis-um-einkristall', 'kon-mis-um-zipfel', 'kon-mis-um-volumen', 'kon-mis-um-herkunft', 'kon-mis-um-oberflaeche'],
  generate(level, rng, ref, focus) {
    const directional = level === 3 || rng.chance(0.65)
    const list = drawSamples(rng, directional)
    const job = rng.pick(SAMPLE_JOBS)
    const steps = [sampleStep(rng, list, directional, focus), earStep(rng, directional, focus), ...(level === 3 ? [cureStep(rng, focus)] : [])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Blech in drei Richtungen prüfen',
        situation: `${job.text}: Man schneidet drei Proben heraus, längs, schräg und quer zur Walzrichtung, und zieht sie, bis sie reißen. Die Werte sind Beispielwerte.`,
        steps,
        cards: [TEXTUR, RICHTUNG],
        resultQuestion: 'Ergebnis:',
        resultText: directional ? 'Textur: Beim Tiefziehen entstehen Zipfel' : 'Quasi-isotrop: Der Rand bleibt fast gleich hoch',
        resultFigure: cupId(directional ? 'zipfel' : 'glatt'),
      },
      form: `um-proben:${level}:${job.id}-${list.map((x, i) => (i === 0 ? '' : Math.sign(x - list[0]))).join('')}${directional ? 't' : 'q'}-${Math.round(list[0] / 100)}`,
      substance: `um-proben-${job.id}`,
    }
  },
}

export const UM_GEFUEGE_GENERATORS: readonly KonGenerator[] = [gefuegebild, begriffe, texturart, proben]
