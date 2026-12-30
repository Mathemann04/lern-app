import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratToNumber } from '../../rational.ts'
import { withUnit } from '../format.ts'
import { SOLDERED, drawSolder, rejectStep, SOLDER_SERVICE, solderStep, solderText } from '../generators/loeten.ts'
import { drawLap, gapPictureStep, lapStep } from '../generators/loetSpalt.ts'
import { SEAM_PLACES, areaStep, runStep, sameAreaStep, savingStep, seamRun, swapWeld, volumeStep, weldText } from '../generators/schweissNaht.ts'
import { countStepOf, drawSaving, drawTraits, moneyStep, pickStep, savingText, timeStep, traitStep } from '../generators/schweissVergleich.ts'
import { bothStep, bowStep, sideName, stageOrderStep, whereStep } from '../generators/schweissVerzug.ts'
import { cap, ex } from '../generators/shared.ts'
import { BASE_METALS, GAP_SHAPES } from '../soldering.ts'
import { type SolderSpotId, solderSpotId } from '../solderSpots.ts'
import { WELD_CASES } from '../weldCases.ts'
import { beamId, beamSeen, gapId, soldersId } from '../weldFigures.ts'
import type { WeldSpotId } from '../weldSpots.ts'
import { BEAMS, MEASURES, STAGES, coldBow, weldVolume } from '../welding.ts'
import { examBuilder, followItem, openItem, ownValue, pull, rowItems, sequenceItem, stepItem, stepOf, weighted, without } from './shared.ts'

// Klausuraufgabe 11 „Schweißen und Löten“ (M15 Schritt 6), 8 Punkte (docs/PLAN-M15.md):
// a) Verzug (3): vier Bilder ordnen, oder Gestalt nach dem Abkühlen, oder vom krummen Teil zur Naht; immer mit Begründung
// b) Gestaltung (3): zwei Ausführungen vergleichen und wählen, Nähte rechnen (Tausch, Lage, Stückzahl) oder vier Stellen beurteilen
// c) Löten (2): Stelle verbessern, Spalt, Überlappung, Lot oder Lötart
// Formeln zur Naht stehen nicht dabei. Kleben kommt mit Schritt 14.

export const TASK11_POINTS = 8
const [SCHWEISSEN, LOETEN] = ['kon-schweissteile', 'kon-loeten']
const HALF = 0.5

type Part = { readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }

// ---------------------------------------------------------------- a) Verzug

const ABLAUF = 'kon-verzug-ablauf'
const LESS = 'kon-verzug-verringern'
type First = Part & { readonly kind: 'bilder' | 'endform' | 'woher' }

// after: Die Frage sagt, dass das Teil krumm bleibt. Wo das selbst gefragt ist, erscheint sie erst danach
const reason = (id: string, after?: string): ExamItem =>
  openItem({
    id: `${id}-grund`, title: 'Begründung', points: 1, ...(after ? { dependsOn: [`${id}-${after}`] } : {}),
    question: 'Warum wird das Teil nach dem Abkühlen nicht einfach wieder gerade?',
    keys: [
      ['stauch', 'Der heiße Bereich will sich ausdehnen, der kalte Rest hält ihn fest: Er wird gestaucht', HALF],
      ['kurz', 'Beim Abkühlen zieht er sich zusammen und ist danach kürzer als vorher, auch die Naht selbst schrumpft', HALF],
    ],
    why: ex('Heißer Stahl ist weich und lässt sich leicht stauchen. Genau das passiert an der Naht, weil der kalte Rest nicht nachgibt. Kalt fehlt dieser Seite dann Länge.', 'Heiß gestaucht, kalt zu kurz.'),
    cards: [ABLAUF],
  })

function distortion(rng: Rng, id: string): First {
  const beam = rng.pick(BEAMS)
  const side = rng.pick(['oben', 'unten'] as const)
  const kind = weighted(rng, { bilder: 4, endform: 8, woher: 3 })
  const seam = `Auf der ${sideName(side)} wird ${beam.name} der Länge nach geschweißt. Vorher ist das Teil gerade. Die Bilder zeigen es von der Seite, stark übertrieben.`
  const form = `${kind}-${beam.id}-${side}`
  if (kind === 'bilder')
    return {
      kind,
      prompt: seam,
      items: [
        sequenceItem(rng, {
          id: `${id}-ablauf`, title: 'Bilder ordnen', points: STAGES.length * HALF, question: 'Bringe die Bilder in die richtige Reihenfolge, von vor dem Schweißen bis ganz kalt.',
          items: STAGES.map((s) => {
            const at = s.at(side)
            return { id: s.id, content: s.text, figure: beamId(beam.id, at.seam, at.bow), seen: beamSeen(beam, at.seam, at.bow) }
          }),
          why: stageOrderStep(rng, beam, side, false).explanation, cards: [ABLAUF],
        }),
        reason(id, 'ablauf'),
      ],
      form,
    }
  if (kind === 'endform')
    return {
      kind,
      prompt: seam,
      items: [
        stepItem(bowStep(rng, beam, side, 'cold', undefined, 'Welches Bild zeigt das Teil, wenn es ganz kalt ist?'), { id: `${id}-kalt`, points: 1 }),
        reason(id, 'kalt'),
        openItem({
          id: `${id}-massnahmen`, title: 'Weniger Verzug', points: 1, question: 'Nenne zwei Maßnahmen, mit denen sich ein Schweißteil weniger verzieht.',
          keys: [
            ...MEASURES.filter((m) => m.effect === 'weniger').map((m) => [m.id, m.id === 'kuerzer' ? `${m.text}, auch mit Lücken dazwischen` : m.text, HALF] as const),
            ['warm', 'Das Teil vorher ganz erwärmen (vorwärmen), dann ist der Unterschied zwischen heiß und kalt kleiner', HALF],
            ['halten', 'Das Teil beim Schweißen fest einspannen oder vorher ein Stück in die Gegenrichtung biegen', HALF],
            ['verfahren', 'Ein Verfahren mit wenig Wärme wählen, zum Beispiel Laserschweißen', HALF],
          ],
          note: 'Zwei davon genügen. Fest einspannen hilft, danach bleiben aber mehr Spannungen im Teil.',
          why: ex('Verzug entsteht, wenn viel Schweißgut auf einer Seite zugleich heiß wird und sich danach zusammenzieht. Jede Maßnahme nimmt davon etwas weg.', 'Weniger Schweißgut, weniger Wärme auf einmal oder beide Seiten gleich.'),
          cards: [LESS],
        }),
      ],
      form,
    }
  return {
    kind,
    prompt: `Im Lager liegt ${beam.name} mit einer langen Schweißnaht. Das Teil ist krumm geworden. Das Bild zeigt es von der Seite, die Krümmung ist stark übertrieben und die Naht fehlt.`,
    items: [
      stepItem(whereStep(rng, beam, side), { id: `${id}-woher`, points: 1, figure: beamId(beam.id, 'ohne', coldBow(side)) }),
      stepItem(bothStep(rng, beam), { id: `${id}-beide`, points: 1, question: 'Ein zweites, gerades Teil bekommt oben und unten zugleich je eine gleiche Naht. Wie sieht es kalt aus?' }),
      reason(id),
    ],
    form,
  }
}

// ---------------------------------------------------------------- b) Gestaltung

type Second = Part & { readonly kind: 'vergleich' | 'tausch' | 'lage' | 'stueckzahl' | 'stellen' }

function compare(rng: Rng, id: string): Second | null {
  const c = rng.pick(WELD_CASES)
  const swapped = rng.chance(0.5)
  const ch = rng.pick(c.choices)
  // Merkmale zum Verzug verrieten Teil a
  const traits = drawTraits(rng, { ...c, traits: c.traits.filter((t) => !/Abkühlen/.test(t.text)) }, 4)
  if (traits.length !== 4 || traits.some((t) => t === undefined)) return null
  const step = traitStep(c, traits, swapped)
  const lines = step.explanation.detailed.split('\n')
  const rows = rowItems(step, `${id}-merkmal`, HALF, (row, i) => ({ title: `Merkmal ${i + 1}`, question: `Für welche Ausführung gilt: ${row}?` }), {
    figure: step.figure!,
    explain: (_, row) => {
      const line = lines[traits.findIndex((t) => t.id === row)]
      return ex(line, line)
    },
  })
  const pick = pickStep(rng, c, ch, swapped, { id: 'ausfuehrung-wahl', title: 'Wählen und begründen' })
  return {
    kind: 'vergleich',
    prompt: `${c.name}: Das Bild zeigt zwei Ausführungen A und B.`,
    // die Gründe zur Wahl sprechen über dieselben Merkmale: erst danach zeigen
    items: [...rows, stepItem(pick, { id: `${id}-wahl`, points: 1, dependsOn: rows.map((x) => x.id), hideQuestion: true })],
    form: `vergleich-${c.id}-${ch.id}`,
  }
}

// ringsum: nur ein Rohr, das ringsum geschweißt wird. Neben der Frage nach Maßnahmen gegen Verzug verrieten alle anderen Zahlenaufgaben eine
function numbers(rng: Rng, id: string, key: string, ringsum: boolean): Second | null {
  const kind = ringsum ? 'lage' : weighted(rng, { tausch: 4, lage: 3, stueckzahl: 5 })
  const names = { tausch: ['neu', 'gut', 'gespart'], lage: ['laenge', 'flaeche', 'gut'], stueckzahl: ['zeit', 'geld', 'anzahl'] }[kind]
  const ids = { one: `${id}-${names[0]}`, two: `${id}-${names[1]}`, three: `${id}-${names[2]}` }
  const chain = (steps: readonly (ReturnType<typeof areaStep>)[], second: (x: Rational, own: Rng) => ReturnType<typeof areaStep>, third: (x: Rational, own: Rng) => ReturnType<typeof areaStep>, from: string): ExamItem[] | null => {
    const [s1, s2, s3] = steps
    if (!s1 || !s2 || !s3) return null
    return [
      stepItem(s1, { id: ids.one, points: 1 }),
      followItem(key, s2, { id: ids.two, points: 1, dependsOn: [ids.one] }, (chosen, own) => {
        const x = ownValue(chosen, ids.one)
        return x && second(x, own)
      }),
      followItem(key, s3, { id: ids.three, points: 1, dependsOn: [from] }, (chosen, own) => {
        const x = ownValue(chosen, from)
        return x && third(x, own)
      }),
    ]
  }
  const place = rng.pick(SEAM_PLACES)
  if (kind === 'tausch') {
    const { before, a, after } = swapWeld(rng)
    const [v1, v2] = [weldVolume(before.a, before.l), weldVolume(a, after)]
    const gut = (own: Rng, l: Rational) => volumeStep(own, a, l, { question: 'Wie viel Schweißgut braucht die dünnere Naht?' })
    // mit einem eigenen Schweißgut, das größer ist als das alte, gibt es nichts zu sparen
    const saved = (own: Rng, v: Rational) => (ratToNumber(v) < 0.95 * ratToNumber(v1) ? savingStep(own, v1, v, weldVolume(a, before.l), { question: 'Wie viel Prozent Schweißgut spart sie gegenüber der alten Naht?' }) : null)
    const items = chain([sameAreaStep(rng, before, a), gut(rng, after), savingStep(rng, v1, v2, weldVolume(a, before.l), { question: 'Wie viel Prozent Schweißgut spart sie gegenüber der alten Naht?' })], (l, own) => gut(own, l), (v, own) => saved(own, v), ids.two)
    return items && {
      kind,
      prompt: `${cap(place.at)} sitzt eine Kehlnaht. Sie ist ${weldText(before)}. Eine dünnere Naht mit $a = ${a}\\,\\text{mm}$ soll sie ersetzen und mit derselben Fläche tragen.`,
      items,
      form: `tausch-${before.a}x${before.l}-${a}`,
    }
  }
  if (kind === 'lage') {
    const run = seamRun(rng, ringsum ? 'ringsum' : rng.pick(['seiten', 'ringsum', 'stuecke']))
    const a = rng.pick([3, 4, 5, 6])
    const area = (own: Rng, l: Rational) => areaStep(own, a, l, { question: 'Mit welcher Fläche tragen alle Nähte zusammen?', half: run.half })
    const gut = (own: Rng, l: Rational) => volumeStep(own, a, l, { question: 'Wie viel Schweißgut brauchen alle Nähte zusammen?', half: run.half })
    const items = chain([runStep(rng, run), area(rng, run.total), gut(rng, run.total)], (l, own) => area(own, l), (l, own) => gut(own, l), ids.one)
    return items && { kind, prompt: `${run.text} Alle Nähte sind Kehlnähte mit der Nahtdicke $a = ${a}\\,\\text{mm}$.`, items, form: `lage-${run.kind}-${run.id}-${a}` }
  }
  // meist geht die Stückzahl nicht glatt auf: so lange ziehen, bis es passt
  let c = drawSaving(rng)
  for (let i = 0; !c && i < 60; i++) c = drawSaving(rng)
  if (!c) return null
  const [minutes, each] = [rat(c.saved, c.speed), rat(c.saved * c.rate, c.speed * 60)]
  const items = chain([timeStep(rng, c), moneyStep(rng, c, minutes), countStepOf(rng, c, each)], (m, own) => moneyStep(own, c, m), (x, own) => countStepOf(own, c, x), ids.two)
  return items && { kind, prompt: savingText(c), items, form: `stueckzahl-${c.saved}-${c.speed}-${c.rate}-${c.tool}` }
}

// Was schiefgeht, wenn eine Stelle so ungünstig bleibt (Stellen aus kon/weldSpots.ts und kon/solderSpots.ts)
export const WELD_HARM: Readonly<Record<WeldSpotId, string>> = {
  rippe: 'Auf einem Fleck entstehen hohe Spannungen und Risse, die Spitze der Rippe schmilzt weg',
  kreuzung: 'Am Kreuzungspunkt häufen sich Wärme und Spannung, dort beginnen Risse',
  gegenueber: 'Die Wärme kommt von beiden Seiten, das dünne Blech überhitzt oder brennt durch',
  kante: 'Eine unnötige Naht kostet Zeit und verzieht das Teil',
  zugang: 'Der Brenner kommt nicht richtig an die Naht, sie wird schlecht oder gar nicht fertig',
  flaeche: 'Beim Fräsen wird die Naht geschwächt, und das harte Schweißgut nutzt den Fräser ab',
  dicke: 'Das dicke Teil zieht die Wärme weg, die Naht verbindet sich dort schlecht',
  hohlraum: 'Beim Glühen dehnt sich die eingesperrte Luft aus und beult die Bleche',
  absatz: 'Drehen und Bohren kosten an jedem Stück Zeit',
  halbzeug: 'Der größte Teil des Rohteils wird zu Spänen, das ist teuer',
  naht: 'Sie braucht viel mehr Schweißgut und Wärme als nötig',
  symmetrie: 'Das Blech zieht sich beim Abkühlen zur Nahtseite hin schief',
}

function weldSpots(rng: Rng, id: string): (Second & { readonly bad: readonly string[]; readonly shown: string }) | null {
  const calc = pull(rng, SCHWEISSEN, 'schweiss-stelle', 3)
  if (!calc) return null
  const step = stepOf(calc, 'schweiss-abhilfen')
  const lines = step.explanation.detailed.split('\n')
  const bad = step.match!.rows.filter((row) => row.answer !== 'keine')
  const rows = rowItems(step, `${id}-stelle`, HALF, (row) => ({ title: row, question: `Was änderst du an ${row}?` }), {
    figure: step.figure!,
    explain: (_, row) => {
      const line = lines[Number(row.slice(-1)) - 1]
      return ex(line, line)
    },
  })
  return {
    kind: 'stellen',
    bad: bad.map((row) => row.answer),
    shown: step.match!.targets.map((t) => t.content).join(' '),
    prompt: `Das Bild zeigt vier Stellen an Schweißteilen.${calc.task.situation ? ` ${calc.task.situation}` : ''} Entscheide zu jeder, ob und wie sie besser gestaltet wird.`,
    items: [
      ...rows,
      openItem({
        id: `${id}-folgen`, title: 'Folgen', points: 1,
        question: 'Zwei Stellen waren ungünstig. Was ist dort der Nachteil, wenn sie so bleiben?',
        keys: bad.map((row) => [row.answer, `${row.content}: ${WELD_HARM[row.answer as WeldSpotId]}`, HALF] as const),
        why: ex(bad.map((row) => lines[Number(row.id.slice(-1)) - 1]).join('\n'), bad.map((row) => `${row.content}: ${WELD_HARM[row.answer as WeldSpotId]}.`).join('\n')),
        cards: step.cards, figure: step.figure!, dependsOn: rows.map((x) => x.id),
      }),
    ],
    form: `stellen-${bad.map((row) => row.answer).sort().join('-')}`,
  }
}

// ---------------------------------------------------------------- c) Löten

// eine ungünstige Lötstelle im Bild: Nachteil und Änderung aufschreiben
const SOLDER_OPEN: Readonly<Partial<Record<SolderSpotId, { readonly lead: string; readonly harm: string; readonly change: string }>>> = {
  lage: { lead: 'Ein Rohrstück soll an einer bestimmten Stelle auf eine glatte Achse gelötet werden.', harm: 'Nichts legt die Lage fest: Man muss jedes Mal messen, und beim Erwärmen kann das Rohrstück verrutschen', change: 'An der Achse einen Absatz als Anschlag vorsehen. Auch richtig: ein Stift oder eine Vorrichtung, die das Rohrstück hält' },
  luft: { lead: 'Ein Zapfen wird in ein Loch gelötet, das unten geschlossen ist.', harm: 'Luft und Flussmittel sind unter dem Zapfen eingesperrt und drücken das Lot aus dem Spalt', change: 'Eine kleine Bohrung vom Grund nach außen vorsehen. Auch richtig: das Loch oder den Zapfen ganz durchbohren oder am Zapfen eine Rille oder flache Stelle der Länge nach vorsehen' },
  stoss: { lead: 'Zwei Bleche sind Kante an Kante verlötet.', harm: 'Das Lot hält nur auf den schmalen Kanten, die Verbindung trägt wenig', change: 'Die Bleche ein Stück überlappen lassen. Auch richtig: ein Blechstreifen darüber, der auf beiden Blechen aufliegt' },
  rohr: { lead: 'Zwei Rohre sind mit ihren Enden aneinandergelötet.', harm: 'Das Lot hält nur auf den schmalen Rohrenden, die Verbindung trägt wenig', change: 'Ein Rohrende aufweiten und das andere hineinstecken. Auch richtig: eine Muffe, also ein kurzes Rohrstück, über beide Enden schieben' },
  boden: { lead: 'Ein flacher Boden wird in einen Becher aus Blech gelötet.', harm: 'Das Lot hält nur auf dem schmalen Rand des Bodens, die Verbindung trägt wenig', change: 'Den Rand des Bodens hochbiegen, damit er breit an der Wand anliegt. Auch richtig: den Rand des Bechers umbiegen, sodass der Boden breit darauf liegt' },
  nut: { lead: 'Eine Hülse wird auf eine Welle gelötet, das Lot kommt von einer Seite.', harm: 'An der breiten Nut hört die Saugwirkung auf, dahinter bleibt der Spalt leer', change: 'Die Nut weglassen, damit der Spalt überall gleich eng ist. Auch richtig: einen Ring aus Lot in die Nut legen oder das Lot von beiden Enden zuführen' },
  schief: { lead: 'Zwei überlappte Bleche werden verlötet.', harm: 'Der Spalt wird nach einer Seite immer breiter, dort saugt er das Lot nicht mehr an', change: 'Die Bleche so auslegen, dass sie parallel liegen und der Spalt überall gleich eng ist' },
  weit: { lead: 'Ein Bolzen wird in eine Bohrung gelötet.', harm: 'Der Spalt ist zu breit und saugt das Lot nicht an, es steigt kaum hinein', change: 'Die Bohrung enger machen oder einen dickeren Bolzen nehmen, sodass ringsum nur ein schmaler Spalt bleibt' },
}
const CARD_OF: Readonly<Partial<Record<SolderSpotId, string>>> = { lage: 'kon-loet-wege', luft: 'kon-loet-wege', nut: 'kon-loet-wege', schief: 'kon-loet-spalt', weit: 'kon-loet-spalt' }

type Third = Part & { readonly kind: 'offen' | 'stellen' | 'spalt' | 'lappen' | 'lot' | 'art' }

function soldering(rng: Rng, id: string, kind: Third['kind']): Third | null {
  if (kind === 'offen') {
    const [spot, x] = rng.pick(Object.entries(SOLDER_OPEN) as [SolderSpotId, NonNullable<(typeof SOLDER_OPEN)[SolderSpotId]>][])
    return {
      kind,
      prompt: x.lead,
      items: [
        openItem({
          id: `${id}-stelle`, title: 'Lötstelle verbessern', points: 2, question: 'Welchen Nachteil hat die Verbindung im Bild, und wie gestaltest du sie besser?',
          keys: [['nachteil', x.harm, 1], ['besser', x.change, 1]],
          solution: solderSpotId(spot, 'gut'), figure: solderSpotId(spot, 'schlecht'),
          why: ex(`${x.harm}.`, `${x.harm}.`), cards: [CARD_OF[spot] ?? 'kon-loet-ueberlappung'],
        }),
      ],
      form: `offen-${spot}`,
    }
  }
  if (kind === 'stellen') {
    const calc = pull(rng, LOETEN, 'loet-stelle', 3)
    if (!calc) return null
    const step = stepOf(calc, 'loet-abhilfen')
    const lines = step.explanation.detailed.split('\n')
    return {
      kind,
      prompt: 'Das Bild zeigt vier Lötverbindungen. Entscheide zu jeder, ob und wie sie besser gestaltet wird.',
      items: rowItems(step, `${id}-stelle`, HALF, (row) => ({ title: row, question: `Was änderst du an ${row}?` }), {
        figure: step.figure!,
        explain: (_, row) => {
          const line = lines[Number(row.slice(-1)) - 1]
          return ex(line, line)
        },
      }),
      form: `stellen-${step.match!.rows.map((r) => r.answer).filter((a) => a !== 'keine').sort().join('-')}`,
    }
  }
  if (kind === 'spalt') {
    const shape = rng.pick(GAP_SHAPES)
    const picture = `${id}-bild`
    return {
      kind,
      prompt: `${shape.id === 'bolzen' ? 'Ein Bolzen wird in eine Bohrung gelötet' : 'Zwei überlappte Bleche werden verlötet'}. Die Bilder zeigen den Spalt stark vergrößert, vor dem Löten.`,
      items: [
        stepItem(gapPictureStep(rng, shape.id), { id: picture, points: 1 }),
        openItem({
          id: `${id}-warum`, title: 'Begründung', points: 1, question: 'Was geschieht, wenn der Spalt zu breit ist, und was, wenn gar kein Spalt da ist?',
          keys: [
            ['breit', 'Zu breit: Der Spalt saugt das Lot nicht mehr an (Kapillarwirkung), es steigt kaum hinein', HALF],
            ['eng', 'Kein Spalt: Flussmittel und Lot haben keinen Platz, die Flächen bleiben unsauber und leer', HALF],
          ],
          solution: gapId(shape.id, 'passend', true),
          why: ex('Enge, gleichmäßige Spalte saugen das flüssige Lot von selbst hinein. Etwas Platz muss trotzdem sein, sonst kommt nicht einmal das Flussmittel zwischen die Teile.', 'Eng genug zum Ansaugen, weit genug für Flussmittel und Lot.'),
          cards: ['kon-loet-spalt'], dependsOn: [picture],
        }),
      ],
      form: `spalt-${shape.id}`,
    }
  }
  if (kind === 'lappen') {
    const t = drawLap(rng, 1)
    if (!t) return null
    const step = lapStep(rng, t, 'ueberlappung', 'Welche Überlappung wählst du?')
    return {
      kind,
      prompt: `Zwei Bleche werden überlappt verlötet. Die Verbindung muss ${withUnit(t.need, 'kN')} tragen und dabei so wenig wie möglich kosten. Das Bild zeigt Versuche mit vier Überlappungen.`,
      items: [
        stepItem(step, { id: `${id}-laenge`, points: 1, figure: step.figure! }),
        openItem({
          id: `${id}-warum`, title: 'Begründung', points: 1, question: 'Warum macht man eine Überlappung nicht beliebig lang?',
          keys: [
            ['kraft', 'Die Tragkraft wächst immer langsamer, denn vor allem die beiden Enden tragen', HALF],
            ['kosten', 'Blech, Lot und Zeit kosten mit jedem Millimeter mehr', HALF],
          ],
          why: ex('Die Kraft geht vor allem an den beiden Enden der Überlappung über. Die Mitte trägt wenig bei, kostet aber Blech, Lot und Zeit.', 'Die Mitte trägt wenig bei, kostet aber.'),
          cards: ['kon-loet-ueberlappung'],
        }),
      ],
      form: `lappen-${t.right}`,
    }
  }
  if (kind === 'lot') {
    const base = rng.pick(BASE_METALS)
    const t = drawSolder(rng, base, rng.pick(SOLDER_SERVICE))
    if (!t) return null
    const out = rng.pick(t.list.filter((s) => s !== t.right))
    // „Warum passt … nicht?“ steht daneben: dieses Lot nicht mehr zur Wahl stellen
    const step = without(solderStep(rng, t, 'lot-wahl', {}), out.name)
    return (
      step && {
        kind,
        prompt: `${solderText(rng.pick(SOLDERED), t)} Die Temperaturen sind gerundete Beispielwerte.`,
        items: [stepItem(step, { id: `${id}-lot`, points: 1, figure: soldersId(t.list.map((s) => s.id)) }), stepItem(rejectStep(rng, t, out), { id: `${id}-aus`, points: 1 })],
        form: `lot-${base.id}-${t.right.id}`,
      }
    )
  }
  const calc = pull(rng, LOETEN, 'loet-art', 3)
  if (!calc) return null
  const step = stepOf(calc, 'loet-art')
  const lines = step.explanation.detailed.split('\n')
  return {
    kind,
    prompt: 'Vier Lote schmelzen jeweils über einen Temperaturbereich hinweg. Wie heißt das Löten mit jedem von ihnen?',
    items: rowItems(step, `${id}-art`, HALF, (row, i) => ({ title: `Lot ${i + 1}`, question: `${row.replace(/^Lot \d: w/, 'W')}.` }), {
      explain: (_, row) => {
        const line = lines.find((l) => l.startsWith(`Lot ${row.slice(-1)}`)) ?? step.explanation.short
        return ex(line, line)
      },
    }),
    form: `art-${calc.form.split(':')[2]}`,
  }
}

// ---------------------------------------------------------------- Aufgabe

const part = (id: string, p: Part): ExamPart => ({ id, prompt: p.prompt, points: p.items.reduce((total, x) => total + x.points, 0), items: p.items })

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const a = distortion(rng, 'a')
  const which = weighted(rng, { vergleich: 4, zahlen: 3, stellen: 3 })
  const spots = which === 'stellen' ? weldSpots(rng, 'b') : null
  const b = which === 'vergleich' ? compare(rng, 'b') : which === 'zahlen' ? numbers(rng, 'b', key, a.kind === 'endform') : spots
  if (!b) return null
  // Teil a fragt nach Maßnahmen gegen Verzug: Dünner schweißen, weniger Nähte oder biegen steht in Teil b oft schon da
  if (a.kind === 'endform' && b.kind !== 'lage' && !(spots && !/dünner|biegen|Links und rechts/i.test(spots.shown))) return null
  // zwei gleiche Nähte auf beiden Seiten: dieselbe Überlegung stünde in Teil b
  if (a.kind === 'woher' && spots && /Links und rechts/.test(spots.shown)) return null
  const third = weighted(rng, { offen: 4, stellen: b.kind === 'stellen' ? 0 : 3, spalt: 2, lappen: 2, lot: 3, art: 2 })
  const c = soldering(rng, 'c', third)
  if (!c) return null
  return {
    title: 'Schweißen und Löten',
    intro: 'Drei Teile zum Schweißen und Löten. Sie hängen nicht voneinander ab.',
    givenLatex: '',
    note: '',
    parts: [a, b, c].map((p, i) => part('abc'[i], p)),
    form: `kon11|${[a, b, c].map((p) => p.form).join('|')}`,
  }
}

// Klausuraufgabe 11 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask11 = examBuilder(11, attempt)
