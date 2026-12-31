import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat, ratToNumber } from '../../rational.ts'
import { AM_CASES, AM_CATEGORIES, AM_OFFERS, type AmCase, type AmOfferId, FILAMENT_CASES, LAYER_SHARE, PLASTICS, STRUCTURES, amProcess, layerFor, machineCost, toolLimit } from '../additive.ts'
import { curvesId, principleId, pyramidId } from '../amFigures.ts'
import { withUnit } from '../format.ts'
import { LAYER_PARTS, RULE_TEXT, budgetStep, edgeStep, verdictStep } from '../generators/amSchicht.ts'
import { SUPPORTS, VERFAHREN, WAHL, categoryStep, doesStep, drawFeatures, drawProcesses, featureStep, processStep } from '../generators/amVerfahren.ts'
import { DRUCKKOSTEN, KUNSTSTOFFE, axisStep, decideStep, drawJob, drawTool, fieldStep, jobText, limitStep, machineStep, printCostStep, tierChoice, toolText } from '../generators/amWerkstoff.ts'
import { KANTEN, LOECHER, WAENDE } from '../generators/dtDetails.ts'
import { LAGE, changeTimeStep, drawBlock, poseLayersStep } from '../generators/dtLage.ts'
import { UEBERHANG, VERMEIDEN, inclineStep, judgeStep } from '../generators/dtUeberhang.ts'
import { ex, subset } from '../generators/shared.ts'
import { PRINT_SPOTS, type PrintSpotId, printSpotId } from '../printSpots.ts'
import { examBuilder, followItem, openItem, ownValue, positive, rowItems, stepItem, weighted } from './shared.ts'

// Klausuraufgabe 5 „Additive Fertigung“ (M15 Schritt 9), 5 Punkte (docs/PLAN-M15.md):
// a) Zuordnen (2): Dreieck der Kunststoffe (Felder, Achsen, Begriffe), Verfahren, Merkmale oder Prinzipbilder
// b) Kosten (2): Preis oder Kosten je Stück begründen, oder rechnen mit Folgefehlern (Druckkosten, Werkzeug, Zeitvorgabe, Lage)
// c) Kurze Frage (1): Verfahren oder Kunststoff wählen, Stützen, Schichten, eine Stelle beurteilen, Winkel einer Schräge
// Sintern (ebenfalls möglich in dieser Aufgabe) kommt mit Schritt 13 dazu. Preise und Grenzen sind erfunden und stehen im Text.

export const TASK5_POINTS = 5
const HALF = 0.5
const mm = (x: number) => withUnit(x, 'mm', 3)
type Part<K extends string> = { readonly kind: K; readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }

// ---------------------------------------------------------------- a) Zuordnen

type FirstKind = 'felder' | 'begriffe' | 'achsen' | 'verfahren' | 'merkmale' | 'bilder'
const TRIANGLE = 'Das Dreieck ordnet die Kunststoffe, aus denen man mit Draht druckt.'

function assign(rng: Rng): Part<FirstKind> | null {
  const kind = weighted<FirstKind>(rng, { felder: 4, begriffe: 3, achsen: 3, verfahren: 4, merkmale: 3, bilder: 3 })
  if (kind === 'felder' || kind === 'begriffe') {
    const list = subset(rng, PLASTICS, kind === 'felder' ? 4 : 2)
    const number = (row: string) => ({ title: row, question: `Welcher Kunststoff gehört an ${row}?` })
    return {
      kind,
      prompt: TRIANGLE,
      items: [
        ...rowItems(fieldStep(list), 'a-feld', HALF, number, { figure: pyramidId('fields') }),
        ...(kind === 'felder' ? [] : [
          openItem({
            id: 'a-begriffe', title: 'Aufbau', points: 1, question: 'Was heißt teilkristallin, was heißt amorph? Erkläre beides mit den langen Ketten, aus denen Kunststoffe bestehen.',
            keys: STRUCTURES.map((s) => [s.id, `${s.name}: ${s.why}`, HALF] as const),
            why: ex('Ordnen sich die Ketten in kleinen Bereichen regelmäßig an, heißt der Kunststoff teilkristallin. Ganz geordnet ist er nie. Liegen sie überall ungeordnet, heißt er amorph.', 'Zum Teil geordnet oder ganz ungeordnet.'),
            cards: [KUNSTSTOFFE],
          }),
        ]),
      ],
      form: `${kind}-${list.map((p) => p.id).join('-')}`,
    }
  }
  if (kind === 'achsen') {
    const step = axisStep()
    const picked = subset(rng, step.match!.rows.map((r) => r.id), 4)
    return { kind, prompt: TRIANGLE, items: rowItems(step, 'a-achse', HALF, (row) => ({ title: row, question: `Was gehört an ${row}?` }), { pick: picked, figure: pyramidId('axes') }), form: `achsen-${picked.join('-')}` }
  }
  if (kind === 'verfahren') {
    const by = rng.pick(['name', 'does'] as const)
    const { list, ids } = drawProcesses(rng, 4)
    return {
      kind,
      prompt: 'Additive Verfahren teilt man in Kategorien ein. Ordne zu.',
      items: rowItems(processStep(list, ids, by), 'a-verfahren', HALF, (row, i) => ({ title: `Verfahren ${i + 1}`, question: by === 'name' ? `Zu welcher Kategorie gehört ${row}?` : `Zu welcher Kategorie gehört das? „${row}.“` }), {
        explain: (id, row) => { const c = AM_CATEGORIES.find((x) => x.id === id)!; const p = list.find((x) => x.id === row)!; return ex(`${p.name}: ${p.does}. Das ist ${c.name}.`, `Das ist ${c.name}.`) },
      }),
      form: `verfahren-${by}-${list.map((p) => p.id).sort().join('-')}`,
    }
  }
  if (kind === 'merkmale') {
    const drawn = drawFeatures(rng, 2, 4)
    if (!drawn) return null
    return {
      kind,
      prompt: 'Jedes Merkmal ist für eine der Kategorien typisch.',
      items: rowItems(featureStep(drawn.list, drawn.ids), 'a-merkmal', HALF, (row, i) => ({ title: `Merkmal ${i + 1}`, question: `${row}.` }), {
        explain: (id, row) => { const c = AM_CATEGORIES.find((x) => x.id === id)!; const f = drawn.list.find((x) => x.id === row)!; return ex(`${c.name}. ${f.why}.`, `${c.name}.`) },
      }),
      form: `merkmale-${drawn.list.map((f) => f.id).sort().join('-')}`,
    }
  }
  const shown = rng.shuffle(AM_CATEGORIES).slice(0, 2)
  return {
    kind,
    prompt: 'Die Bilder zeigen zwei additive Verfahren.',
    items: shown.flatMap((c, i) => [
      stepItem(doesStep(rng, c), { id: `a-vorgang-${i + 1}`, points: HALF, title: `Bild ${i + 1}: Vorgang`, question: `Was geschieht in Bild ${i + 1}?`, figure: principleId(c.id) }),
      stepItem(categoryStep(rng, c, undefined, false), { id: `a-kategorie-${i + 1}`, points: HALF, title: `Bild ${i + 1}: Kategorie`, question: `Wie heißt die Kategorie aus Bild ${i + 1}?` }),
    ]),
    form: `bilder-${shown.map((c) => c.id).join('-')}`,
  }
}

// ---------------------------------------------------------------- b) Kosten

type SecondKind = 'preis' | 'stueck' | 'werkzeug' | 'kosten' | 'schneller' | 'lage'

function costs(rng: Rng, key: string, first: FirstKind): Part<SecondKind> | null {
  const kind = weighted<SecondKind>(rng, { preis: 4, stueck: 2, werkzeug: 3, kosten: 3, schneller: 2, lage: 2 })
  const part = rng.pick(LAYER_PARTS)
  if (kind === 'preis') {
    // Neben den leeren Feldern dürfen keine Namen stehen, neben den leeren Achsen auch nicht „oben teurer“
    if (first === 'achsen') return null
    const triangle = first === 'felder' || first === 'begriffe'
    const [high, low] = (['hoch', 'einfach'] as const).map((t) => rng.pick(PLASTICS.filter((p) => p.tier === t)).name)
    return {
      kind,
      prompt: triangle ? 'Dasselbe Teil wird aus einem Kunststoff ganz oben und aus einem ganz unten im Dreieck gedruckt. Das obere kostet deutlich mehr.' : `Dasselbe Teil wird aus ${high} und aus ${low} gedruckt. Aus ${high} kostet es deutlich mehr.`,
      items: [
        openItem({
          id: 'b-preis', title: 'Preis begründen', points: 2, question: 'Nenne zwei Gründe für den höheren Preis.',
          keys: [
            ['draht', 'Schon der Draht (das Filament) kostet je Kilogramm viel mehr', 1],
            ['waerme', 'Er wird erst bei höherer Temperatur weich genug, dafür braucht es eine bessere und teurere Maschine', 1],
            ['aufwand', 'Der Druck ist aufwendiger: Der Draht muss trocken bleiben, das Teil verzieht sich leichter, es gibt mehr Ausschuss', 1],
          ],
          note: 'Zwei Gründe genügen.',
          why: ex('Form und Druckweg sind gleich. Unterschiede gibt es nur beim Draht und bei dem, was die Maschine leisten muss.', 'Unterschiede gibt es nur beim Draht und bei der Maschine.'),
          cards: [KUNSTSTOFFE],
        }),
      ],
      form: triangle ? 'preis-dreieck' : `preis-${high}-${low}`,
    }
  }
  if (kind === 'stueck') {
    return {
      kind,
      prompt: 'Das Bild zeigt, was ein Teil je Stück kostet, wenn man mehr oder weniger davon herstellt.',
      items: [
        openItem({
          id: 'b-stueck', title: 'Kosten je Stück', points: 2, figure: curvesId(), question: 'Warum sinken die Kosten je Stück beim Spritzgießen so stark, beim Drucken aber kaum?',
          keys: [
            ['guss', 'Spritzgießen: Das teure Werkzeug bezahlt man nur einmal, die Kosten verteilen sich auf alle Stücke', 1],
            ['druck', 'Drucken: Es gibt kein Werkzeug zum Verteilen, jedes Stück braucht gleich viel Zeit an der Maschine und gleich viel Kunststoff', 1],
          ],
          why: ex('Kosten, die nur einmal anfallen, werden je Stück kleiner, je mehr man herstellt. Kosten, die bei jedem Stück anfallen, bleiben gleich.', 'Einmalige Kosten verteilen sich, Kosten je Stück bleiben.'),
          cards: [DRUCKKOSTEN],
        }),
      ],
      form: 'stueck',
    }
  }
  if (kind === 'werkzeug') {
    const t = drawTool(rng)
    const limit = ratToNumber(toolLimit(t.tool, rat(t.print), t.moulded))
    const below = rng.chance(0.5)
    const count = 50 * Math.round((limit * (below ? rng.pick([0.4, 0.5, 0.7]) : rng.pick([1.4, 1.8, 2.2]))) / 50)
    if (count < 100 || Math.abs(count / limit - 1) < 0.2) return null
    const step = limitStep(rng, t)
    if (!step) return null
    return {
      kind,
      prompt: `${toolText(t, part)} Die Preise sind erfunden.`,
      items: [
        stepItem(step, { id: 'b-grenze', points: 1 }),
        followItem(key, decideStep(rng, t, count), { id: 'b-entscheiden', points: 1, dependsOn: ['b-grenze'] }, (chosen, own) => {
          const mine = positive(chosen, 'b-grenze')
          return mine && Math.abs(count / mine - 1) > 0.02 ? decideStep(own, t, count, undefined, {}, mine) : null
        }),
      ],
      form: `werkzeug-${below ? 'unter' : 'ueber'}-${LAYER_PARTS.indexOf(part)}`,
    }
  }
  if (kind === 'kosten') {
    const j = drawJob(rng, true)
    const [machine, total] = [machineStep(rng, j), printCostStep(rng, j, undefined, machineCost(j))]
    if (!machine || !total) return null
    return {
      kind,
      prompt: `${jobText(j, part)} Die Preise sind erfunden.`,
      items: [
        stepItem(machine, { id: 'b-maschine', points: 1 }),
        followItem(key, total, { id: 'b-gesamt', points: 1, dependsOn: ['b-maschine'] }, (chosen, own) => {
          const mine = ownValue(chosen, 'b-maschine')
          return mine && printCostStep(own, j, undefined, mine)
        }),
      ],
      form: `kosten-${LAYER_PARTS.indexOf(part)}-${j.hours}`,
    }
  }
  if (kind === 'schneller') {
    const [t0, h0, nozzle] = [5 * rng.int(12, 60), rng.pick([0.1, 0.15, 0.2, 0.24, 0.3]), rng.pick([0.3, 0.4, 0.5, 0.6])]
    const max = LAYER_SHARE.max * nozzle
    const t = 5 * Math.round((t0 * rng.pick([0.4, 0.5, 0.6, 0.65, 0.75, 0.8])) / 5)
    const need = ratToNumber(layerFor(t0, h0, t))
    if (h0 >= max || h0 <= LAYER_SHARE.min * nozzle || Math.abs(need / max - 1) < 0.08 || need > 1) return null
    const [budget, edge] = [budgetStep(rng, { t0, h0, h: h0 }, t), edgeStep(rng, nozzle, 'max')]
    if (!budget || !edge) return null
    return {
      kind,
      prompt: `${part} wird mit Schichten von ${mm(h0)} in ${withUnit(t0, 'min')} gedruckt. Zeit an der Maschine kostet Geld, deshalb soll es schneller gehen. Die Düse hat ${mm(nozzle)} Durchmesser. ${RULE_TEXT}`,
      items: [
        stepItem(budget, { id: 'b-schicht', points: 1 }),
        stepItem(edge, { id: 'b-dickste', points: HALF }),
        followItem(key, verdictStep(rng, need <= max), { id: 'b-urteil', points: HALF, dependsOn: ['b-schicht', 'b-dickste'] }, (chosen, own) => {
          const [mine, limit] = [positive(chosen, 'b-schicht'), positive(chosen, 'b-dickste')]
          return mine && limit ? verdictStep(own, mine <= limit) : null
        }),
      ],
      form: `schneller-${need <= max ? 'geht' : 'zu-dick'}-${LAYER_PARTS.indexOf(part)}`,
    }
  }
  const c = drawBlock(rng)
  const seconds = rng.pick([6, 8, 9, 12, 15])
  const [stand, lie, saved] = c ? [poseLayersStep(rng, c, false), poseLayersStep(rng, c, true), changeTimeStep(rng, c, seconds)] : [null, null, null]
  if (!c || !stand || !lie || !saved) return null
  return {
    kind,
    prompt: `Eine Platte misst $${c.high} \\times ${c.mid} \\times ${c.low}\\,\\text{mm}$. Man kann sie aufrecht oder flach liegend drucken, mit einer Düse von ${mm(0.4)} und Schichten von ${mm(c.layer)}. Zeit an der Maschine kostet Geld.`,
    items: [
      stepItem(stand, { id: 'b-stehend', points: HALF }),
      stepItem(lie, { id: 'b-liegend', points: HALF }),
      followItem(key, saved, { id: 'b-gespart', points: 1, dependsOn: ['b-stehend', 'b-liegend'] }, (chosen, own) => {
        const [s, l] = [positive(chosen, 'b-stehend'), positive(chosen, 'b-liegend')]
        return s && l ? changeTimeStep(own, c, seconds, undefined, [s, l]) : null
      }),
    ],
    form: `lage-${c.layer}-${seconds}`,
  }
}

// ---------------------------------------------------------------- c) Kurze Frage

type ThirdKind = 'wahl' | 'stuetzen' | 'kunststoff' | 'vermeiden' | 'schichten' | 'stelle' | 'winkel'

// Was genauso gut ist: verwandte Verfahren und andere gute Lösungen für die Stelle
const ALSO_PROCESS: Partial<Readonly<Record<AmOfferId, string>>> = { fdm: 'FFF, das ist dasselbe', sla: 'DLP oder Polyjet', sls: 'MJF', slm: 'EBM', lmd: 'Auftragschweißen mit Draht' }
const ALSO_FIX: Partial<Readonly<Record<PrintSpotId, string>>> = {
  tropfen: 'oben ein flaches Dach mit Schrägen oder das Teil so drehen, dass die Bohrung senkrecht steht',
  mutter: 'einen Gewindeeinsatz aus Metall einschmelzen oder ganz durchbohren und außen eine Mutter ansetzen',
  wand: 'eine Düse wählen, deren Bahnen genau hineinpassen',
  bruecke: 'die Öffnung schmaler machen oder das Teil drehen',
  rand: 'das Teil auf den Kopf drehen, wenn dann nichts anderes übersteht',
  hohl: 'das Teil in zwei Hälften drucken und verbinden',
  schrift: 'eine größere Schrift oder eine feinere Düse nehmen',
  auflage: 'die erste Schicht mit einem breiten Rand drucken, den man später abschneidet',
}
const spotCard = (id: PrintSpotId) => (id === 'tropfen' || id === 'mutter' || id === 'spalt' ? LOECHER : id === 'wand' || id === 'schrift' || id === 'hohl' ? WAENDE : id === 'fase' || id === 'innen' ? KANTEN : id === 'auflage' ? LAGE : UEBERHANG)

function short(rng: Rng, key: string, first: FirstKind, second: SecondKind): Part<ThirdKind> | null {
  const kind = weighted<ThirdKind>(rng, { wahl: 4, stuetzen: 2, kunststoff: 3, vermeiden: 2, schichten: 1, stelle: 5, winkel: 2 })
  const triangle = first === 'felder' || first === 'begriffe' || first === 'achsen'
  // Verfahren in a) nennen, womit sie arbeiten: Das wäre die Antwort auf Wahl und Stützen. Neben dem Dreieck und neben dem Preis keine Frage nach dem Kunststoff
  if ((kind === 'wahl' || kind === 'stuetzen') && !triangle) return null
  if (kind === 'kunststoff' && (triangle || second === 'preis')) return null
  if (kind === 'schichten' && first === 'merkmale') return null
  // b) nennt dann schon „aufrecht oder flach“, das ist einer der Stichpunkte
  if (kind === 'vermeiden' && second === 'lage') return null
  const one = (item: ExamItem, prompt: string, form: string): Part<ThirdKind> => ({ kind, prompt, items: [item], form: `${kind}-${form}` })
  if (kind === 'wahl') {
    const c: AmCase = rng.pick(AM_CASES)
    const best = AM_OFFERS[c.best]
    const also = ALSO_PROCESS[c.best]
    return one(openItem({
      id: 'c-wahl', title: 'Verfahren wählen', points: 1, question: 'Welches additive Verfahren schlägst du vor? Begründe in einem Satz.',
      keys: [['verfahren', `${best.name}${also ? `. Auch richtig: ${also}` : ''}`, HALF], ['grund', `${best.plus}, genau das wird hier verlangt`, HALF]],
      note: 'Ein anderer Grund zählt, wenn er zu dem passt, was das Teil verlangt.',
      why: ex(`Lies zuerst, was das Teil als Wichtigstes verlangt, und streiche alles, was das nicht kann. Übrig bleibt ${best.name}.`, `${best.plus}.`), cards: [WAHL],
    }), c.text, c.id)
  }
  if (kind === 'stuetzen') {
    const [yes, no] = [rng.pick(SUPPORTS.filter((s) => s.needs)), rng.pick(SUPPORTS.filter((s) => !s.needs))]
    const [a, b] = [amProcess(yes.id).name, amProcess(no.id).name]
    return one(openItem({
      id: 'c-stuetzen', title: 'Stützen', points: 1, question: `${a} braucht dort Stützen, ${no.id === 'sand' ? 'beim Drucken von Sandformen braucht man keine' : `${b} nicht`}. Erkläre beides.`,
      keys: [['mit', `${a}: ${yes.why}`, HALF], ['ohne', `${b}: ${no.why}`, HALF]],
      why: ex('Entscheidend ist, was unter der ersten Schicht des Überhangs liegt. Luft und Flüssigkeit tragen nicht, ein volles Bett aus Pulver oder Sand trägt. Metall braucht trotzdem Stützen, weil es heiß ist und sich verzieht.', 'Es kommt darauf an, was unter dem Überhang liegt.'),
      cards: [WAHL, VERFAHREN],
    }), 'Ein Teil hat einen weiten, waagerechten Überhang.', `${yes.id}-${no.id}`)
  }
  if (kind === 'kunststoff') {
    const c = rng.pick(FILAMENT_CASES)
    const right = rng.pick(PLASTICS.filter((p) => p.tier === c.tier))
    return one(stepItem(tierChoice(rng, c, right), { id: 'c-kunststoff', points: 1, question: 'Welcher dieser Kunststoffe reicht aus und kostet am wenigsten?' }), `${c.text}. Gedruckt wird mit Kunststoffdraht.`, `${c.id}-${right.id}`)
  }
  if (kind === 'vermeiden') {
    return one(openItem({
      id: 'c-vermeiden', title: 'Ohne Stützen', points: 1, question: 'Nenne zwei Möglichkeiten, ohne Stützen auszukommen.',
      keys: [
        ['form', 'Die Form ändern: Unterseiten so steil zeichnen, dass sie sich selbst tragen, zum Beispiel eine Fase statt einer waagerechten Kante', HALF],
        ['drehen', 'Das Teil anders auf das Druckbett legen', HALF],
        ['teilen', 'Das Teil in zwei Stücke teilen, die einzeln ohne Stützen gelingen, und sie danach verbinden', HALF],
        ['bohrung', 'Liegende Bohrungen als Tropfen mit der Spitze nach oben zeichnen', HALF],
        ['kurz', 'Brücken und Auskragungen so kurz halten, dass der Drucker sie frei schafft', HALF],
        ['pulver', 'Ein Verfahren mit Kunststoffpulver nehmen, dort trägt das lose Pulver das Teil', HALF],
      ],
      note: 'Zwei davon genügen.',
      why: ex('Stützen kosten Zeit und Kunststoff, und man muss sie wieder abbrechen. Darum ändert man zuerst die Form oder die Lage.', 'Erst Form und Lage ändern, dann erst stützen.'), cards: [VERMEIDEN],
    }), 'Ein Teil wird aus Kunststoffdraht gedruckt und bräuchte an mehreren Stellen Stützen.', 'moeglich')
  }
  if (kind === 'schichten') {
    const thing = rng.pick(['Ein Haken', 'Eine Lasche', 'Ein Hebel', 'Ein Haltebügel'])
    return one(openItem({
      id: 'c-schichten', title: 'Schichten und Kraft', points: 1, question: 'Wie sollen die Schichten zur Kraft liegen, und warum?',
      keys: [['lage', 'Die Kraft soll entlang der Schichten ziehen, nicht quer dazu', HALF], ['grund', 'Zwischen den Schichten haftet der Kunststoff schwächer, dort reißt das Teil zuerst', HALF]],
      why: ex('Der neue Strang trifft auf eine Schicht, die schon abgekühlt ist, und verbindet sich nicht ganz mit ihr. Zieht die Kraft quer dazu, muss genau diese Verbindung alles halten.', 'Zwischen den Schichten hält das Teil am wenigsten.'), cards: [LAGE],
    }), `${thing} wird aus Kunststoffdraht gedruckt und später stark auf Zug belastet.`, thing)
  }
  if (kind === 'stelle') {
    // „auf die große Fläche legen“ steht schon in b), wenn es dort um die Lage geht
    const s = rng.pick(PRINT_SPOTS.filter((x) => !(second === 'lage' && x.id === 'auflage')))
    const also = ALSO_FIX[s.id]
    return one(openItem({
      id: 'c-stelle', title: s.name, points: 1, figure: printSpotId(s.id, 'schlecht'), solution: printSpotId(s.id, 'gut'), question: 'Was ist an dieser Stelle ungünstig, und wie zeichnest du sie besser?',
      keys: [['mangel', s.id === 'spalt' ? `${s.flaw} und verschweißen beim Drucken` : s.flaw, HALF], ['abhilfe', `${s.fix}${also ? `. Auch richtig: ${also}` : ''}`, HALF]],
      why: s.why, cards: [spotCard(s.id)],
    }), `Das Bild zeigt eine Stelle an einem Druckteil.${s.given ? ` ${s.given}.` : ''}`, s.id)
  }
  const limit = rng.pick([35, 40, 50, 55])
  const [h, w] = [rng.int(8, 45), rng.int(8, 45)]
  const alpha = Math.round(((Math.atan2(h, w) * 180) / Math.PI) * 10) / 10
  if (Math.abs(alpha - limit) < 4 || Math.abs(90 - alpha - limit) < 4 || h === w || alpha < 15 || alpha > 75) return null
  const angle = inclineStep(rng, h, w)
  if (!angle) return null
  const thing = rng.pick(['Ein Griff', 'Ein Trichter', 'Ein Lampenschirm', 'Eine Schale'])
  return {
    kind,
    prompt: `${thing} wird nach oben breiter: Auf ${mm(h)} Höhe steht die Schräge ${mm(w)} vor.`,
    items: [
      stepItem(angle, { id: 'c-winkel', points: HALF, figure: angle.figure! }),
      followItem(key, judgeStep(rng, alpha, limit), { id: 'c-urteil', points: HALF, dependsOn: ['c-winkel'] }, (chosen, own) => {
        const mine = positive(chosen, 'c-winkel')
        return mine && mine < 90 && Math.abs(mine - limit) >= 1 && Math.abs(90 - mine - limit) >= 1 && Math.abs(mine - 45) >= 1 ? judgeStep(own, mine, limit) : null
      }),
    ],
    form: `winkel-${alpha > limit ? 'frei' : 'stuetze'}-${limit}`,
  }
}

// ---------------------------------------------------------------- ganze Aufgabe

const part = (id: string, p: Part<string>): ExamPart => ({ id, prompt: p.prompt, points: p.items.reduce((total, x) => total + x.points, 0), items: p.items })

const attempt = (rng: Rng, key: string): ExamTask | null => {
  const a = assign(rng)
  const b = a && costs(rng, key, a.kind)
  const c = a && b && short(rng, key, a.kind, b.kind)
  if (!a || !b || !c) return null
  return {
    title: 'Additive Fertigung',
    intro: 'Drei Teile zum 3D-Druck. Sie hängen nicht voneinander ab.',
    givenLatex: '',
    note: '',
    parts: [part('a', a), part('b', b), part('c', c)],
    form: `kon5|${a.form}|${b.form}|${c.form}`,
  }
}

// Klausuraufgabe 5 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask5 = examBuilder(5, attempt)
