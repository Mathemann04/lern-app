import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import { coresId, moldFocusId, moldNamesId, moldNumbersId } from '../figures.ts'
import { CORE_METHODS, type CoreMethod, type CoreMethodId, MOLD_PARTS, type MoldPart, type MoldPartId, WORKPIECES } from '../sandCasting.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Teile der Sandform und Kernverfahren (M15 Schritt 1a), Unterthema „Grundbegriffe, Form und Kern“:
// - form-beschriften: Nummern im Schnitt der geschlossenen Form benennen (Grundlagen fünf, Vertiefung sieben Stellen)
// - form-tippen: eine Stelle im Bild antippen (Grundlagen nach dem Namen, Vertiefung nach der Aufgabe, dann der Name)
// - kerne: die drei Kernverfahren in Bildern erkennen, Klausurniveau dazu Aushärtung und Grund (Frageart der Klausur)

// Denkfehler, wenn jemand die Stelle asked für das Teil chosen hält (oder umgekehrt antippt)
export function partMixup(asked: MoldPartId, chosen: MoldPartId): { mis: string; why?: Explanation } {
  const pair = (a: MoldPartId, b: MoldPartId) => (asked === a && chosen === b) || (asked === b && chosen === a)
  if (pair('einguss', 'speiser')) return { mis: 'kon-mis-speiser-einguss' }
  if (pair('kern', 'kernmarke')) return { mis: 'kon-mis-kernmarke', why: ex('Kern und Kernmarke gehören zusammen, sind aber zweierlei: Das eine ist ein Sandkörper, das andere sein Lager im Formsand.', 'Das eine ist der Körper, das andere sein Lager.') }
  if (pair('kern', 'formsand')) return { mis: 'kon-mis-kern-aussen' }
  if (pair('kern', 'hohlraum')) return { mis: 'kon-mis-form-modell', why: ex('Wo der Kern steht, fließt keine Schmelze hin. Der Hohlraum ist alles, was sich mit Schmelze füllt.', 'Der eine Bereich bleibt frei von Metall, der andere füllt sich.') }
  return { mis: 'kon-mis-teil-verwechselt' }
}

const NEEDED: readonly MoldPartId[] = ['einguss', 'speiser', 'kern']

const beschriften: KonGenerator = {
  kind: 'form-beschriften',
  part: 'begriffe',
  weights: { 1: 2, 2: 2 },
  errors: ['kon-mis-speiser-einguss', 'kon-mis-kernmarke', 'kon-mis-kern-aussen', 'kon-mis-teil-verwechselt', 'kon-mis-form-modell'],
  generate(level, rng, ref, focus) {
    const w = rng.pick(WORKPIECES)
    const mirrored = rng.chance(0.5)
    const count = level === 1 ? 5 : 7
    const others = rng.shuffle(MOLD_PARTS.map((p) => p.id).filter((id) => !NEEDED.includes(id)))
    const parts = rng.shuffle([...NEEDED, ...others.slice(0, count - NEEDED.length)])
    const step: GuidedStep = {
      id: 'form-beschriften',
      title: 'Sandform beschriften',
      question: 'Welches Teil der Form ist welches? Gib jeder Nummer ihren Namen.',
      choices: [],
      match: {
        rows: parts.map((id, i) => ({
          id: `stelle-${i + 1}`,
          content: `Stelle ${i + 1}`,
          spot: String(i + 1),
          answer: id,
          traps: parts
            .filter((other) => other !== id)
            .map((other) => {
              const m = partMixup(id, other)
              return rowTrap(other, m.mis, m.why)
            }),
        })),
        targets: rng.shuffle(parts.map((id) => ({ id, content: part(id).name }))),
      },
      hint: 'Beginne oben: Zwei Öffnungen führen nach oben. Nur eine davon ist über den Lauf mit dem Gussteil verbunden.',
      explanation: {
        detailed: parts.map((id, i) => `${i + 1}: ${part(id).name}. ${part(id).why}`).join('\n'),
        short: parts.map((id, i) => `${i + 1}: ${part(id).name}`).join(', ') + '.',
      },
      cards: ['kon-einguss', 'kon-begriffe'],
      figure: moldNumbersId(w, mirrored, parts),
    }
    if (focus && !step.match!.rows.some((r) => r.traps.some((t) => t.errorRuleId === focus))) return null
    return {
      task: {
        ref,
        instruction: 'Geschlossene Sandform im Schnitt',
        steps: [step],
        cards: ['kon-einguss', 'kon-begriffe'],
        resultQuestion: 'Die Teile der Sandform:',
        resultText: parts.map((id, i) => `${i + 1}: ${part(id).name}`).join('\n'),
        resultFigure: moldNamesId(w, mirrored),
      },
      form: `form-beschriften:${level}:${w.id}:${mirrored ? 'r' : 'l'}:${[...parts].sort().join('-')}`,
      substance: `form-${w.id}`,
    }
  },
}

const part = (id: MoldPartId): MoldPart => MOLD_PARTS.find((p) => p.id === id)!

const tippen: KonGenerator = {
  kind: 'form-tippen',
  part: 'begriffe',
  weights: { 1: 2, 2: 2 },
  errors: ['kon-mis-speiser-einguss', 'kon-mis-kernmarke', 'kon-mis-kern-aussen', 'kon-mis-teil-verwechselt', 'kon-mis-form-modell'],
  generate(level, rng, ref, focus) {
    const w = rng.pick(WORKPIECES)
    const mirrored = rng.chance(0.5)
    const asked = rng.pick(MOLD_PARTS)
    const others = rng.shuffle(MOLD_PARTS.filter((p) => p !== asked))
    // Partner einer typischen Verwechslung sind immer dabei
    const partners = others.filter((p) => partMixup(asked.id, p.id).mis !== 'kon-mis-teil-verwechselt')
    const parts = rng.shuffle([asked, ...partners, ...others.filter((p) => !partners.includes(p)).slice(0, 5 - partners.length)])
    const mix = (p: MoldPart) => partMixup(asked.id, p.id)
    if (focus && !parts.some((p) => p !== asked && mix(p).mis === focus)) return null
    const number = (p: MoldPart) => parts.indexOf(p) + 1
    const byJob = level === 2
    const spot: GuidedStep = {
      id: 'form-tippen',
      title: 'Im Bild antippen',
      question: byJob ? `Welche Stelle ${asked.job}?` : `Wo ist ${asked.the}?`,
      choices: parts.map((p) => {
        const base = { id: p === asked ? 'richtig' : `stelle-${number(p)}`, content: `Stelle ${number(p)}`, spot: String(number(p)), correct: p === asked }
        return p === asked ? base : { ...base, errorRuleId: mix(p).mis, whyWrong: ex(`Stelle ${number(p)} hat eine andere Aufgabe: Sie ${p.job}.`, `Diese Stelle ${p.job}.`) }
      }),
      hint: 'Verfolge den Weg der Schmelze: von oben durch die Form bis dorthin, wo das Gussteil entsteht.',
      explanation: ex(asked.why, `${asked.name}: ${asked.job}.`),
      cards: ['kon-einguss', 'kon-begriffe'],
      figure: moldNumbersId(w, mirrored, parts.map((p) => p.id)),
    }
    const name: GuidedStep = {
      id: 'form-name',
      title: 'Wie heißt das?',
      question: `Wie heißt diese Stelle ${number(asked)}?`,
      choices: konChoices(rng, { content: asked.name }, [...partners, ...others.filter((p) => !partners.includes(p))].map((p): KonWrong => ({ content: p.name, ...mix(p) })), focus),
      hint: 'Der Name beschreibt oft die Lage oder die Aufgabe.',
      explanation: ex(asked.why, `${asked.name}: ${asked.job}.`),
      cards: ['kon-einguss', 'kon-begriffe'],
      figure: spot.figure!,
    }
    return {
      task: {
        ref,
        instruction: 'Geschlossene Sandform im Schnitt',
        steps: byJob ? [spot, name] : [spot],
        cards: ['kon-einguss', 'kon-begriffe'],
        resultQuestion: `Stelle ${number(asked)}:`,
        resultText: `${asked.name}. ${asked.why}`,
        resultFigure: moldFocusId(w, mirrored, asked.id),
      },
      form: `form-tippen:${level}:${asked.id}:${w.id}`,
      substance: asked.id,
    }
  },
}

// ---------------------------------------------------------------- Kernverfahren

// Denkfehler, wenn jemand dem Verfahren m das Bild oder die Aushärtung von other gibt
const CORE_MIXUP: Readonly<Record<CoreMethodId, string>> = { cold: 'kon-mis-coldbox-kaelte', hot: 'kon-mis-hotbox-kalt', kalt: 'kon-mis-kaltharz-gas' }
const coreWhy = (m: CoreMethod): Explanation => ex(`${m.name}: ${m.why}`, `${m.name}: ${m.cure}.`)

type CoreQuestion = { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: Explanation }

const CORE_QUESTIONS: readonly CoreQuestion[] = [
  {
    id: 'verziehen',
    question: 'Welchen Vorteil hat der kalte Kernkasten beim Cold-Box-Verfahren?',
    correct: 'Er spart Heizenergie und verzieht sich nicht durch Wärme',
    wrong: [
      { content: 'Er kühlt den Sand so stark, dass er von selbst fest wird', mis: 'kon-mis-coldbox-kaelte' },
      { content: 'Er macht den Katalysator überflüssig, das spart Zeit', mis: 'kon-mis-kaltharz-gas', why: ex('Ohne Katalysator bliebe der Sand hier weich. Er ist gerade das, was die Reaktion auslöst.', 'Ohne Katalysator bliebe der Sand weich.') },
      { content: 'Er überträgt mehr Wärme auf den Sand als ein beheizter', mis: 'kon-mis-hotbox-kalt', why: ex('Ein kalter Kasten überträgt keine Wärme. Hier wird der Sand auf anderem Weg hart.', 'Ein kalter Kasten überträgt keine Wärme.') },
    ],
    hint: 'Was geschieht mit einem Kasten, den man ständig aufheizt und abkühlt?',
    explanation: ex('Der Katalysator härtet den Binder bei Raumtemperatur. Der Kernkasten braucht keine Heizung, bleibt maßhaltig und darf auch aus Holz oder Kunststoff sein.', 'Ohne Wärme kein Verzug und keine Heizkosten.'),
  },
  {
    id: 'abluft',
    question: 'Warum braucht man beim Cold-Box-Verfahren eine Absaugung?',
    correct: 'Der Katalysator strömt als Nebel oder Gas durch den Sand und muss aufgefangen werden',
    wrong: [
      { content: 'Der heiße Kernkasten lässt Harz verdampfen, das sonst in die Halle käme', mis: 'kon-mis-hotbox-kalt', why: ex('Beheizt ist der Kernkasten bei einem anderen Verfahren. Beim Cold-Box-Verfahren bleibt er kalt.', 'Hier ist der Kernkasten kalt.') },
      { content: 'Die Absaugung kühlt den Kern, bis er fest ist', mis: 'kon-mis-coldbox-kaelte' },
      { content: 'Die Absaugung trocknet den Sand, mehr braucht er nicht', mis: 'kon-mis-kaltharz-gas', why: ex('Getrockneter Sand rieselt auseinander. Fest wird er erst, wenn der Binder reagiert.', 'Trockener Sand allein hält nicht.') },
    ],
    hint: 'Was kommt auf der anderen Seite des Kerns wieder heraus?',
    explanation: ex('Der Katalysator durchströmt den Kern, wird dabei aber nicht verbraucht. Er ist gesundheitsschädlich, darum saugt man ihn ab und reinigt die Luft.', 'Der Katalysator darf nicht in die Halle.'),
  },
  {
    id: 'liegen',
    question: 'Beim Kalt-Harz-Verfahren bleibt ein Rest des fertig gemischten Sands bis zum nächsten Tag stehen. Was passiert?',
    correct: 'Er wird im Behälter hart und ist unbrauchbar',
    wrong: [
      { content: 'Nichts, denn ohne beheizten Kernkasten reagiert das Harz nicht', mis: 'kon-mis-kaltharz-gas' },
      { content: 'Nichts, denn ohne Gas von außen bleibt der Sand weich', mis: 'kon-mis-kaltharz-gas' },
      { content: 'Er wird weicher, weil das Harz bei Raumtemperatur schmilzt', mis: 'kon-mis-hotbox-kalt', why: ex('Das Harz ist schon beim Mischen flüssig. Mit der Zeit wird es nicht weicher, im Gegenteil.', 'Mit der Zeit wird Harz mit Härter nicht weicher.') },
    ],
    hint: 'Denk an Zweikomponentenkleber, der angerührt stehen bleibt.',
    explanation: ex('Harz und Härter reagieren vom Mischen an, ganz ohne Hilfe von außen. Man muss den Sand also bald verarbeiten. Dafür braucht man weder Heizung noch Gas.', 'Die Reaktion läuft ab dem Mischen.'),
  },
  {
    id: 'einzelkern',
    question: 'Warum passt das Kalt-Harz-Verfahren gut zu einzelnen, sehr großen Kernen?',
    correct: 'Man braucht weder Heizung noch Begasung, nur Zeit zum Aushärten',
    wrong: [
      { content: 'Der große Kernkasten lässt sich besonders gut beheizen', mis: 'kon-mis-kaltharz-gas' },
      { content: 'Große Kerne formen die Außenseite und müssen nicht fest sein', mis: 'kon-mis-kern-aussen' },
      { content: 'Große Kerne härten schneller als kleine und sind in Sekunden fertig', mis: 'kon-mis-hotbox-kalt', why: ex('In Sekunden wird ein dünner Kern in einem heißen Kasten fest. Ein großer Kern aus kaltem Sand braucht länger.', 'Schnell geht es nur mit Wärme und dünnen Kernen.') },
    ],
    hint: 'Was bräuchten die anderen beiden Verfahren an einem Kern, der so groß ist wie ein Auto?',
    explanation: ex('Einen riesigen Kernkasten ganz zu heizen oder zu durchströmen wäre aufwendig. Mit eingemischtem Härter genügt es zu warten. Bei Einzelstücken stört die längere Zeit kaum.', 'Wenig Ausrüstung, dafür mehr Zeit.'),
  },
  {
    id: 'serie',
    question: 'Der beheizte Kernkasten beim Hot-Box-Verfahren ist teuer. Wann lohnt er sich?',
    correct: 'Bei Serien, denn die Wärme macht jeden Kern in kurzer Zeit fest',
    wrong: [
      { content: 'Bei Einzelstücken, denn die Kosten fallen nur einmal an', mis: 'kon-mis-form-kleinserie' },
      { content: 'Nie, denn der Kern wird auch ohne Heizung fest', mis: 'kon-mis-hotbox-kalt' },
      { content: 'Immer dann, wenn der Kern kalt bleiben soll', mis: 'kon-mis-coldbox-kaelte', why: ex('Kalt bleibt der Kern in einem beheizten Kasten gerade nicht.', 'Im beheizten Kasten bleibt nichts kalt.') },
    ],
    hint: 'Trenne: Was kostet einmal, was spart man bei jedem Kern?',
    explanation: ex('Der Kasten muss aus Metall sein und eine Heizung haben. Das kostet einmal viel. Dafür ist ein Kern schnell fertig, und bei großen Stückzahlen verteilt sich der Preis.', 'Teurer Kasten, kurzer Takt: gut für Serien.'),
  },
]

// „Cold-Box härtet von selbst“: hier hilft der allgemeine Text zur Kälte nicht
const COLD_ALONE = ex('Beim Cold-Box-Verfahren reagiert der Sand nicht von selbst. Es muss erst etwas von außen dazukommen.', 'Beim Cold-Box-Verfahren reagiert der Sand nicht von selbst.')

const kerne: KonGenerator = {
  kind: 'kerne',
  part: 'begriffe',
  weights: { 2: 1, 3: 2 },
  errors: ['kon-mis-hotbox-kalt', 'kon-mis-coldbox-kaelte', 'kon-mis-kaltharz-gas'],
  generate(level, rng, ref, focus) {
    const methods = rng.shuffle(CORE_METHODS)
    const ids = methods.map((m) => m.id)
    const figure = coresId(ids, true)
    const names: GuidedStep = {
      id: 'kerne-namen',
      title: 'Kernverfahren erkennen',
      question: 'Welches Kernverfahren zeigt welches Bild? Gib jeder Nummer ihren Namen.',
      choices: [],
      match: {
        rows: methods.map((m, i) => ({
          id: `bild-${i + 1}`,
          content: `Bild ${i + 1}`,
          spot: String(i + 1),
          answer: m.id,
          traps: methods.filter((o) => o !== m).map((o) => rowTrap(o.id, CORE_MIXUP[o.id], coreWhy(o))),
        })),
        targets: rng.shuffle(CORE_METHODS.map((m) => ({ id: m.id, content: m.name }))),
      },
      hint: 'Such in jedem Bild nach dem, was den Sand hart macht: Nebel, Wärme oder etwas, das schon eingemischt ist.',
      explanation: { detailed: methods.map((m, i) => `Bild ${i + 1}: ${m.name}. ${m.why}`).join('\n'), short: methods.map((m, i) => `Bild ${i + 1}: ${m.name}`).join(', ') + '.' },
      cards: ['kon-kerne'],
      figure,
    }
    const cure: GuidedStep = {
      id: 'kerne-haerten',
      title: 'Aushärten',
      question: 'Wodurch wird der Kern hart? Ordne zu.',
      choices: [],
      match: {
        rows: methods.map((m) => ({ id: `kern-${m.id}`, content: m.name, answer: m.id, traps: methods.filter((o) => o !== m).map((o) => rowTrap(o.id, CORE_MIXUP[m.id], m.id === 'cold' && o.id === 'kalt' ? COLD_ALONE : undefined)) })),
        targets: rng.shuffle(CORE_METHODS.map((m) => ({ id: m.id, content: m.cure }))),
      },
      hint: 'Übersetze: hot heißt heiß, cold heißt hier „nicht beheizt“, Kalt-Harz „Harz, das kalt reagiert“.',
      explanation: { detailed: methods.map((m) => `${m.name}: ${m.why}`).join('\n'), short: methods.map((m) => `${m.name}: ${m.cure}`).join('. ') + '.' },
      cards: ['kon-kerne'],
    }
    const focused = focus ? CORE_QUESTIONS.filter((q) => q.wrong.some((x) => x.mis === focus)) : []
    const asked = rng.pick(focused.length > 0 ? focused : CORE_QUESTIONS)
    const reason: GuidedStep = {
      id: `kerne-${asked.id}`,
      title: 'Warum so?',
      question: asked.question,
      choices: konChoices(rng, { content: asked.correct }, asked.wrong, focus),
      hint: asked.hint,
      explanation: asked.explanation,
      cards: ['kon-kerne'],
    }
    return {
      task: {
        ref,
        instruction: 'Drei Wege zum Kern',
        steps: level === 3 ? [names, cure, reason] : [names, cure],
        cards: ['kon-kerne'],
        resultQuestion: 'So wird der Kern hart:',
        resultText: CORE_METHODS.map((m) => `${m.name}: ${m.cure}`).join('\n'),
        resultFigure: coresId(ids, false),
      },
      form: `kerne:${level}:${ids.join('-')}${level === 3 ? `:${asked.id}` : ''}`,
      substance: 'kerne',
    }
  },
}

export const SANDFORM_GENERATORS: readonly KonGenerator[] = [beschriften, tippen, kerne]
