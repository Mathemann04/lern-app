import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { euroTex, numberTex } from '../format.ts'
import { COST_FACTORS, COUNTS, GOALS, GOAL_NAME, type Goal, OCCASIONS, OCCASION_CASES, type OccasionCase, type Option, type ReasonKind, SELECTION_CASES, SELECTION_STEPS, type SelectionCase, TRADES, type Trade, betterGoals, cheapest, fits, optionsOf, selectionTableId, totalCost, triangleId, worseGoals } from '../selection.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap, subset } from './shared.ts'

// Verfahren auswählen und abwägen (M15 Schritt 1b), alles aus selection.ts:
// - anlass-zuordnen, anlass-finden: Fälle und Anlässe für ein neues Verfahren
// - auswahl-ablauf: Schritte bis zur Entscheidung ordnen
// - menge-wahl, auswahl-tabelle: mit Zahlen wählen; erst ausschließen, was nicht geht, dann Kosten für die Stückzahl vergleichen
// - dreieck-preis, dreieck-wirkung, dreieck-wunsch: Womit bezahlt man eine Verbesserung?

const hasFocus = (steps: readonly GuidedStep[], focus?: string) =>
  !focus || steps.some((s) => s.choices.some((c) => c.errorRuleId === focus) || s.match?.rows.some((r) => r.traps.some((t) => t.errorRuleId === focus)) || s.order?.traps.some((t) => t.errorRuleId === focus))

// ---------------------------------------------------------------- Anlässe

// Denkfehler, wenn jemand den Fall c für den Anlass chosen hält
export function occasionMixup(c: OccasionCase, chosen: ReasonKind): { mis: string; why: Explanation } {
  const why = ex(`${OCCASIONS[chosen].test} Lies den Fall noch einmal: Was genau ist neu?`, OCCASIONS[chosen].test)
  if (c.kind === 'keiner') return { mis: 'kon-mis-pr-anlass-fremd', why }
  if (chosen === 'keiner') return { mis: 'kon-mis-pr-nur-neu', why }
  return { mis: 'kon-mis-pr-anlass-verwechselt', why }
}

const anlassZuordnen: KonGenerator = {
  kind: 'anlass-zuordnen',
  part: 'wahl',
  weights: { 1: 2, 2: 1.5 },
  errors: ['kon-mis-pr-anlass-verwechselt', 'kon-mis-pr-anlass-fremd', 'kon-mis-pr-nur-neu'],
  generate(level, rng, ref, focus) {
    const kinds: readonly ReasonKind[] = level === 1 ? ['neu', 'geaendert', 'menge', 'technik'] : ['neu', 'geaendert', 'menge', 'technik', 'keiner']
    const cases = kinds.map((k) => rng.pick(OCCASION_CASES.filter((c) => c.kind === k)))
    const rows: MatchRow[] = rng.shuffle(cases).map((c) => ({
      id: c.id,
      content: c.text,
      answer: c.kind,
      traps: kinds.filter((k) => k !== c.kind).map((k) => {
        const m = occasionMixup(c, k)
        return rowTrap(k, m.mis, m.why)
      }),
    }))
    const step: GuidedStep = {
      id: 'anlass',
      title: 'Anlässe',
      question: level === 1 ? 'Warum muss der Betrieb sein Fertigungsverfahren neu wählen? Ordne zu.' : 'Ist das ein Anlass, das Fertigungsverfahren neu zu wählen? Ordne zu.',
      choices: [],
      match: { rows, targets: rng.shuffle(kinds.map((k) => ({ id: k, content: OCCASIONS[k].name }))) },
      hint: 'Frag dich: Gibt es das Produkt schon? Ist das Teil anders? Braucht man mehr davon?',
      explanation: ex(kinds.map((k) => `${OCCASIONS[k].name}: ${OCCASIONS[k].why}`).join('\n'), 'Neues Produkt, geändertes Teil, mehr Stück oder veraltete Technik.'),
      cards: ['kon-anlaesse'],
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Anlässe für ein neues Verfahren',
        steps: [step],
        cards: ['kon-anlaesse'],
        resultQuestion: 'Die Anlässe:',
        resultText: rows.map((r) => `${r.content}: ${OCCASIONS[r.answer as ReasonKind].name}`).join('\n'),
      },
      form: `anlass-zuordnen:${level}:${cases.map((c) => c.id).join('-')}`,
      substance: `anlass-${cases[0].id}`,
    }
  },
}

const anlassFinden: KonGenerator = {
  kind: 'anlass-finden',
  part: 'wahl',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-pr-anlass-verwechselt', 'kon-mis-pr-anlass-fremd', 'kon-mis-pr-nur-neu'],
  generate(level, rng, ref, focus) {
    const asked: ReasonKind = level === 1 ? rng.pick(['neu', 'geaendert', 'menge', 'technik'] as const) : rng.pick(['menge', 'technik', 'keiner', 'keiner'] as const)
    const right = rng.pick(OCCASION_CASES.filter((c) => c.kind === asked))
    const kinds = (['neu', 'geaendert', 'menge', 'technik', 'keiner'] as const).filter((k) => k !== asked)
    const wrong = rng.shuffle(kinds).map((k): KonWrong => {
      const c = rng.pick(OCCASION_CASES.filter((x) => x.kind === k))
      const why = ex(`Hier ist es anders: ${OCCASIONS[k].why}`, `${OCCASIONS[k].why}`)
      return { content: c.text, mis: asked === 'keiner' ? 'kon-mis-pr-nur-neu' : k === 'keiner' ? 'kon-mis-pr-anlass-fremd' : 'kon-mis-pr-anlass-verwechselt', why }
    })
    const step: GuidedStep = {
      id: 'anlass-finden',
      title: 'Fall finden',
      question: asked === 'keiner' ? 'In welchem Fall kann der Betrieb bei seinem Fertigungsverfahren bleiben, ohne neu zu wählen?' : `Welcher Fall gehört zum Anlass „${OCCASIONS[asked].name}“?`,
      choices: konChoices(rng, { content: right.text }, wrong, focus),
      hint: 'Prüfe je Fall: Ist das Produkt neu, das Teil anders, die Menge größer oder die Technik veraltet?',
      explanation: ex(OCCASIONS[asked].why, OCCASIONS[asked].why),
      cards: ['kon-anlaesse'],
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Anlässe für ein neues Verfahren',
        steps: [step],
        cards: ['kon-anlaesse'],
        resultQuestion: `${OCCASIONS[asked].name}:`,
        resultText: `${right.text}. ${OCCASIONS[asked].why}`,
      },
      form: `anlass-finden:${level}:${right.id}`,
      substance: `anlass-${asked}`,
    }
  },
}

// ---------------------------------------------------------------- Ablauf

const ablauf: KonGenerator = {
  kind: 'auswahl-ablauf',
  part: 'wahl',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-pr-ablauf', 'kon-mis-pr-preis-zuerst'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(SELECTION_CASES)
    const needed = ['anforderungen', 'streichen', 'vergleichen']
    const others = SELECTION_STEPS.filter((s) => !needed.includes(s.id))
    const chosen = new Set([...needed, ...subset(rng, others, level === 1 ? 2 : 4).map((s) => s.id)])
    const items = SELECTION_STEPS.filter((s) => chosen.has(s.id))
    const ids = items.map((s) => s.id)
    let start = rng.shuffle(ids)
    if (start.join() === ids.join()) start = [...start].reverse()
    const step: GuidedStep = {
      id: 'ablauf',
      title: 'Weg zum Verfahren',
      question: `Für ${accusative(c)} sucht der Betrieb ein Verfahren. Bringe die Schritte in eine sinnvolle Reihenfolge.`,
      choices: [],
      order: {
        items: items.map((s) => ({ id: s.id, content: s.text })),
        start,
        first: 'zuerst',
        last: 'zuletzt',
        traps: [
          { kind: 'swap', before: 'vergleichen', after: 'streichen', errorRuleId: 'kon-mis-pr-preis-zuerst', whyWrong: ex('Du vergleichst Kosten, bevor klar ist, was technisch überhaupt geht. Diese Rechnung wäre oft umsonst.', 'Was technisch nicht geht, muss man nicht berechnen.') },
          { kind: 'swap', before: 'streichen', after: 'anforderungen', errorRuleId: 'kon-mis-pr-ablauf', whyWrong: ex('Woran merkt man, dass ein Verfahren nicht passt? Dafür muss etwas anderes schon feststehen.', 'Woran misst man, ob ein Verfahren passt?') },
          ...(chosen.has('entscheiden') ? [{ kind: 'swap' as const, before: 'entscheiden', after: 'vergleichen', errorRuleId: 'kon-mis-pr-ablauf', whyWrong: ex('Hier fällt die Entscheidung, bevor verglichen wurde. Worauf stützt sie sich dann?', 'Worauf stützt sich die Entscheidung?') }] : []),
        ],
      },
      hint: 'Prüfe bei jedem Schritt: Was muss man dafür schon wissen?',
      explanation: ex(items.map((s, i) => `${i + 1}. ${s.text}. ${s.why}`).join('\n'), 'Erst wissen, was das Teil braucht, dann streichen, was nicht geht, dann vergleichen.'),
      cards: ['kon-auswahl'],
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: `Verfahren wählen: ${c.part}`,
        steps: [step],
        cards: ['kon-auswahl'],
        resultQuestion: 'Der Weg zum Verfahren:',
        resultText: items.map((s, i) => `${i + 1}. ${s.text}`).join('\n'),
      },
      form: `auswahl-ablauf:${level}:${c.id}:${ids.join('-')}`,
      substance: `ablauf-${c.id}`,
    }
  },
}

// „den Halter“, „das Zahnrad“, „die Kappe“
const accusative = (c: SelectionCase) => c.the.replace(/^der /, 'den ')

// ---------------------------------------------------------------- Mit Zahlen wählen

const countText = (n: number) => `$${numberTex(n)}$ Stück`
const costLine = (o: Option, n: number) => `${o.name}: $${numberTex(o.setup)} + ${numberTex(n)} \\cdot ${numberTex(o.unit)} = ${numberTex(totalCost(o, n))}$, also ${euroTex(totalCost(o, n))}`
// Werkzeugkosten je Teil; unter einem halben Cent stünde sonst „0 €“ da
const perPart = (o: Option, n: number) => (o.setup / n < 0.005 ? 'weniger als ein Cent' : euroTex(o.setup / n, 2))

// Warum ein Verfahren bei n Stück nicht das günstigste ist
function costWrong(o: Option, best: Option, c: SelectionCase, n: number): KonWrong {
  if (!fits(o, c)) return { content: o.name, mis: 'kon-mis-pr-preis-zuerst', why: ex(`Vergleiche die Genauigkeit: Gebraucht werden ±${`$${numberTex(c.needs)}\\,\\text{mm}$`}. Der Preis hilft nicht, wenn das Teil am Ende nicht passt.`, 'Wird das Teil damit genau genug?') }
  // Das Werkzeug allein ist nur dann ein Gegengrund, wenn es schon mehr kostet als die beste Lösung insgesamt
  if (o.setup > best.setup && o.setup <= totalCost(best, n)) return { content: o.name, mis: 'kon-mis-pr-werkzeug-wenig', why: ex(`Zähle zusammen: ${euroTex(o.setup)} für Werkzeug und Einrichten, dazu ${countText(n)} zu je ${euroTex(o.unit)}. Mach dasselbe bei den anderen.`, 'Rechne Werkzeug und alle Stücke zusammen.') }
  if (o.setup > best.setup) return { content: o.name, mis: 'kon-mis-pr-werkzeug-wenig', why: ex(`Hier kostet das Werkzeug allein schon ${euroTex(o.setup)}. Verteile das auf ${countText(n)} und vergleiche.`, `Das Werkzeug kostet allein schon ${euroTex(o.setup)}.`) }
  return { content: o.name, mis: 'kon-mis-pr-menge-egal', why: ex(`Der Einstieg ist billig, aber jedes Stück kostet ${euroTex(o.unit)}. Nimm das mal mit ${countText(n)}.`, `Jedes Stück kostet hier ${euroTex(o.unit)}. Wie viele sind es?`) }
}

function costStep(rng: Rng, id: string, question: string, options: readonly Option[], c: SelectionCase, n: number, extra: readonly KonWrong[], figure: string, focus?: string): GuidedStep {
  const best = cheapest(options, c, n)!
  const usable = options.filter((o) => fits(o, c))
  return {
    id,
    title: 'Kosten vergleichen',
    question,
    choices: konChoices(rng, { content: best.name }, [...options.filter((o) => o !== best).map((o) => costWrong(o, best, c, n)), ...extra], focus),
    hint: 'Rechne für jedes Verfahren: einmalige Kosten plus Stückzahl mal Kosten je Stück.',
    explanation: ex(usable.map((o) => costLine(o, n)).join('\n'), `${best.name} ist mit ${euroTex(totalCost(best, n))} am günstigsten.`),
    cards: ['kon-stueckzahl'],
    figure,
  }
}

const mengeWahl: KonGenerator = {
  kind: 'menge-wahl',
  part: 'wahl',
  weights: { 1: 2 },
  errors: ['kon-mis-pr-werkzeug-wenig', 'kon-mis-pr-menge-egal'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(SELECTION_CASES)
    const factor = rng.pick(COST_FACTORS)
    const all = optionsOf(c, factor)
    // nur die geeigneten Verfahren, die Genauigkeit ist hier noch kein Thema
    const rows = rng.shuffle(all.map((_, i) => i).filter((i) => fits(all[i], c)))
    const options = rows.map((i) => all[i])
    const small = rng.pick(COUNTS.filter((n) => n <= 20 && cheapest(options, c, n)))
    const large = rng.pick(COUNTS.filter((n) => n >= 20000 && cheapest(options, c, n)))
    const [first, second] = rng.chance(0.5) ? [small, large] : [large, small]
    const never: KonWrong = { content: 'Das ist egal, die Menge spielt keine Rolle', mis: 'kon-mis-pr-menge-egal' }
    const figure = selectionTableId(c, factor, rows, true)
    const steps = [
      costStep(rng, 'menge-1', `Gebraucht werden ${countText(first)}. Welches Verfahren ist am günstigsten?`, options, c, first, [never], figure, focus),
      costStep(rng, 'menge-2', `Und bei ${countText(second)}?`, options, c, second, [never], figure, focus),
    ]
    if (steps.some((s) => s.choices.length < 4) || !hasFocus(steps, focus)) return null
    const [a, b] = [cheapest(options, c, small)!, cheapest(options, c, large)!]
    return {
      task: {
        ref,
        instruction: `Verfahren wählen: ${c.part}`,
        note: 'Die Zahlen gelten nur für diese Aufgabe.',
        steps,
        cards: ['kon-stueckzahl'],
        resultQuestion: 'Die Menge entscheidet mit:',
        resultText: `${countText(small)}: ${a.name}, denn das Werkzeug kostet wenig\n${countText(large)}: ${b.name}, denn jedes einzelne Stück kostet wenig`,
      },
      form: `menge-wahl:${level}:${c.id}:${factor}:${first < second ? 'auf' : 'ab'}`,
      substance: `menge-${c.id}`,
    }
  },
}

const tabelle: KonGenerator = {
  kind: 'auswahl-tabelle',
  part: 'wahl',
  weights: { 2: 1.5, 3: 4 },
  errors: ['kon-mis-pr-preis-zuerst', 'kon-mis-pr-werkzeug-wenig', 'kon-mis-pr-menge-egal'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(SELECTION_CASES)
    const factor = rng.pick(COST_FACTORS)
    const all = optionsOf(c, factor)
    const rows = rng.shuffle(all.map((_, i) => i))
    const options = rows.map((i) => all[i])
    const out = options.find((o) => !fits(o, c))!
    const clear = COUNTS.filter((n) => cheapest(options, c, n))
    const n = rng.pick(clear)
    const figure = selectionTableId(c, factor, rows)
    const exclude: GuidedStep = {
      id: 'ausschliessen',
      title: 'Erst die Technik',
      question: `Gebraucht wird eine Genauigkeit von ±$${numberTex(c.needs)}\\,\\text{mm}$. Welches Verfahren scheidet aus?`,
      choices: konChoices(
        rng,
        { content: out.name },
        options.filter((o) => o !== out).map((o): KonWrong => ({ content: o.name, mis: 'kon-mis-pr-preis-zuerst', why: ex(`Dieses Verfahren schafft ±$${numberTex(o.tolerance)}\\,\\text{mm}$. Ob es zu teuer ist, prüft man erst später.`, `Es schafft ±$${numberTex(o.tolerance)}\\,\\text{mm}$. Die Kosten kommen später.`) })),
        focus,
      ),
      hint: 'Je kleiner die Zahl in der Spalte „Genauigkeit“, desto genauer wird das Teil.',
      explanation: ex(`${out.name} schafft nur ±$${numberTex(out.tolerance)}\\,\\text{mm}$, das ist gröber als ±$${numberTex(c.needs)}\\,\\text{mm}$. Da helfen auch niedrige Kosten nicht.`, `${out.name} ist mit ±$${numberTex(out.tolerance)}\\,\\text{mm}$ zu ungenau.`),
      cards: ['kon-auswahl'],
      figure,
    }
    const steps: GuidedStep[] = [exclude, costStep(rng, 'kosten', `Gebraucht werden ${countText(n)}. Welches Verfahren wählst du?`, options, c, n, [], figure, focus)]
    let other = 0
    if (level === 3) {
      const best = cheapest(options, c, n)!
      const changed = clear.filter((m) => cheapest(options, c, m) !== best && (m >= 10 * n || n >= 10 * m))
      if (changed.length === 0) return null
      other = rng.pick(changed)
      const next = cheapest(options, c, other)!
      steps.push(costStep(rng, 'andere-menge', `Nun werden ${other > n ? '' : 'nur noch '}${countText(other)} gebraucht. Welches Verfahren wählst du jetzt?`, options, c, other, [], figure, focus))
      const more = other > n
      steps.push({
        id: 'warum',
        title: 'Warum der Wechsel?',
        question: `Warum passt jetzt ${next.name} besser als ${best.name}?`,
        choices: konChoices(
          rng,
          { content: more ? 'Das teure Werkzeug verteilt sich auf viel mehr Teile' : 'Für so wenige Teile lohnt sich das teure Werkzeug nicht' },
          [
            { content: more ? 'Das Werkzeug wird billiger, wenn man mehr Teile bestellt' : 'Das Werkzeug wird teurer, wenn man weniger Teile bestellt', mis: 'kon-mis-pr-menge-egal', why: ex('Der Preis des Werkzeugs steht in der Tabelle und ändert sich nicht. Was sich ändert, ist sein Anteil an jedem Teil.', 'Der Preis des Werkzeugs bleibt gleich.') },
            { content: `${best.name} wird bei dieser Menge zu ungenau`, mis: 'kon-mis-pr-preis-zuerst', why: ex('Wie genau ein Verfahren ist, hängt nicht an der Stückzahl. Die Technik war schon geprüft.', 'Die Genauigkeit hängt nicht an der Menge.') },
            { content: more ? 'Bei großen Mengen zählen nur noch die Kosten für das Werkzeug' : 'Bei kleinen Mengen zählen nur noch die Kosten je Stück', mis: 'kon-mis-pr-werkzeug-wenig', why: ex('Es ist gerade umgekehrt. Rechne beide Teile der Kosten für diese Menge aus und vergleiche sie.', 'Es ist gerade umgekehrt. Rechne nach.') },
          ],
          focus,
        ),
        hint: 'Werkzeugkosten durch Stückzahl: Wie viel entfällt auf ein Teil?',
        explanation: ex(
          `${best.name}: ${euroTex(best.setup)} Werkzeug, verteilt auf ${countText(other)}, das sind ${perPart(best, other)} je Teil. ${next.name}: ${perPart(next, other)} je Teil. Dazu kommen ${euroTex(best.unit)} bzw. ${euroTex(next.unit)} für jedes Stück.`,
          more ? 'Je mehr Teile, desto weniger Werkzeugkosten trägt jedes.' : 'Wenige Teile müssten das ganze Werkzeug bezahlen.',
        ),
        cards: ['kon-stueckzahl'],
        figure,
      })
    }
    if (steps.some((s) => s.choices.length < 4) || !hasFocus(steps, focus)) return null
    const line = (m: number) => `${countText(m)}: ${cheapest(options, c, m)!.name}, ${euroTex(totalCost(cheapest(options, c, m)!, m))}`
    return {
      task: {
        ref,
        instruction: `Verfahren wählen: ${c.part}`,
        note: 'Die Zahlen gelten nur für diese Aufgabe.',
        steps,
        cards: ['kon-auswahl', 'kon-stueckzahl'],
        resultQuestion: 'Die Wahl:',
        resultText: `Zu ungenau: ${out.name}\n${line(n)}${level === 3 ? `\n${line(other)}` : ''}`,
      },
      form: `auswahl-tabelle:${level}:${c.id}:${factor}:${n}${level === 3 ? `:${other}` : ''}`,
      substance: `tabelle-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Zeit, Kosten, Qualität

const goalsText = (goals: readonly Goal[]) => goals.map((g) => GOAL_NAME[g]).join(' und ')
const PRICES: readonly { readonly id: string; readonly goals: readonly Goal[]; readonly name: string }[] = [
  { id: 'zk', goals: ['zeit', 'kosten'], name: 'mit Zeit und Geld' },
  { id: 'q', goals: ['qualitaet'], name: 'mit Qualität' },
  { id: 'k', goals: ['kosten'], name: 'nur mit Geld' },
  { id: 'z', goals: ['zeit'], name: 'nur mit Zeit' },
]
const priceOf = (t: Trade) => PRICES.find((p) => p.goals.join() === worseGoals(t).join())!
const TRADE_CARDS = ['kon-dreieck']

// Rückmeldung, wenn jemand den Preis chosen für die Maßnahme t nennt
function priceMixup(t: Trade, chosen: (typeof PRICES)[number]): { mis: string; why: Explanation } {
  const wrongly = chosen.goals.find((g) => t.effects[g] >= 0)
  if (wrongly) return { mis: 'kon-mis-pr-wirkung', why: ex(`${GOAL_NAME[wrongly]}: Hier wird durch die Maßnahme nichts schlechter. Stell dir vor, was sich in der Werkstatt ändert.`, `${GOAL_NAME[wrongly]}: Hier wird nichts schlechter.`) }
  return { mis: 'kon-mis-pr-alles-besser', why: ex('Das ist noch nicht der ganze Preis. Geh Zeit, Kosten und Qualität einzeln durch: Was wird außerdem schlechter?', 'Das ist noch nicht der ganze Preis.') }
}

const dreieckPreis: KonGenerator = {
  kind: 'dreieck-preis',
  part: 'dreieck',
  weights: { 1: 2, 2: 1.5 },
  errors: ['kon-mis-pr-wirkung', 'kon-mis-pr-alles-besser'],
  generate(level, rng, ref, focus) {
    const shown = rng.shuffle(TRADES).slice(0, level === 1 ? 4 : 5)
    const prices = PRICES.filter((p) => level === 2 || p.id !== 'z' || shown.some((t) => priceOf(t).id === 'z'))
    const used = new Set(shown.map((t) => priceOf(t).id))
    if (used.size < 3 || [...used].some((id) => shown.filter((t) => priceOf(t).id === id).length > 2)) return null
    const rows: MatchRow[] = shown.map((t) => ({
      id: t.id,
      content: t.text,
      answer: priceOf(t).id,
      traps: prices.filter((p) => p !== priceOf(t)).map((p) => {
        const m = priceMixup(t, p)
        return rowTrap(p.id, m.mis, m.why)
      }),
    }))
    const step: GuidedStep = {
      id: 'preis',
      title: 'Womit bezahlt man?',
      question: 'Jede Maßnahme verbessert etwas. Womit bezahlt man dafür? Ordne zu.',
      choices: [],
      match: { rows, targets: rng.shuffle(prices.map((p) => ({ id: p.id, content: p.name }))) },
      hint: 'Stell dir die Maßnahme vor: Kommt Arbeit dazu? Kostet sie mehr? Wird das Teil schlechter?',
      explanation: ex(shown.map((t) => `${t.text}: ${t.because}`).join('\n'), `${shown.map((t) => `${t.text}: ${priceOf(t).name}`).join('. ')}.`),
      cards: TRADE_CARDS,
    }
    if (!hasFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Zeit, Kosten und Qualität',
        steps: [step],
        cards: TRADE_CARDS,
        resultQuestion: 'Der Preis der Maßnahmen:',
        resultText: shown.map((t) => `${t.text}: ${priceOf(t).name}`).join('\n'),
        resultFigure: triangleId(),
      },
      form: `dreieck-preis:${level}:${shown.map((t) => t.id).sort().join('-')}`,
      substance: `preis-${shown[0].id}`,
    }
  },
}

const EFFECT_NAMES = [
  { id: 'besser', effect: 1, name: 'besser' },
  { id: 'gleich', effect: 0, name: 'etwa gleich' },
  { id: 'schlechter', effect: -1, name: 'schlechter' },
] as const

export function effectStep(rng: Rng, t: Trade): GuidedStep {
  const rows: MatchRow[] = rng.shuffle([...GOALS]).map((g) => {
    const right = EFFECT_NAMES.find((e) => e.effect === t.effects[g])!
    return {
      id: g,
      content: GOAL_NAME[g],
      answer: right.id,
      traps: EFFECT_NAMES.filter((e) => e !== right).map((e) => rowTrap(e.id, e.effect === 1 && right.effect === -1 ? 'kon-mis-pr-alles-besser' : 'kon-mis-pr-wirkung')),
    }
  })
  return {
    id: `wirkung-${t.id}`,
    title: 'Wirkung',
    question: `Maßnahme: ${t.text}. Was wird dadurch besser, was schlechter?`,
    choices: [],
    match: { rows, targets: EFFECT_NAMES.map((e) => ({ id: e.id, content: e.name })) },
    hint: 'Bei Zeit und Kosten heißt besser: weniger davon.',
    explanation: ex(t.because, GOALS.map((g) => `${GOAL_NAME[g]}: ${EFFECT_NAMES.find((e) => e.effect === t.effects[g])!.name}`).join(', ') + '.'),
    cards: TRADE_CARDS,
  }
}

const dreieckWirkung: KonGenerator = {
  kind: 'dreieck-wirkung',
  part: 'dreieck',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-pr-wirkung', 'kon-mis-pr-alles-besser'],
  generate(level, rng, ref, focus) {
    const t = rng.pick(TRADES)
    // Vertiefung: dazu eine zweite Maßnahme mit anderer Wirkung
    const second = level === 2 ? rng.pick(TRADES.filter((x) => priceOf(x) !== priceOf(t))) : null
    const steps = [effectStep(rng, t), ...(second ? [effectStep(rng, second)] : [])]
    if (!hasFocus(steps, focus)) return null
    const said = (x: Trade) => `${x.text}: besser bei ${goalsText(betterGoals(x))}, schlechter bei ${goalsText(worseGoals(x))}`
    return {
      task: {
        ref,
        instruction: 'Zeit, Kosten und Qualität',
        steps,
        cards: TRADE_CARDS,
        resultQuestion: 'Die Wirkung:',
        resultText: [t, ...(second ? [second] : [])].map(said).join('\n'),
        resultFigure: triangleId(second ?? t),
      },
      form: `dreieck-wirkung:${level}:${t.id}${second ? `:${second.id}` : ''}`,
      substance: `wirkung-${t.id}`,
    }
  },
}

// Wunsch: goal soll besser werden, hold darf nicht schlechter werden, das Dritte ist nicht so wichtig
type Wish = { readonly goal: Goal; readonly hold: Goal; readonly text: string }
const WISHES: readonly Wish[] = [
  { goal: 'zeit', hold: 'qualitaet', text: 'Der Kunde braucht die Teile dringend. Er zahlt auch mehr, aber sie müssen so gut sein wie immer' },
  { goal: 'zeit', hold: 'qualitaet', text: 'Eine Anlage steht still, viele Ersatzteile müssen schnell her. Geld ist zweitrangig, schlechter dürfen sie nicht werden' },
  { goal: 'kosten', hold: 'qualitaet', text: 'Der Kunde hat viel Zeit, will aber sparen. Schlechter dürfen die Teile nicht werden' },
  { goal: 'qualitaet', hold: 'qualitaet', text: 'Die Teile sind zu grob, der Kunde beschwert sich. Er wartet länger und zahlt mehr, wenn sie nur besser werden' },
  { goal: 'qualitaet', hold: 'qualitaet', text: 'Für ein Flugzeug reicht die übliche Güte nicht. Zeit und Geld sind genug da' },
  { goal: 'zeit', hold: 'kosten', text: 'Für ein Probestück muss es schnell und billig gehen. Schön muss es nicht sein' },
]

const wunsch: KonGenerator = {
  kind: 'dreieck-wunsch',
  part: 'dreieck',
  weights: { 2: 1.5, 3: 3 },
  errors: ['kon-mis-pr-wirkung', 'kon-mis-pr-qualitaet-max', 'kon-mis-pr-alles-besser'],
  generate(level, rng, ref, focus) {
    const w = rng.pick(WISHES)
    const good = (t: Trade) => t.effects[w.goal] > 0 && t.effects[w.hold] >= 0
    const right = rng.pick(TRADES.filter(good))
    const bad = rng.shuffle(TRADES.filter((t) => !good(t)))
    // verschiedene Gründe zuerst
    const kinds = new Set<string>()
    const wrong = bad.filter((t) => !kinds.has(priceOf(t).id) && kinds.add(priceOf(t).id))
    for (const t of bad) if (wrong.length < 3 && !wrong.includes(t)) wrong.push(t)
    const first: GuidedStep = {
      id: 'wunsch',
      title: 'Passende Maßnahme',
      question: 'Welche Maßnahme passt zu diesem Wunsch?',
      choices: konChoices(
        rng,
        { content: right.text },
        wrong.map((t): KonWrong => {
          const fails = t.effects[w.goal] <= 0
          const tooGood = w.goal !== 'qualitaet' && t.effects.qualitaet > 0
          return {
            content: t.text,
            mis: tooGood ? 'kon-mis-pr-qualitaet-max' : 'kon-mis-pr-wirkung',
            why: ex(`${t.because} ${fails ? 'Vergleiche das mit dem, was der Kunde am dringendsten will.' : 'Vergleiche das mit dem, was nicht schlechter werden darf.'}`, fails ? 'Hilft das bei dem, was am dringendsten ist?' : 'Was darf nicht schlechter werden?'),
          }
        }),
        focus,
      ),
      hint: 'Was ist am wichtigsten? Und was darf auf keinen Fall schlechter werden?',
      explanation: ex(right.because, `Das hilft bei: ${goalsText(betterGoals(right))}.`),
      cards: TRADE_CARDS,
    }
    const answer = priceOf(right)
    const second: GuidedStep = {
      id: 'preis-dafuer',
      title: 'Der Preis dafür',
      question: 'Womit bezahlt man diese Maßnahme?',
      choices: konChoices(rng, { content: cap(answer.name) }, PRICES.filter((p) => p !== answer).map((p): KonWrong => ({ content: cap(p.name), ...priceMixup(right, p) })), focus),
      hint: 'Geh Zeit, Kosten und Qualität einzeln durch.',
      explanation: ex(right.because, `Schlechter wird: ${goalsText(worseGoals(right))}.`),
      cards: TRADE_CARDS,
    }
    const steps = level === 2 ? [first, second] : [first, second, effectStep(rng, rng.pick(wrong.slice(0, 3)))]
    if (!hasFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Zeit, Kosten und Qualität',
        situation: `${w.text}.`,
        steps,
        cards: TRADE_CARDS,
        resultQuestion: 'Der Kompromiss:',
        resultText: `${right.text}. ${right.because}`,
        resultFigure: triangleId(right),
      },
      form: `dreieck-wunsch:${level}:${WISHES.indexOf(w)}:${right.id}:${wrong.slice(0, 3).map((t) => t.id).sort().join('-')}`,
      substance: `wunsch-${right.id}`,
    }
  },
}

export const AUSWAHL_GENERATORS: readonly KonGenerator[] = [anlassZuordnen, anlassFinden, ablauf, mengeWahl, tabelle, dreieckPreis, dreieckWirkung, wunsch]
