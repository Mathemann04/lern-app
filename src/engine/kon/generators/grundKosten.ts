import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { euroTex } from '../format.ts'
import { COST_SHARE_ID, surfacesId, toleranceId } from '../grundFigures.ts'
import { COST_ACTS, COST_ROLES, TARGET_CASES, targetCost } from '../principles.ts'
import { FINISHES, type Finish, SURFACE_PARTS, type Surface, TOLERANCE_CHAINS, TOLERANCE_RANGE, type ToleranceChain, milli, stepFor } from '../tolerances.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap, subset } from './shared.ts'

// Kosten, Toleranzen und Flächen (M15 Schritt 7):
// - kosten-wer: Kosten festlegen oder verursachen
// - zielkosten: vom Marktpreis zurückrechnen, dann entscheiden
// - toleranz-stufen: Kostentreppe lesen, Toleranz eintragen, Folge einer engeren Toleranz
// - flaechen: Welche Fläche eines Bauteils braucht welche Bearbeitung?

const wer: KonGenerator = {
  kind: 'kosten-wer',
  part: 'kosten',
  weights: { 1: 1.3, 2: 0.8 },
  errors: ['kon-mis-gs-kosten'],
  generate(level, rng, ref, focus) {
    const count = level === 1 ? 4 : 5
    const fixed = rng.int(count === 4 ? 1 : 2, 3)
    const acts = (role: 'fest' | 'verursacht', n: number) => rng.shuffle(COST_ACTS.filter((a) => a.role === role)).slice(0, n)
    const list = rng.shuffle([...acts('fest', fixed), ...acts('verursacht', count - fixed)])
    const role = (id: string) => COST_ROLES.find((r) => r.id === id)!
    const rows: MatchRow[] = list.map((a) => ({ id: a.id, content: a.text, answer: a.role, traps: COST_ROLES.filter((r) => r.id !== a.role).map((r) => rowTrap(r.id, 'kon-mis-gs-kosten', r.test)) }))
    const step: GuidedStep = {
      id: 'kosten-wer',
      title: 'Kosten festlegen',
      question: 'Wo werden Kosten nur festgelegt, und wo fallen sie an? Ordne zu.',
      choices: [],
      match: { rows, targets: COST_ROLES.map((r) => ({ id: r.id, content: r.name })) },
      hint: 'Ein Strich in der Zeichnung kostet fast nichts. Aber wer muss ihn später bezahlen?',
      explanation: ex(`${list.map((a) => `${a.text}: ${role(a.role).name}.`).join('\n')}\nIn der Konstruktion wird wenig ausgegeben, aber viel entschieden. Danach lässt sich nur noch wenig ändern.`, list.map((a) => `${a.text}: ${role(a.role).name}.`).join('\n')),
      cards: ['kon-gs-kosten'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Woher kommen die Kosten?', steps: [step], cards: step.cards, resultQuestion: 'Festgelegt oder angefallen:', resultText: list.map((a) => `${a.text}: ${role(a.role).name}`).join('\n'), resultFigure: COST_SHARE_ID },
      form: `kosten-wer:${level}:${list.map((a) => a.id).sort().join('-')}`,
      substance: `kosten-${list[0].id}`,
    }
  },
}

const zielkosten: KonGenerator = {
  kind: 'zielkosten',
  part: 'kosten',
  weights: { 2: 1.4, 3: 1.2 },
  errors: ['kon-mis-gs-preis', 'kon-mis-gs-spaet', 'kon-mis-gs-kosten'],
  generate(level, rng, ref, focus) {
    const x = rng.pick(TARGET_CASES)
    // der Kunde zahlt etwas mehr oder weniger, damit die Zahlen wechseln; Entwurf bleibt immer zu teuer
    const shift = rng.pick([-1, 0, 1, 2]) * (x.price >= 100 ? 5 : 2)
    const c = { ...x, price: x.price + shift, draft: x.draft + shift }
    const goal = targetCost(c)
    const over = c.draft - goal
    const situation = `${c.product}: Kunden zahlen dafür höchstens ${euroTex(c.price)}. Davon sollen ${euroTex(c.profit)} Gewinn bleiben, der Verkauf kostet ${euroTex(c.sales)}. Der erste Entwurf kostet in der Herstellung ${euroTex(c.draft)}.`
    const wrong: KonWrong[] = [
      { content: euroTex(c.price - c.profit), mis: 'kon-mis-gs-preis', why: ex('Es fehlt noch etwas, das vom Preis abgeht. Lies nach, was der Verkauf kostet.', 'Es fehlt noch etwas, das vom Preis abgeht.') },
      { content: euroTex(c.draft + c.profit), mis: 'kon-mis-gs-preis', why: ex('Hier wird vom Entwurf aus nach oben gerechnet. Den Kunden kümmert der Entwurf nicht. Womit musst du anfangen?', 'Den Kunden kümmert der Entwurf nicht. Womit musst du anfangen?') },
      { content: euroTex(c.price - c.sales), mis: 'kon-mis-gs-preis', why: ex('So bliebe der Firma nichts übrig. Was soll vom Preis noch abgehen?', 'So bliebe der Firma nichts übrig.') },
    ]
    const calc: GuidedStep = {
      id: 'zielkosten',
      title: 'Zielkosten',
      question: 'Wie viel darf die Herstellung höchstens kosten?',
      choices: konChoices(rng, { content: euroTex(goal) }, wrong, focus),
      hint: 'Fang beim Preis an, den der Kunde zahlt, und zieh ab, was nicht für die Herstellung da ist.',
      explanation: ex(`Der Markt bestimmt den Preis. Gewinn und Verkauf gehen davon ab: $${c.price} - ${c.profit} - ${c.sales} = ${goal}$. Es bleiben ${euroTex(goal)} für die Herstellung.`, `$${c.price} - ${c.profit} - ${c.sales} = ${goal}$`),
      cards: ['kon-gs-zielkosten'],
    }
    const steps = [calc]
    if (level === 3)
      steps.push({
        id: 'zielkosten-differenz',
        title: 'Abstand',
        question: 'Um wie viel muss die Herstellung billiger werden?',
        choices: konChoices(
          rng,
          { content: euroTex(over) },
          [
            { content: euroTex(c.price - c.draft), mis: 'kon-mis-gs-preis', why: ex('Das ist der Abstand zum Preis. Vergleiche den Entwurf mit dem, was die Herstellung kosten darf.', 'Das ist der Abstand zum Preis.') },
            { content: euroTex(over + c.profit), mis: 'kon-mis-gs-preis', why: ex('Der Gewinn ist schon abgezogen.', 'Der Gewinn ist schon abgezogen.') },
            { content: euroTex(c.sales), mis: 'kon-mis-gs-preis', why: ex('So viel kostet der Verkauf. Vergleiche den Entwurf mit dem, was die Herstellung kosten darf.', 'So viel kostet der Verkauf.') },
            { content: euroTex(over * 2), mis: 'kon-mis-gs-preis', why: ex('Rechne noch einmal: Entwurf minus erlaubte Kosten.', 'Rechne noch einmal: Entwurf minus erlaubte Kosten.') },
          ].filter((w) => w.content !== euroTex(goal)),
          focus,
        ),
        hint: 'Vergleiche den Entwurf mit den erlaubten Kosten.',
        explanation: ex(`$${c.draft} - ${goal} = ${over}$. So viel muss weg.`, `$${c.draft} - ${goal} = ${over}$`),
        cards: ['kon-gs-zielkosten'],
      })
    steps.push({
      id: 'zielkosten-folge',
      title: 'Was nun?',
      question: 'Der Entwurf ist zu teuer. Was ist jetzt der beste Schritt?',
      choices: konChoices(
        rng,
        { content: 'Den Entwurf ändern: Teile, Werkstoff und Verfahren prüfen' },
        rng.shuffle([
          { content: 'Den Preis erhöhen, bis er zum fertigen Entwurf passt', mis: 'kon-mis-gs-preis', why: ex('Mehr wollen die Kunden nicht zahlen. Das steht in der Aufgabe.', 'Mehr wollen die Kunden nicht zahlen.') },
          { content: 'Erst einmal fertig zeichnen und später in der Werkstatt sparen', mis: 'kon-mis-gs-spaet' },
          { content: 'Den Entwurf so lassen, denn die Kosten sind Sache der Fertigung', mis: 'kon-mis-gs-kosten' },
        ]),
        focus,
      ),
      hint: 'Wann lässt sich am meisten ändern, ohne dass es viel kostet?',
      explanation: ex('Solange es nur Zeichnungen gibt, kostet eine Änderung fast nichts. Hier wird festgelegt, wie teuer das Teil wird.', 'Solange es nur Zeichnungen gibt, kostet eine Änderung fast nichts.'),
      cards: ['kon-gs-zielkosten', 'kon-gs-kosten'],
    })
    if (steps.some((s) => s.choices.length < 4) || !showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Kosten vom Markt her planen', situation, note: 'Alle Zahlen sind erfunden.', steps, cards: ['kon-gs-zielkosten', 'kon-gs-kosten'], resultQuestion: 'Die Zielkosten:', resultText: `Die Herstellung darf höchstens ${euroTex(goal)} kosten, der Entwurf muss um ${euroTex(over)} billiger werden.` },
      form: `zielkosten:${level}:${c.id}:${shift}`,
      substance: `zielkosten-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Kostentreppe

const NICE = [240, 220, 200, 180, 160, 150, 140, 120, 110, 100, 90, 80, 70, 60, 55, 50, 45, 40, 35, 30, 25, 20, 18, 16, 15, 14, 12, 10, 9, 8, 7, 6, 5, 4]
const mm = (micro: number) => `$${milli(micro)}$ mm`
export const niceIn = (chain: ToleranceChain, k: number) => NICE.filter((m) => m <= TOLERANCE_RANGE.coarse && stepFor(chain, m) === k)
const FINER = ex('Das würde auch gehen, kostet aber einen Arbeitsgang mehr. Schau, welche Zahl unter der Stufe davor steht.', 'Das kostet einen Arbeitsgang mehr als nötig.')
const COARSER = ex('So genau schafft es dieses Verfahren nicht. Lies die Zahl am rechten Ende seiner Stufe ab.', 'So genau schafft es dieses Verfahren nicht.')

function processStep(rng: Rng, chain: ToleranceChain, micro: number, focus?: string): GuidedStep {
  const k = stepFor(chain, micro)!
  return {
    id: 'toleranz-verfahren',
    title: 'Verfahren ablesen',
    question: `Die Toleranz ist ${mm(micro)}. Bis zu welchem Arbeitsgang muss man gehen?`,
    figure: toleranceId(chain),
    choices: konChoices(rng, { content: chain.steps[k].process }, chain.steps.filter((_, i) => i !== k).map((s): KonWrong => (chain.steps.indexOf(s) > k ? { content: s.process, mis: 'kon-mis-gs-feiner', why: FINER } : { content: s.process, mis: 'kon-mis-gs-grob', why: COARSER })), focus),
    hint: 'Die Zahl am rechten Ende jeder Stufe sagt, wie genau das Verfahren höchstens ist.',
    explanation: ex(`${chain.steps[k].process} schafft $${milli(chain.steps[k].limit)}$ mm, das genügt.${k > 0 ? ` ${chain.steps[k - 1].process} schafft nur $${milli(chain.steps[k - 1].limit)}$ mm.` : ''}`, `${chain.steps[k].process} schafft $${milli(chain.steps[k].limit)}$ mm.`),
    cards: ['kon-gs-toleranz'],
  }
}
// Verschärfung von micro auf next: Sprung auf die nächste Stufe oder nicht
function changeStep(rng: Rng, chain: ToleranceChain, micro: number, next: number, focus?: string): GuidedStep {
  const [k, n] = [stepFor(chain, micro)!, stepFor(chain, next)!]
  const [now, more] = [chain.steps[k].process, chain.steps[Math.min(k + 1, 3)].process]
  const jump = `Sie springen nach oben, denn es braucht zusätzlich ${more}`
  const stay = `Sie steigen nur wenig, denn ${now} reicht auch dafür noch aus`
  const right = n > k ? jump : stay
  return {
    id: 'toleranz-folge',
    title: 'Engere Toleranz',
    question: `Jemand verlangt ${mm(next)} statt ${mm(micro)}. Was geschieht mit den Kosten je Stück?`,
    figure: toleranceId(chain, micro),
    choices: konChoices(
      rng,
      { content: right },
      [
        n > k ? { content: stay, mis: 'kon-mis-gs-grob', why: ex(`Prüf im Bild, ob ${now} die neue Zahl noch schafft.`, `Schafft ${now} die neue Zahl noch?`) } : { content: jump, mis: 'kon-mis-gs-feiner', why: ex(`Prüf im Bild, wie genau ${now} höchstens arbeitet.`, `Wie genau arbeitet ${now} höchstens?`) },
        { content: 'Sie sinken, denn genaue Teile passen immer', mis: 'kon-mis-gs-feiner', why: ex('Schau dir die Treppe an: In welche Richtung geht es, wenn die Toleranz enger wird?', 'In welche Richtung geht die Treppe?') },
        { content: 'Sie bleiben genau gleich, denn auf der Zeichnung ändert sich nur eine Zahl', mis: 'kon-mis-gs-kosten', why: ex('Nur eine Zahl, aber jemand muss sie einhalten. Was tut die Werkstatt dafür?', 'Jemand muss diese Zahl einhalten.') },
      ],
      focus,
    ),
    hint: 'Such beide Zahlen unter der Treppe. Liegen sie auf derselben Stufe?',
    explanation: ex(n > k ? `${now} schafft höchstens $${milli(chain.steps[k].limit)}$ mm. Für ${mm(next)} kommt ${more} dazu: noch eine Maschine, noch einmal aufspannen.` : `Beide Werte liegen auf derselben Stufe: ${now} schafft bis $${milli(chain.steps[k].limit)}$ mm. Man muss nur etwas sorgfältiger arbeiten.`, n > k ? `Für ${mm(next)} kommt ${more} dazu.` : `Beide Werte liegen auf derselben Stufe.`),
    cards: ['kon-gs-toleranz'],
  }
}
function drawingStep(rng: Rng, chain: ToleranceChain, micro: number, focus?: string): GuidedStep {
  const k = stepFor(chain, micro)!
  const finer = NICE.filter((m) => m < micro && m >= chain.steps[Math.min(k + 1, 3)].limit && m <= micro * 0.6)
  const coarser = NICE.filter((m) => m >= micro * 1.6 && m <= Math.max(200, micro * 3))
  const [f1, f2] = rng.shuffle(finer)
  // ohne passenden gröberen Wert einer, der sicher gröber ist als die richtige Zahl
  const g = rng.pick(coarser.length > 0 ? coarser : [micro > 160 ? 400 : 300])
  return {
    id: 'toleranz-eintragen',
    title: 'Toleranz eintragen',
    question: `Alles funktioniert, solange ${chain.of.replace(/^den /, 'der ').replace(/^die /, 'die ')} höchstens um ${mm(micro)} schwankt. Was trägst du in die Zeichnung ein?`,
    choices: konChoices(
      rng,
      { content: `${mm(micro)}, mehr Genauigkeit bringt der Funktion nichts` },
      [
        ...(f1 ? [{ content: `${mm(f1)}, dann ist das Teil auf jeden Fall besser`, mis: 'kon-mis-gs-feiner' }] : []),
        { content: `${mm(g)}, dann wird das Teil noch ein Stück billiger`, mis: 'kon-mis-gs-grob' },
        ...(f2 ? [{ content: `${mm(f2)}, falls die Werkstatt einmal schlampig arbeitet`, mis: 'kon-mis-gs-feiner', why: ex('Die Werkstatt muss jede eingetragene Zahl einhalten und bezahlen. Wer hat etwas davon?', 'Jede eingetragene Zahl muss die Werkstatt bezahlen.') }] : []),
        { content: 'Gar nichts, die Werkstatt weiß selbst, was sie tun muss', mis: 'kon-mis-gs-grob', why: ex('Woher soll die Werkstatt wissen, wie genau das Teil sein muss?', 'Woher soll die Werkstatt das wissen?') },
      ],
      focus,
    ),
    hint: 'Wer hat etwas davon, wenn das Teil genauer ist, als es sein muss? Und wer bezahlt es?',
    explanation: ex('So grob wie möglich, so fein wie nötig: Gröber funktioniert das Teil nicht mehr, feiner wird es nur teurer.', 'So grob wie möglich, so fein wie nötig.'),
    cards: ['kon-gs-toleranz'],
  }
}
const toleranz: KonGenerator = {
  kind: 'toleranz-stufen',
  part: 'toleranz',
  weights: { 1: 1.3, 2: 1.5, 3: 1.7 },
  errors: ['kon-mis-gs-feiner', 'kon-mis-gs-grob', 'kon-mis-gs-kosten'],
  generate(level, rng, ref, focus) {
    const chain = rng.pick(TOLERANCE_CHAINS)
    const k = rng.int(0, level === 1 ? 3 : 2)
    // nie knapp an der Grenze zur gröberen Stufe, sonst liest man das Bild falsch
    const values = niceIn(chain, k).filter((m) => k === 0 || m <= chain.steps[k - 1].limit * 0.9)
    const micro = rng.pick(values)
    const steps: GuidedStep[] = level === 3 ? [drawingStep(rng, chain, micro, focus), processStep(rng, chain, micro, focus)] : [processStep(rng, chain, micro, focus)]
    let next = micro
    if (level > 1) {
      const jump = rng.next() < 0.5
      const pool = jump ? niceIn(chain, k + 1).filter((m) => m <= chain.steps[k].limit * 0.9) : niceIn(chain, k).filter((m) => m < micro)
      if (pool.length === 0) return null
      next = rng.pick(pool)
      steps.push(changeStep(rng, chain, micro, next, focus))
    }
    if (steps.some((s) => s.choices.length < 4) || !showsFocus(steps, focus)) return null
    const process = chain.steps[k].process
    return {
      task: {
        ref,
        instruction: `Toleranz und Kosten: ${chain.name}`,
        note: 'Die Treppe gilt für eine erfundene Werkstatt.',
        steps,
        cards: ['kon-gs-toleranz'],
        resultQuestion: 'So grob wie möglich, so fein wie nötig:',
        resultText: `${mm(micro)}: ${process} genügt.${level > 1 ? `\n${mm(next)}: ${chain.steps[stepFor(chain, next)!].process}${stepFor(chain, next) === k ? ' genügt weiterhin' : ' kommt dazu'}.` : ''}`,
        resultFigure: toleranceId(chain, level > 1 ? next : micro),
      },
      form: `toleranz-stufen:${level}:${chain.id}:${micro}-${next}`,
      substance: `toleranz-${chain.id}`,
    }
  },
}

// ---------------------------------------------------------------- Flächen eines Bauteils

const finishName = (id: Finish) => FINISHES.find((f) => f.id === id)!.name
export const surfaceMis = (s: Surface, chosen: Finish) => (s.finish === 'fein' || (s.finish === 'mittel' && chosen === 'roh') ? 'kon-mis-gs-grob' : 'kon-mis-gs-ueberall')
const flaechen: KonGenerator = {
  kind: 'flaechen',
  part: 'toleranz',
  weights: { 1: 1.4, 2: 1.5, 3: 0.9 },
  errors: ['kon-mis-gs-grob', 'kon-mis-gs-ueberall'],
  generate(level, rng, ref, focus) {
    const part = rng.pick(SURFACE_PARTS)
    const shown = subset(rng, part.surfaces, level === 1 ? 4 : level === 2 ? 5 : 6)
    if (new Set(shown.map((s) => s.finish)).size < 3) return null
    const order = rng.shuffle(shown)
    const step: GuidedStep = {
      id: 'flaechen',
      title: 'Welche Fläche braucht was?',
      question: `Ein ${part.name}, ${part.raw}. Welche Bearbeitung reicht für jede Fläche?`.replace('Ein Riemenscheibe', 'Eine Riemenscheibe'),
      figure: surfacesId(part, order.map((s) => part.surfaces.indexOf(s))),
      choices: [],
      match: {
        rows: order.map((s, i) => ({ id: s.id, content: `${i + 1}: ${s.name}`, answer: s.finish, traps: FINISHES.filter((f) => f.id !== s.finish).map((f) => rowTrap(f.id, surfaceMis(s, f.id), s.ask)) })),
        targets: FINISHES.map((f) => ({ id: f.id, content: f.name })),
      },
      hint: 'Frag an jeder Fläche: Sitzt oder gleitet hier etwas ganz genau? Liegt etwas nur auf? Oder berührt sie gar nichts?',
      explanation: ex(order.map((s, i) => `${i + 1}: ${s.name}. ${s.why}.`).join('\n'), order.map((s, i) => `${i + 1}: ${finishName(s.finish)}.`).join('\n')),
      cards: ['kon-gs-flaechen'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'So fein wie nötig, so roh wie möglich', steps: [step], cards: step.cards, resultQuestion: `${part.name}:`, resultText: order.map((s, i) => `${i + 1}: ${finishName(s.finish)}. ${s.why}.`).join('\n'), resultFigure: step.figure },
      form: `flaechen:${level}:${part.id}:${order.map((s) => s.id).join('-')}`,
      substance: `flaechen-${part.id}`,
    }
  },
}

export const GRUND_KOSTEN_GENERATORS: readonly KonGenerator[] = [wer, zielkosten, toleranz, flaechen]
