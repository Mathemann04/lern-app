import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { ratToNumber } from '../../rational.ts'
import { flowAfter, idealWork, meanFlow, strain, stretch, sumStrain, volume } from '../forming.ts'
import { HEATS, HEAT_CASES, ROLLINGS, STRESSES, processLine, stressGroup } from '../formingKinds.ts'
import { ex, rowTrap } from '../generators/shared.ts'
import { drawMetal, drawUpset, ETAS, idealStep, meanStep, n, neededStep, num, phiStep, sizeStep, stageStep, STUFEN, T, thirdStep, totalStep, UPSET_JOBS, upsetText, volumeStep, blankStep } from '../generators/umShared.ts'
import { drawbackStep, EINTEILUNG, heatStep, pickForming, stressRow, stressTargets } from '../generators/umEinteilung.ts'
import { annealStep, blankText, BLOCKS, drawBlank, drawFlat, drawManyStages, drawTwoStages, flatText, manyStagesText, STAGE_JOBS, twoStagesText } from '../generators/umGrad.ts'
import { directionStep, drawFacts, drawSamples, earStep, factStep, KIND_FACTS, type KindFact, kindStep, RICHTUNG, SAMPLE_JOBS, sampleStep, structNameStep, TEXTUR } from '../generators/umGefuege.ts'
import { drawProducts, fibreStep, productStep, ROLL_WHYS, rollNameStep, rollWhyStep, senseStep } from '../generators/umWalzen.ts'
import { structById, TERMS, type Term, TEXTURE_KINDS, type TextureKind } from '../texture.ts'
import { grainId } from '../umFigures.ts'
import { examBuilder, followItem, openItem, ownSigned, ownValue, rowItems, stepItem, weighted } from './shared.ts'

// Klausuraufgabe 6 „Grundlagen der Umformtechnik“ (M15 Schritt 8), 5 Punkte (docs/PLAN-M15.md):
// a) Gefüge (2): Begriffe erklären, Gefügebilder benennen, Aussagen zuordnen, Arten der Textur oder Proben aus einem Blech
// b) Umformgrad (2): Rechenkette mit Folgefehlern: Arbeit beim Stauchen, zwei oder mehr Stufen, drei Richtungen, Rohling zum Teil
// c) Verfahren (1): Walzart, Produkte, Gewinde, Walzen und Rohr, kalt oder warm, Einteilung
// Formeln stehen nicht dabei. Fließspannungen und Wirkungsgrade sind Beispielwerte.

export const TASK6_POINTS = 5
const HALF = 0.5

type Part = { readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }

// ---------------------------------------------------------------- a) Gefüge

// Bedeutung, dann Kristallart mit Beispiel; bei den Beispielen steht, was genauso gut ist
const OPEN_TERMS: Readonly<Record<Term, { readonly means: string; readonly crystal: string }>> = {
  anisotropie: { means: 'Anisotropie: Die Eigenschaften, etwa Festigkeit und Steifigkeit, hängen von der Richtung ab', crystal: 'Anisotropie: im Einkristall, zum Beispiel in einer Scheibe aus Silizium. Auch richtig: in jedem einzelnen Korn oder in einem Vielkristall mit Textur' },
  quasi: { means: 'Quasi-Isotropie: Nach außen ist der Werkstoff in jeder Richtung etwa gleich, weil sich viele regellos liegende Körner ausgleichen', crystal: 'Quasi-Isotropie: im Vielkristall, zum Beispiel nach dem Gießen. Auch richtig: nach dem Normalglühen' },
  textur: { means: 'Textur: Die Körner eines Werkstoffs sind ausgerichtet, deshalb hängt sein Verhalten wieder von der Richtung ab', crystal: 'Textur: im Vielkristall nach dem Umformen, zum Beispiel in gewalztem Blech. Auch richtig: gezogener Draht' },
}
const TERM_NAMES = Object.keys(OPEN_TERMS) as Term[]

type First = Part & { readonly kind: 'begriffe' | 'bilder' | 'aussagen' | 'arten' | 'blech' | 'blech-gleich' }

function structure(rng: Rng, id: string): First {
  const kind = weighted(rng, { begriffe: 4, bilder: 4, aussagen: 3, arten: 4, blech: 4 })
  if (kind === 'begriffe') {
    const terms = rng.shuffle(TERM_NAMES).slice(0, 2).sort((x, y) => TERM_NAMES.indexOf(x) - TERM_NAMES.indexOf(y))
    return {
      kind,
      prompt: 'Metalle bestehen aus Kristallen. Davon hängt ab, ob ein Werkstoff in jeder Richtung gleich fest ist.',
      items: [
        openItem({
          id: `${id}-begriffe`, title: 'Begriffe erklären', points: 2,
          question: `Erkläre die Begriffe ${TERMS[terms[0]].name} und ${TERMS[terms[1]].name}. Nenne zu jedem, in welcher Art von Kristall er vorkommt, mit einem Beispiel.`,
          keys: terms.flatMap((t) => [[`${t}-heisst`, OPEN_TERMS[t].means, HALF], [`${t}-wo`, OPEN_TERMS[t].crystal, HALF]] as const),
          why: ex('Ein einzelnes Kristallgitter ist nicht in jeder Richtung gleich dicht. Liegen viele Körner durcheinander, gleicht sich das aus. Beim Umformen werden die Körner ausgerichtet, dann zählt die Richtung wieder.', 'Ein Gitter bevorzugt Richtungen, viele regellose Körner gleichen das aus, ausgerichtete nicht.'),
          cards: [RICHTUNG],
        }),
      ],
      form: `begriffe-${terms.join('-')}`,
    }
  }
  if (kind === 'bilder') {
    const shown = rng.shuffle(['einkristall', 'regellos', rng.pick(['gitter', 'gestreckt'])].map((x) => structById(x)!))
    const variant = rng.int(0, 2)
    const asked = rng.int(0, 2)
    return {
      kind,
      prompt: 'Die Bilder zeigen das Gefüge von drei Metallstücken. Die Striche zeigen, wie das Kristallgitter liegt.',
      items: [
        ...shown.map((s, i) => stepItem(structNameStep(rng, s, variant), { id: `${id}-bild-${i + 1}`, points: HALF, title: `Bild ${i + 1}`, question: `Welcher Begriff passt zu Bild ${i + 1}?`, figure: grainId(s.id, variant) })),
        stepItem(directionStep(rng, shown[asked]), { id: `${id}-richtung`, points: HALF, question: `Hängt die Festigkeit des Metallstücks in Bild ${asked + 1} von der Richtung ab?` }),
      ],
      form: `bilder-${shown.map((s) => s.id).join('-')}-${asked + 1}`,
    }
  }
  if (kind === 'aussagen') {
    const facts = drawFacts(rng, 4, true)
    const step = factStep(facts)
    return {
      kind,
      prompt: 'Ordne jeder Aussage den Begriff zu, der am besten passt.',
      items: rowItems(step, `${id}-aussage`, HALF, (row, i) => ({ title: `Aussage ${i + 1}`, question: `${row}.` }), {
        explain: (_, row) => {
          const f = facts.find((x) => x.id === row)!
          return ex(`${f.why}. Der Begriff dafür ist ${TERMS[f.term].name}.`, `${f.why}.`)
        },
      }),
      form: `aussagen-${facts.map((f) => f.term).join('-')}-${facts[0].id}`,
    }
  }
  if (kind === 'arten') return kinds(rng, id)
  const directional = rng.chance(0.65)
  const list = drawSamples(rng, directional)
  const measured = sampleStep(rng, list, directional)
  const job = rng.pick(SAMPLE_JOBS)
  const [first, second] = [`${id}-messung`, `${id}-napf`]
  return {
    kind: directional ? 'blech' : 'blech-gleich',
    prompt: `${job.text}: Man schneidet drei Proben heraus, längs, schräg und quer zur Walzrichtung, und zieht sie, bis sie reißen. Das Bild zeigt die Ergebnisse (Beispielwerte).`,
    items: [
      stepItem(measured, { id: first, points: HALF, figure: measured.figure! }),
      stepItem(earStep(rng, directional), { id: second, points: HALF }),
      directional
        ? openItem({
            id: `${id}-grund`, title: 'Ursache und Abhilfe', points: 1, dependsOn: [first, second], question: 'Wie ist die Textur in das Blech gekommen, und was kann man vor dem Tiefziehen dagegen tun?',
            keys: [
              ['herkunft', 'Beim Walzen wurden die Körner gestreckt und ihre Kristallgitter ausgerichtet', HALF],
              ['abhilfe', 'Das Blech vorher rekristallisierend glühen. Auch richtig: eine Blechsorte mit schwächerer Textur nehmen oder beim Walzen die Richtung wechseln', HALF],
            ],
            why: ex('Umformen richtet die Körner aus. Beim rekristallisierenden Glühen wachsen neue Körner, und die Textur wird meist schwächer.', 'Walzen richtet die Körner aus, Glühen lässt neue wachsen.'),
            cards: [TEXTUR],
          })
        : openItem({
            id: `${id}-grund`, title: 'Begründung', points: 1, dependsOn: [first, second], question: 'Jedes einzelne Korn ist je nach Richtung verschieden fest. Warum merkt man davon bei diesem Blech fast nichts?',
            keys: [
              ['viele', 'Das Blech besteht aus sehr vielen Körnern, es ist ein Vielkristall', HALF],
              ['regellos', 'Die Körner liegen regellos durcheinander, nach außen gleichen sich die Unterschiede aus', HALF],
            ],
            why: ex('In jeder Richtung trifft man auf Körner in allen möglichen Lagen. Über sehr viele Körner ergibt das überall fast denselben Mittelwert.', 'Viele Körner in allen Lagen ergeben überall denselben Mittelwert.'),
            cards: [RICHTUNG],
          }),
    ],
    form: `blech-${directional ? 't' : 'q'}-${job.id}`,
  }
}

// Aussagen, die zu keiner der beiden Arten gehören
const NEITHER = { id: 'keine', content: 'Keine von beiden' } as const
type AnyFact = Omit<KindFact, 'kind'> & { readonly kind: TextureKind | typeof NEITHER.id }
const NO_KIND: readonly AnyFact[] = [
  { id: 'regellos', kind: 'keine', text: 'Jedes Korn liegt anders als sein Nachbar, und alle sind etwa so breit wie hoch', why: 'Weder die Gitter noch die Körner bevorzugen eine Richtung' },
  { id: 'gleich', kind: 'keine', text: 'Proben längs, schräg und quer zur Walzrichtung reißen bei derselben Kraft', why: 'Die Richtung spielt hier keine Rolle' },
]
// Arten der Textur: beide nennen, danach (die Namen stehen dann da) das Bild oder zwei Aussagen einordnen
function kinds(rng: Rng, id: string): First {
  const s = structById(rng.pick(['gitter', 'gestreckt']))!
  const variant = rng.int(0, 2)
  const shown: TextureKind = s.id === 'gitter' ? 'kristall' : 'gefuege'
  const open = `${id}-arten`
  const both = openItem({
    id: open, title: 'Zwei Arten der Textur', points: 1, question: 'Eine Textur kann zwei Ursachen haben. Nenne beide Arten und sag, woran sie jeweils liegen.',
    keys: [
      ['kristall', 'Kristallanisotropie: Die Kristallgitter der Körner liegen fast alle gleich', HALF],
      ['gefuege', 'Gefügeanisotropie: Die Körner sind gestreckt oder in Zeilen angeordnet, es geht um ihre Form und Anordnung', HALF],
    ],
    note: 'Die Beschreibung zählt auch ohne den genauen Namen.',
    why: ex('Entweder liegen die Gitter in den Körnern gleich, oder die Körner selbst haben eine gemeinsame Richtung. Beides kommt oft zusammen vor.', 'Es liegt an den Gittern oder an den Körnern selbst.'),
    cards: [TEXTUR],
  })
  if (rng.chance(0.5)) {
    const none = rng.chance(0.4) ? [rng.pick(NO_KIND)] : []
    const facts: readonly AnyFact[] = rng.shuffle<AnyFact>([...rng.shuffle(KIND_FACTS).slice(0, 2 - none.length), ...none])
    const step = kindStep(KIND_FACTS)
    const rows = facts.map((f): MatchRow => {
      if (f.kind === NEITHER.id) return { id: f.id, content: f.text, answer: NEITHER.id, traps: step.match!.targets.map((t) => rowTrap(t.id, 'kon-mis-um-texturart', ex('Nennt der Satz etwas, das bei allen Körnern in dieselbe Richtung zeigt?', 'Zeigt hier etwas in eine gemeinsame Richtung?'))) }
      const row = step.match!.rows.find((x) => x.id === f.id)!
      return { ...row, traps: [...row.traps, rowTrap(NEITHER.id, 'kon-mis-um-regellos', ex('Der Satz beschreibt etwas, das bei den meisten Körnern gleich ausgerichtet ist. Such danach.', 'Such im Satz, was hier ausgerichtet ist.'))] }
    })
    return {
      kind: 'arten',
      prompt: 'Gewalztes Blech hat oft eine Textur.',
      items: [
        both,
        ...rowItems({ ...step, match: { rows, targets: [...step.match!.targets, NEITHER] } }, `${id}-art`, HALF, (row, i) => ({ title: `Aussage ${i + 1}`, question: `Welche der beiden Arten beschreibt der Satz? „${row}“` }), {
          explain: (_, row) => {
            const f = facts.find((x) => x.id === row)!
            return ex(f.kind === NEITHER.id ? `${f.why}. So ein Gefüge hat keine Textur.` : `${f.why}. Das ist die ${TEXTURE_KINDS[f.kind].name}.`, `${f.why}.`)
          },
        }).map((x): ExamItem => ({ ...x, dependsOn: [open], hideQuestion: true })),
      ],
      form: `arten-${facts.map((f) => f.id).sort().join('-')}`,
    }
  }
  return {
    kind: 'arten',
    prompt: 'Das Bild zeigt das Gefüge eines Blechs mit einer Textur.',
    items: [
      { ...both, figure: grainId(s.id, variant) },
      openItem({
        id: `${id}-hier`, title: 'Art im Bild', points: 1, dependsOn: [open], question: 'Welche der beiden Arten zeigt das Bild, und woran erkennst du das?',
        keys: [
          ['art', `Es ist die ${TEXTURE_KINDS[shown].name}`, HALF],
          ['grund', shown === 'kristall' ? 'Die Striche laufen in fast allen Körnern gleich, die Körner sind etwa so breit wie hoch' : 'Die Körner sind lang gestreckt, die Striche laufen aber in jedem Korn anders', HALF],
        ],
        why: ex(`${s.cause}. Von der ${TEXTURE_KINDS[shown === 'kristall' ? 'gefuege' : 'kristall'].name} sieht man hier nichts.`, `${s.cause}.`),
        cards: [TEXTUR],
      }),
    ],
    form: `arten-bild-${s.id}`,
  }
}

// ---------------------------------------------------------------- b) Umformgrad

type Second = Part & { readonly kind: 'arbeit' | 'zwei' | 'stufen' | 'richtungen' | 'rohling' }

// Arbeit beim Stauchen: vier Schritte zu je 0,5. asks: welche beiden Werte vor der Arbeit gefragt sind, der dritte ist gegeben
function work(rng: Rng, id: string, key: string): Second | null {
  const [job, m, eta] = [rng.pick(UPSET_JOBS), drawMetal(rng), rng.pick(ETAS)]
  const asks = rng.pick(['volumen', 'fliess', 'beides'] as const)
  const u = drawUpset(rng)
  const [phi, vol] = [strain(u.h0, u.h1), volume(u.d, u.h0)]
  const flow = [m.k0, flowAfter(m, phi)] as const
  const kfm = meanFlow(...flow)
  const ideal = idealWork(vol, kfm, phi)
  if (num(ideal) < 1) return null
  const [askVol, askMean] = [asks !== 'fliess', asks !== 'volumen']
  const [p, v, k, w] = [`${id}-phi`, `${id}-volumen`, `${id}-mittel`, `${id}-ideell`]
  const first = phiStep(rng, 'h', u.h0, u.h1)
  const second = askVol ? volumeStep(rng, u.d, u.h0, u.h1) : null
  const third = askMean ? meanStep(rng, ...flow) : null
  const pair = askMean ? { flow } : {}
  const fourth = idealStep(rng, { vol, kfm, phi, ...pair })
  const last = neededStep(rng, ideal, eta)
  if (!first || (askVol && !second) || (askMean && !third) || !fourth || !last) return null
  const before = [p, ...(second ? [v] : []), ...(third ? [k] : [])]
  const size = askVol ? upsetText(u) : T`Er hat das Volumen $V = ${n(vol, 0)}\,\text{mm}^3$, seine Höhe sinkt von $h_0 = ${u.h0}\,\text{mm}$ auf $h_1 = ${u.h1}\,\text{mm}$.`
  const resist = askMean
    ? T`Werkstoff ist ${m.name}, seine Fließspannung steigt dabei von $k_{f0} = ${flow[0]}\,\text{N/mm}^2$ auf $k_{f1} = ${flow[1]}\,\text{N/mm}^2$ (Beispielwerte).`
    : T`Werkstoff ist ${m.name} mit einer mittleren Fließspannung von $k_{fm} = ${n(kfm, 1)}\,\text{N/mm}^2$ (Beispielwert).`
  return {
    kind: 'arbeit',
    prompt: `${job.text}. ${size} ${resist}${asks === 'beides' ? '' : T` Der Wirkungsgrad der Umformung ist $\eta_F = ${n(eta)}$.`}`,
    items: [
      stepItem(first, { id: p, points: HALF }),
      ...(second ? [stepItem(second, { id: v, points: HALF })] : []),
      ...(third ? [stepItem(third, { id: k, points: HALF })] : []),
      followItem(key, fourth, { id: w, points: HALF, dependsOn: before }, (chosen, own) => {
        const mine = { phi: ownSigned(chosen, p), vol: askVol ? ownValue(chosen, v) : vol, kfm: askMean ? ownValue(chosen, k) : kfm }
        return mine.phi && mine.vol && mine.kfm ? idealStep(own, { vol: mine.vol, kfm: mine.kfm, phi: mine.phi, ...pair }) : null
      }),
      ...(asks === 'beides' ? [] : [
        followItem(key, last, { id: `${id}-noetig`, points: HALF, dependsOn: [w] }, (chosen, own) => {
          const mine = ownValue(chosen, w)
          return mine && neededStep(own, mine, eta)
        }),
      ]),
    ],
    form: `arbeit-${asks}-${job.id}-${m.id}`,
  }
}

function strains(rng: Rng, id: string, key: string): Second | null {
  const kind = weighted(rng, { arbeit: 5, zwei: 2, stufen: 2, richtungen: 2, rohling: 2 })
  if (kind === 'arbeit') return work(rng, id, key)
  if (kind === 'zwei') {
    const job = rng.pick(STAGE_JOBS)
    const sizes = drawTwoStages(rng, job)
    if (!sizes) return null
    const [one, two] = [`${id}-phi-1`, `${id}-phi-2`]
    const steps = [
      phiStep(rng, job.dim, sizes[0], sizes[1], { title: 'Erste Stufe', question: 'Wie groß ist der Umformgrad der ersten Stufe?' }),
      phiStep(rng, job.dim, sizes[1], sizes[2], { title: 'Zweite Stufe', question: 'Wie groß ist der Umformgrad der zweiten Stufe?' }),
      totalStep(rng, sizes),
    ] as const
    if (!steps[0] || !steps[1] || !steps[2]) return null
    return {
      kind,
      prompt: `${twoStagesText(job, sizes)} Dazwischen wird das Teil geglüht.`,
      items: [
        stepItem(steps[0], { id: one, points: HALF }),
        stepItem(steps[1], { id: two, points: HALF }),
        followItem(key, steps[2], { id: `${id}-gesamt`, points: HALF, dependsOn: [one, two] }, (chosen, own) => {
          const [x, y] = [ownSigned(chosen, one), ownSigned(chosen, two)]
          return x && y && num(sumStrain(x, y)) !== 0 ? totalStep(own, sizes, { own: [x, y] }) : null
        }),
        stepItem(annealStep(rng), { id: `${id}-gluehen`, points: HALF }),
      ],
      form: `zwei-${job.id}-${sizes[0]}`,
    }
  }
  if (kind === 'stufen') {
    const job = rng.pick(STAGE_JOBS)
    const plan = drawManyStages(rng, job)
    const percent = Math.abs(num(stretch(plan.a, plan.end)))
    const total = `${id}-phi`
    const first = phiStep(rng, job.dim, plan.a, plan.end, { title: 'Gesamter Umformgrad', question: 'Wie groß ist der Umformgrad insgesamt?' })
    const second = stageStep(rng, strain(plan.a, plan.end), plan.max, percent)
    if (!first || !second) return null
    return {
      kind,
      prompt: manyStagesText(job, plan),
      items: [
        stepItem(first, { id: total, points: HALF }),
        followItem(key, second, { id: `${id}-anzahl`, points: HALF, dependsOn: [total] }, (chosen, own) => {
          const mine = ownSigned(chosen, total)
          return mine && stageStep(own, mine, plan.max, percent)
        }),
        openItem({
          id: `${id}-gluehen`, title: 'Zwischenglühen', points: 1, question: 'Warum formt man nicht in einem Zug um, und was bewirkt das Glühen dazwischen?',
          keys: [
            ['hart', 'Beim Kaltumformen wird der Werkstoff immer fester und lässt sich immer schlechter verformen, bis er reißt (Verfestigung). Auch richtig: Der ganze Umformgrad ist größer als der erlaubte, das Teil würde reißen', HALF],
            ['weich', 'Beim Glühen bilden sich neue, weiche Körner, danach lässt er sich wieder umformen (Rekristallisation)', HALF],
          ],
          why: ex('Mit jeder Stufe steigt die Fließspannung, und der Vorrat an Verformbarkeit geht zu Ende. Glühen baut die Verfestigung wieder ab.', 'Kalt umformen macht hart, Glühen macht wieder weich.'),
          cards: [STUFEN],
        }),
      ],
      form: `stufen-${job.id}-${ratToNumber(second.numeric!.value)}`,
    }
  }
  if (kind === 'richtungen') {
    const flat = drawFlat(rng)
    if (!flat) return null
    const [h, b, l] = [`${id}-phi-h`, `${id}-phi-b`, `${id}-phi-l`]
    const [ph, pb] = [strain(flat.h0, flat.h1), strain(flat.b0, flat.b1)]
    const pl = sumStrain(-num(ph), -num(pb))
    const job = rng.pick(BLOCKS)
    const steps = [phiStep(rng, 'h', flat.h0, flat.h1, { title: 'Umformgrad der Höhe' }), phiStep(rng, 'b', flat.b0, flat.b1, { title: 'Umformgrad der Breite' }), thirdStep(rng, ph, pb), sizeStep(rng, 'l', flat.l0, pl, { question: 'Wie lang ist das Stück danach?' })] as const
    if (!steps[0] || !steps[1] || !steps[2] || !steps[3]) return null
    return {
      kind,
      prompt: `${job.text}. ${flatText(flat)}${T` Am Anfang ist das Stück $${flat.l0}\,\text{mm}$ lang.`}`,
      items: [
        stepItem(steps[0], { id: h, points: HALF }),
        stepItem(steps[1], { id: b, points: HALF }),
        followItem(key, steps[2], { id: l, points: HALF, dependsOn: [h, b] }, (chosen, own) => {
          const [x, y] = [ownSigned(chosen, h), ownSigned(chosen, b)]
          return x && y && num(sumStrain(x, y)) !== 0 ? thirdStep(own, x, y) : null
        }),
        followItem(key, steps[3], { id: `${id}-laenge`, points: HALF, dependsOn: [l] }, (chosen, own) => {
          const mine = ownSigned(chosen, l)
          return mine && sizeStep(own, 'l', flat.l0, mine, { question: 'Wie lang ist das Stück danach?' })
        }),
      ],
      form: `richtungen-${job.id}-${flat.h0}-${flat.b0}`,
    }
  }
  const job = rng.pick(UPSET_JOBS)
  const blank = drawBlank(rng)
  if (!blank) return null
  const vol = volume(blank.d1, blank.h1)
  const [v, h] = [`${id}-volumen`, `${id}-rohling`]
  const done = { d: blank.d1, h: blank.h1 }
  const steps = [volumeStep(rng, blank.d1, blank.h1, null, { question: 'Wie groß ist das Volumen des fertigen Teils?' }), blankStep(rng, vol, blank.d0, done), phiStep(rng, 'h', blank.h0, blank.h1)] as const
  if (!steps[0] || !steps[1] || !steps[2]) return null
  return {
    kind,
    prompt: `${job.text}. ${blankText(blank)}`,
    items: [
      stepItem(steps[0], { id: v, points: HALF }),
      followItem(key, steps[1], { id: h, points: HALF, dependsOn: [v] }, (chosen, own) => {
        const mine = ownValue(chosen, v)
        return mine && blankStep(own, mine, blank.d0, done)
      }),
      followItem(key, steps[2], { id: `${id}-phi`, points: 1, dependsOn: [h] }, (chosen, own) => {
        const mine = ownValue(chosen, h)
        return mine && num(mine) !== blank.h1 ? phiStep(own, 'h', num(mine), blank.h1) : null
      }),
    ],
    form: `rohling-${job.id}-${blank.d0}`,
  }
}

// ---------------------------------------------------------------- c) Verfahren

type Third = Part & { readonly kind: 'walzart' | 'produkte' | 'gewinde' | 'walzen' | 'heiss' | 'einteilung' }

function process(rng: Rng, id: string): Third {
  const kind = weighted(rng, { walzart: 3, produkte: 2, gewinde: 2, walzen: 2, heiss: 5, einteilung: 4 })
  if (kind === 'walzart') {
    const r = rng.pick(ROLLINGS)
    const step = rollNameStep(rng, r)
    return {
      kind,
      prompt: 'Das Bild zeigt zwei Walzen und ein Werkstück.',
      items: [stepItem(step, { id: `${id}-name`, points: HALF, figure: step.figure! }), stepItem(senseStep(rng, r), { id: `${id}-drehsinn`, points: HALF, question: 'Wie müssen sich die beiden Walzen im Bild drehen?' })],
      form: `walzart-${r.id}`,
    }
  }
  if (kind === 'produkte') {
    const list = drawProducts(rng, 3).slice(0, 2)
    return {
      kind,
      prompt: 'Verschiedene Walzarten ergeben verschiedene Formen.',
      items: rowItems(productStep(list), `${id}-produkt`, HALF, (row) => ({ title: row, question: `Mit welcher Walzart entsteht das: ${row}?` }), {
        explain: (_, row) => {
          const p = list.find((x) => x.id === row)!
          return ex(`${p.why}. Deshalb ist es ${p.roll.name}.`, `${p.why}.`)
        },
      }),
      form: `produkte-${list.map((p) => p.id).sort().join('-')}`,
    }
  }
  if (kind === 'gewinde') {
    const shown = rng.pick(['gewalzt', 'geschnitten'] as const)
    const step = fibreStep(rng, shown)
    const first = `${id}-fasern`
    return {
      kind,
      prompt: 'Das Bild zeigt ein Gewinde im Schnitt, mit den Fasern des Werkstoffs.',
      items: [
        stepItem(step, { id: first, points: HALF, figure: step.figure! }),
        // die Begründung beschreibt den Verlauf der Fasern, deshalb erst danach
        stepItem(rollWhyStep(rng, ROLL_WHYS.find((w) => w.id === 'wechsellast')!), { id: `${id}-warum`, points: HALF, dependsOn: [first], hideQuestion: true }),
      ],
      form: `gewinde-${shown}`,
    }
  }
  if (kind === 'walzen') {
    const w = rng.pick(ROLL_WHYS.filter((x) => x.id !== 'wechsellast'))
    return { kind, prompt: w.id === 'ballig' ? 'Ein breites Band läuft durch zwei lange Walzen.' : 'Es geht um nahtlose Rohre aus Stahl.', items: [stepItem({ ...rollWhyStep(rng, w), figure: undefined }, { id: `${id}-warum`, points: 1, paper: true })], form: `walzen-${w.id}` }
  }
  if (kind === 'heiss') {
    const c = rng.pick(HEAT_CASES)
    const first = `${id}-wahl`
    return {
      kind,
      prompt: c.text,
      items: [stepItem(heatStep(rng, c), { id: first, points: HALF }), stepItem(drawbackStep(rng, c), { id: `${id}-nachteil`, points: HALF, dependsOn: [first], hideQuestion: true })],
      form: `heiss-${c.id}-${HEATS[c.heat].name}`,
    }
  }
  const groups = rng.shuffle(STRESSES.map((s) => s.id)).slice(0, 2)
  const list = pickForming(rng, groups, 2)
  const targets = STRESSES.map((s) => s.id)
  const step = { id: 'um-spannung', title: 'Einteilung', question: '', choices: [], hint: '', match: { rows: list.map((p) => stressRow(p, targets)), targets: stressTargets(targets) }, explanation: ex('', ''), cards: [EINTEILUNG] }
  return {
    kind,
    prompt: 'Umformverfahren teilt man danach ein, welche Spannung den Werkstoff vor allem verformt.',
    items: rowItems(step, `${id}-spannung`, HALF, (row) => ({ title: row, question: `Welche Spannung überwiegt beim Verfahren ${row}?` }), {
      explain: (_, row) => {
        const p = list.find((x) => x.id === row)!
        return ex(`${processLine(p)}. Es überwiegt: ${stressGroup(p.stress).name}.`, `${p.does}.`)
      },
    }),
    form: `einteilung-${list.map((p) => p.id).sort().join('-')}`,
  }
}

// ---------------------------------------------------------------- ganze Aufgabe

// Ein Teil darf keinen anderen beantworten: Neben der Frage nach dem Glühen (Stufen, Blech mit Textur) steht nichts anderes vom Glühen
// oder Verfestigen; wo k_f am Ende größer ist als am Anfang, fragt c) nicht, ob Kaltumformen fester macht
const GLOWS: readonly string[] = ['zwei', 'stufen']
const clash = (a: First, b: Second, c: Third) =>
  (GLOWS.includes(b.kind) && (a.kind === 'blech' || c.kind === 'heiss')) || (c.kind === 'heiss' && (a.kind === 'blech' || (b.kind === 'arbeit' && /k_\{f0\}/.test(b.prompt))))

const part = (id: string, p: Part): ExamPart => ({ id, prompt: p.prompt, points: p.items.reduce((total, x) => total + x.points, 0), items: p.items })

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const [a, b, c] = [structure(rng, 'a'), strains(rng, 'b', key), process(rng, 'c')]
  if (!b || clash(a, b, c)) return null
  return {
    title: 'Umformen: Gefüge, Umformgrad und Verfahren',
    intro: 'Drei Teile rund ums Umformen. Sie hängen nicht voneinander ab.',
    givenLatex: '',
    note: '',
    parts: [part('a', a), part('b', b), part('c', c)],
    form: `kon6|${a.form}|${b.form}|${c.form}`,
  }
}

// Klausuraufgabe 6 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask6 = examBuilder(6, attempt)
