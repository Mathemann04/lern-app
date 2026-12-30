import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { springId, springPlayId } from '../bendFigures.ts'
import { springFactor, tableFactor, toolAngle, toolRadius } from '../bending.ts'
import { METALS, type WorkWrong, degTex, f, metalById, mmTex, partSlug, r100, resultTex, roundRat, sheetPart, texOf, workStep } from './bendShared.ts'
import { complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Rückfederung (M15 Schritt 5), Unterthema „Rückfederung“:
// - rueckfedern-bild: zwei Lagen eines Blechs lesen (Werkzeug und danach)
// - rueckfedern-werkzeug: Winkel und Radius am Werkzeug rechnen, Klausurniveau aus einer Probebiegung (auch frei)
// - rueckfedern-einfluss: ohne Zahlen, was die Rückfederung größer oder kleiner macht, und was das für das Teil heißt

const PART = 'rueckfederung'
const CARD = 'kon-rueckfederung'
const TOOL = 'kon-ueberbiegen'

export const SHAPES: readonly (readonly [s: number, r: number])[] = [
  [1, 3], [1, 5], [1.5, 6], [1.5, 9], [2, 4], [2, 6], [2, 8], [2, 12], [2.5, 10], [3, 6], [3, 9], [3, 15], [4, 8], [4, 12],
]

const bild: KonGenerator = {
  kind: 'rueckfedern-bild',
  part: PART,
  weights: { 1: 5 },
  errors: ['kon-mis-bi-richtung', 'kon-mis-bi-bleibt', 'kon-mis-bi-werkzeugradius', 'kon-mis-bi-kern', 'kon-mis-bi-winkel'],
  generate(_level, rng, ref, focus) {
    const cards = [CARD]
    const part = sheetPart(rng)
    const metal = rng.pick(METALS)
    const [s, r] = rng.pick(SHAPES)
    const k = Math.round(100 * springFactor(r, s, metal))
    if (k < 88 || k > 97) return null
    const figure = springId(k, s, r, true)
    const which: GuidedStep = {
      id: 'rueckfedern-lage',
      title: 'Zwei Lagen',
      question: 'Das Bild zeigt dasselbe Blech im Werkzeug und nach dem Loslassen. Welche Lage ist welche?',
      choices: konChoices(
        rng,
        { content: 'Lage 1 im Werkzeug, Lage 2 danach' },
        [
          { content: 'Lage 2 im Werkzeug, Lage 1 danach', mis: 'kon-mis-bi-richtung', why: ex('Dann hätte sich das Blech nach dem Loslassen von selbst weiter gebogen. In welche Richtung zieht der elastische Kern?', 'Dann hätte es sich von selbst weiter gebogen.') },
          { content: 'Beide im Werkzeug, danach ist das Blech wieder flach', mis: 'kon-mis-bi-kern', why: ex('Ganz flach wird das Blech nicht mehr, außen und innen ist es bleibend verformt.', 'Außen und innen ist das Blech bleibend verformt.') },
          { content: 'Beide danach, im Werkzeug war das Blech genau dazwischen', mis: 'kon-mis-bi-bleibt', why: ex('Nach dem Loslassen gibt es nur eine Lage. Die andere hat das Werkzeug erzwungen.', 'Nach dem Loslassen gibt es nur eine Lage.') },
        ],
        focus,
      ),
      hint: 'Zurückfedern heißt: ein Stück zurück zum flachen Blech.',
      explanation: ex('Im Werkzeug ist das Blech weiter gebogen (Lage 1). Sobald es loslässt, geht es ein Stück zurück (Lage 2).', 'Beim Loslassen geht das Blech ein Stück zurück.'),
      cards,
      figure,
    }
    const both: GuidedStep = {
      id: 'rueckfedern-groessen',
      title: 'Winkel und Radius',
      question: 'Wie ändern sich Biegewinkel und Radius beim Loslassen?',
      choices: konChoices(
        rng,
        { content: 'Der Winkel wird kleiner, der Radius größer' },
        [
          { content: 'Der Winkel wird größer, der Radius kleiner', mis: 'kon-mis-bi-richtung', why: ex('So wäre das Blech danach stärker gebogen als im Werkzeug. Schau, welche Lage im Bild enger gebogen ist.', 'So wäre das Blech danach stärker gebogen.') },
          { content: 'Der Winkel wird kleiner, der Radius bleibt gleich', mis: 'kon-mis-bi-werkzeugradius' },
          { content: 'Der Winkel wird größer, der Radius ebenfalls', mis: 'kon-mis-bi-winkel', why: ex('Der Winkel zwischen den Schenkeln wird größer. Der Biegewinkel zählt aber ab der flachen Lage. Was macht er dann?', 'Der Biegewinkel zählt ab der flachen Lage.') },
        ],
        focus,
      ),
      hint: 'Vergleiche im Bild, welcher Bogen enger ist und welcher Schenkel weiter herumgebogen ist.',
      explanation: ex('Der Bogen geht ein Stück auf: Der Schenkel ist danach weniger weit gebogen, und der Bogen ist weiter.', 'Der Bogen geht auf: weniger Winkel, mehr Radius.'),
      cards,
    }
    const why: GuidedStep = {
      id: 'rueckfedern-grund',
      title: 'Grund',
      question: 'Warum federt Blech überhaupt zurück?',
      choices: konChoices(
        rng,
        { content: 'In der Mitte verformt es sich nur elastisch' },
        [
          { content: 'Außen und innen verformt es sich gleich stark', mis: 'kon-mis-bi-kern', why: ex('Gleich starke Verformung erklärt noch keinen Weg zurück. Zurück will nur, was sich elastisch verformt hat. Wo ist das?', 'Zurück will nur, was sich elastisch verformt hat.') },
          { content: 'Das Werkzeug zieht es beim Öffnen mit', mis: 'kon-mis-bi-bleibt', why: ex('Auch wenn man das Werkzeug ganz vorsichtig wegnimmt, geht das Blech zurück. Die Ursache steckt im Blech.', 'Die Ursache steckt im Blech selbst.') },
          { content: 'Es kühlt nach dem Biegen ab und zieht sich zusammen', mis: 'kon-mis-bi-kern', why: ex('Beim Biegen wird das Blech kaum warm. Denk an die Verformung an verschiedenen Stellen der Dicke.', 'Beim Biegen wird das Blech kaum warm.') },
        ],
        focus,
      ),
      hint: 'Was tut eine Feder, wenn man sie loslässt? Welcher Teil des Blechs verhält sich so?',
      explanation: ex('An den Oberflächen ist die Verformung bleibend. In der Mitte ist sie so klein, dass sie nur elastisch ist. Dieser Kern will zurück und nimmt den Rest ein Stück mit.', 'Der elastische Kern in der Mitte will zurück.'),
      cards: [CARD, 'kon-bogen'],
    }
    const second = rng.chance(0.5) || focus === 'kon-mis-bi-werkzeugradius' || focus === 'kon-mis-bi-winkel' ? both : why
    const steps = [which, second]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Was passiert beim Loslassen?', situation: `${part} aus ${mmTex(s)} dickem Blech (${metal.name}), gebogen mit einem Werkzeug.`, steps, cards, resultQuestion: 'Nach dem Loslassen:', resultText: 'Biegewinkel kleiner, Radius größer.', resultFigure: springPlayId(k) },
      form: `rueckfedern-bild:1:${partSlug(part)}:${metal.id}:${second === both ? 'groessen' : 'grund'}`,
      substance: 'rueckfedern-bild',
    }
  },
}

// ---------------------------------------------------------------- Rechnen

const ANGLES = [30, 45, 60, 75, 90, 90, 90, 90, 100, 110, 120]
type Rng = Parameters<typeof workStep>[0]

export function toolAngleStep(rng: Rng, k: Rational, part: number, spec: { readonly id: string; readonly question?: string; readonly title?: string }, focus?: string): GuidedStep | null {
  const p = rat(part)
  const lost = ratSub(rat(1), k)
  const value = toolAngle(k, p)
  return workStep(
    rng,
    {
      title: 'Winkel am Werkzeug',
      question: `Bis zu welchem Winkel $\\alpha_1$ muss das Werkzeug biegen, damit am Teil ${degTex(part)} bleiben?`,
      ...spec,
      correct: { setup: f`\frac{${part}}{${texOf(k)}}`, value },
      unit: 'grad',
      digits: 1,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-feder-winkel', setup: f`${part} \cdot ${texOf(k)}`, value: ratMul(p, k) },
        { rule: 'kon-feder-prozent', setup: f`${part} \cdot ${texOf(ratAdd(rat(1), lost))}`, value: ratMul(p, ratAdd(rat(1), lost)) },
        { rule: 'kon-mis-bi-bleibt', setup: f`\alpha_2`, value: p },
        ...(part === 90 ? [] : [{ rule: 'kon-mis-bi-winkel', setup: f`180 - \frac{${part}}{${texOf(k)}}`, value: ratSub(rat(180), value), why: ex('Das ist der Winkel zwischen den Schenkeln. Die Formel rechnet mit dem Biegewinkel, und der zählt ab der flachen Lage.', 'Das ist der Winkel zwischen den Schenkeln.') }]),
      ]),
      hint: 'Muss das Werkzeug weiter oder weniger weit biegen als bis zum Zielwinkel? Prüfe damit dein Ergebnis.',
      explanation: ex(f`Aus $k_R = \frac{\alpha_2}{\alpha_1}$ folgt $\alpha_1 = \frac{\alpha_2}{k_R} = \frac{${part}}{${texOf(k)}} ${resultTex(value, 1, 'grad')}$. Danach geht das Blech wieder auf ${degTex(part)} zurück.`, f`$\alpha_1 = \frac{${part}}{${texOf(k)}} ${resultTex(value, 1, 'grad')}$.`),
      cards: [TOOL],
    },
    focus,
  )
}

export function toolRadiusStep(rng: Rng, k: Rational, r: number, s: number, spec: { readonly id: string; readonly question?: string }, focus?: string): GuidedStep | null {
  const [rr, sr] = [r100(r), r100(s)]
  const half = ratDiv(sr, rat(2))
  const [R, S, H, K] = [texOf(r), texOf(s), texOf(half), texOf(k)]
  const value = toolRadius(k, rr, sr)
  return workStep(
    rng,
    {
      title: 'Radius am Werkzeug',
      question: 'Welchen Innenradius $r_{i,1}$ braucht das Werkzeug?',
      ...spec,
      correct: { setup: f`${K} \cdot (${R} + ${H}) - ${H}`, value },
      unit: 'mm',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-feder-radius', setup: f`\frac{${R} + ${H}}{${K}} - ${H}`, value: ratSub(ratDiv(ratAdd(rr, half), k), half) },
        { rule: 'kon-feder-mitte', setup: f`${K} \cdot ${R}`, value: ratMul(k, rr) },
        { rule: 'kon-feder-rest', setup: f`${K} \cdot (${R} + ${H})`, value: ratMul(k, ratAdd(rr, half)) },
        { rule: 'kon-feder-ganz', setup: f`${K} \cdot (${R} + ${S}) - ${S}`, value: ratSub(ratMul(k, ratAdd(rr, sr)), sr) },
        { rule: 'kon-mis-bi-werkzeugradius', setup: f`r_{i,2}`, value: rr },
      ]),
      hint: 'Rechne zuerst auf die Mitte des Blechs um, nimm dort den Faktor und geh am Ende wieder zurück zur Innenseite.',
      explanation: ex(f`$r_{i,1} = k_R \cdot \left(r_{i,2} + \frac{s_0}{2}\right) - \frac{s_0}{2} = ${K} \cdot (${R} + ${H}) - ${H} ${resultTex(value, 2)}$. Der Bogen am Werkzeug ist etwas enger als am Teil.`, f`$${K} \cdot (${R} + ${H}) - ${H} ${resultTex(value, 2)}$.`),
      cards: [TOOL],
    },
    focus,
  )
}

// Faktor aus einer Probebiegung: Werkzeug auf trial Grad, gemessen trial · k; goal = Winkel, den das Teil haben soll
export function probeStep(rng: Rng, k: Rational, trial: number, goal: number, spec: { readonly id: string }, focus?: string): GuidedStep | null {
  const measured = ratMul(rat(trial), k)
  const [M, A] = [texOf(measured), String(trial)]
  return workStep(
    rng,
    {
      ...spec,
      title: 'Rückfederungsfaktor',
      question: 'Wie groß ist der Rückfederungsfaktor $k_R$ dieses Blechs?',
      correct: { setup: f`\frac{${M}}{${A}}`, value: k },
      unit: 'faktor',
      digits: 2,
      wrongs: rng.shuffle<WorkWrong>([
        { rule: 'kon-feder-kehrwert', setup: f`\frac{${A}}{${M}}`, value: ratDiv(rat(trial), measured) },
        { rule: 'kon-feder-anteil', setup: f`\frac{${A} - ${M}}{${A}}`, value: ratSub(rat(1), k) },
        { rule: 'kon-feder-ziel', setup: goal < trial ? f`\frac{${goal}}{${A}}` : f`\frac{${A}}{${goal}}`, value: goal < trial ? rat(goal, trial) : rat(trial, goal) },
      ]),
      hint: 'Welcher Teil des Winkels am Werkzeug ist nach dem Loslassen übrig geblieben?',
      explanation: ex(f`Vom Werkzeugwinkel ${degTex(trial)} sind ${degTex(measured)} geblieben: $k_R = \frac{${M}}{${A}} = ${texOf(k)}$.`, f`$k_R = \frac{${M}}{${A}} = ${texOf(k)}$.`),
      cards: [TOOL],
    },
    focus,
  )
}

export const SPRING_ANGLES: readonly number[] = ANGLES
export const TRIAL_ANGLES = [60, 70, 80, 90, 100, 110, 120] as const
const ANGLE_FORMULA = f`$k_R = \frac{\alpha_2}{\alpha_1}$`
export const BOTH_FORMULA = f`$k_R = \frac{\alpha_2}{\alpha_1} = \frac{r_{i,1} + \frac{s_0}{2}}{r_{i,2} + \frac{s_0}{2}}$`
export const INDEX = 'Index 1 steht für das Werkzeug, Index 2 für das fertige Teil.'

const werkzeug: KonGenerator = {
  kind: 'rueckfedern-werkzeug',
  part: PART,
  weights: { 1: 5, 2: 7, 3: 8 },
  free: true,
  errors: [
    'kon-feder-winkel', 'kon-feder-prozent', 'kon-feder-kehrwert', 'kon-feder-anteil', 'kon-feder-ziel', 'kon-feder-radius', 'kon-feder-mitte', 'kon-feder-rest', 'kon-feder-ganz',
    'kon-mis-bi-bleibt', 'kon-mis-bi-winkel', 'kon-mis-bi-werkzeugradius', 'kon-mis-bi-richtung', 'kon-mis-bi-kern',
  ],
  generate(level, rng, ref, focus) {
    const cards = [TOOL, CARD]
    const part = sheetPart(rng)
    const metal = rng.pick(METALS)
    const [s, r] = rng.pick(SHAPES)
    const k = tableFactor(r, s, metal)
    const kn = ratToNumber(k)
    if (kn < 0.89 || kn > 0.97) return null
    const goal = rng.pick(ANGLES)
    const alpha = toolAngle(k, rat(goal))
    const strong = kn < 0.945 ? 'stark' : 'schwach'
    if (level === 1) {
      // Was wäre ohne Überbiegen herausgekommen?
      const without = ratMul(rat(goal), k)
      const naive: GuidedStep = {
        id: 'rueckfedern-ohne',
        title: 'Ohne Überbiegen',
        question: `Jemand stellt das Werkzeug einfach auf ${degTex(goal)} ein. Was kommt am Teil heraus?`,
        choices: konChoices(
          rng,
          { content: `Weniger als ${degTex(goal)}, etwa ${degTex(roundRat(without, 1))}` },
          [
            { content: `Genau ${degTex(goal)}, denn so ist das Werkzeug eingestellt`, mis: 'kon-mis-bi-bleibt' },
            { content: `Mehr als ${degTex(goal)}, etwa ${degTex(roundRat(alpha, 1))}`, mis: 'kon-mis-bi-richtung', why: ex('Dann hätte sich das Blech nach dem Loslassen von selbst weiter gebogen. Es geht aber zurück zum flachen Blech.', 'Das Blech geht zurück zum flachen Blech.') },
            { content: `Wieder $0^\\circ$, das Blech wird ganz flach`, mis: 'kon-mis-bi-kern', why: ex('Nur der Kern in der Mitte ist elastisch. Außen und innen bleibt das Blech verformt.', 'Außen und innen bleibt das Blech verformt.') },
          ],
          focus,
        ),
        hint: 'In welche Richtung federt das Blech, wenn das Werkzeug loslässt?',
        explanation: ex(f`Vom Winkel am Werkzeug bleiben nur $${texOf(ratMul(k, rat(100)))}\,\%$ übrig: $${goal} \cdot ${texOf(k)} ${resultTex(without, 1, 'grad')}$.`, f`Es bleiben $${goal} \cdot ${texOf(k)} ${resultTex(without, 1, 'grad')}$.`),
        cards: [CARD],
      }
      const steps = [toolAngleStep(rng, k, goal, { id: 'rueckfedern-winkel' }, focus), naive]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Werkzeug einstellen', situation: `${part} aus Blech (${metal.name}): Am fertigen Teil soll der Biegewinkel ${degTex(goal)} betragen. Die Tabelle nennt für dieses Blech $k_R = ${texOf(k)}$. Formel: ${ANGLE_FORMULA}. ${INDEX}`, steps, cards, resultQuestion: 'Winkel am Werkzeug:', resultText: `$\\alpha_1 ${resultTex(alpha, 1, 'grad')}$.`, ...(goal === 90 ? { resultFigure: springPlayId(Math.round(kn * 100)) } : {}) },
        form: `rueckfedern-werkzeug:1:${partSlug(part)}:${goal === 90 ? 'recht' : goal < 90 ? 'spitz' : 'stumpf'}:${strong}`,
        substance: 'rueckfedern-winkel',
      }
    }
    const radius1 = toolRadius(k, r100(r), r100(s))
    if (level === 2) {
      const steps = [toolAngleStep(rng, k, goal, { id: 'rueckfedern-winkel' }, focus), toolRadiusStep(rng, k, r, s, { id: 'rueckfedern-radius' }, focus)]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Werkzeug auslegen', situation: `${part} aus ${mmTex(s)} dickem Blech (${metal.name}). Am fertigen Teil sollen der Biegewinkel ${degTex(goal)} und der Innenradius ${mmTex(r)} stimmen, $k_R = ${texOf(k)}$. Formel: ${BOTH_FORMULA}. ${INDEX}`, steps, cards, resultQuestion: 'Am Werkzeug:', resultText: `$\\alpha_1 ${resultTex(alpha, 1, 'grad')}$ und $r_{i,1} ${resultTex(radius1, 2)}$.`, resultFigure: springId(Math.round(kn * 100), s, r) },
        form: `rueckfedern-werkzeug:2:${partSlug(part)}:${goal === 90 ? 'recht' : goal < 90 ? 'spitz' : 'stumpf'}:${strong}`,
        substance: 'rueckfedern-beides',
      }
    }
    // Klausurniveau: Faktor aus einer Probebiegung, dann das Werkzeug auslegen
    const trial = rng.pick(TRIAL_ANGLES.filter((x) => x !== goal))
    const measured = ratMul(rat(trial), k)
    const factor = probeStep(rng, k, trial, goal, { id: 'rueckfedern-probe' }, focus)
    const steps = [factor, toolAngleStep(rng, k, goal, { id: 'rueckfedern-winkel', question: `Welcher Winkel $\\alpha_1$ gehört ans Werkzeug, damit am Teil ${degTex(goal)} bleiben?` }, focus), toolRadiusStep(rng, k, r, s, { id: 'rueckfedern-radius', question: `Am Teil soll der Innenradius ${mmTex(r)} herauskommen. Welchen Innenradius $r_{i,1}$ braucht das Werkzeug?` }, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Aus der Probe zum Werkzeug', situation: `${part} aus ${mmTex(s)} dickem Blech. Der Rückfederungsfaktor ist nicht bekannt, deshalb wird ein Probestück gebogen: Das Werkzeug steht auf ${degTex(trial)}, am Probestück misst man danach ${degTex(measured)}. Formel: ${BOTH_FORMULA}. ${INDEX}`, steps, cards, resultQuestion: 'Am Werkzeug:', resultText: `$\\alpha_1 ${resultTex(alpha, 1, 'grad')}$ und $r_{i,1} ${resultTex(radius1, 2)}$.`, resultFigure: springId(Math.round(kn * 100), s, r) },
      form: `rueckfedern-werkzeug:3:${partSlug(part)}:${goal === 90 ? 'recht' : goal < 90 ? 'spitz' : 'stumpf'}:${strong}:${trial > goal ? 'darueber' : 'darunter'}`,
      substance: 'rueckfedern-probe',
    }
  },
}

// ---------------------------------------------------------------- Einfluss ohne Zahlen

type Effect = 'mehr' | 'weniger' | 'gleich'
type Change = { readonly id: string; readonly text: string; readonly effect: Effect; readonly mis: string; readonly why: string; readonly look: string; readonly before: readonly [metal: string, s: number, r: number]; readonly after: readonly [metal: string, s: number, r: number] }
// before und after: Beispiel zum Nachrechnen mit springFactor (Test)
export const SPRING_CHANGES: readonly Change[] = [
  { id: 'fest-hoch', text: 'Hochfestes statt weiches Stahlblech', effect: 'mehr', mis: 'kon-mis-bi-weich', why: 'Hochfester Stahl lässt sich weiter elastisch spannen, bevor er nachgibt', look: 'Welcher Stahl lässt sich weiter elastisch spannen?', before: ['tiefzieh', 2, 8], after: ['hochfest', 2, 8] },
  { id: 'fest-runter', text: 'Weiches statt hochfestes Stahlblech', effect: 'weniger', mis: 'kon-mis-bi-weich', why: 'Weicher Stahl gibt früh nach, der elastische Anteil ist klein', look: 'Welcher Stahl gibt früher bleibend nach?', before: ['hochfest', 2, 8], after: ['tiefzieh', 2, 8] },
  { id: 'modul-runter', text: 'Aluminium statt Stahl mit gleicher Streckgrenze', effect: 'mehr', mis: 'kon-mis-bi-emodul', why: 'Aluminium hat den kleineren E-Modul und verformt sich elastisch weiter', look: 'Welcher Werkstoff verformt sich bei gleicher Spannung elastisch weiter?', before: ['bau', 2, 8], after: ['alufest', 2, 8] },
  { id: 'modul-hoch', text: 'Stahl statt Aluminium mit gleicher Streckgrenze', effect: 'weniger', mis: 'kon-mis-bi-emodul', why: 'Stahl hat den größeren E-Modul und verformt sich elastisch weniger', look: 'Welcher Werkstoff verformt sich bei gleicher Spannung elastisch weniger?', before: ['alufest', 2, 8], after: ['bau', 2, 8] },
  { id: 'radius-hoch', text: 'Größerer Biegeradius, gleiches Blech', effect: 'mehr', mis: 'kon-mis-bi-verhaeltnis', why: 'Ein weiter Bogen verformt das Blech nur wenig, der elastische Kern ist dick', look: 'Wie stark wird das Blech in einem weiten Bogen verformt?', before: ['bau', 2, 4], after: ['bau', 2, 12] },
  { id: 'radius-runter', text: 'Kleinerer Biegeradius, gleiches Blech', effect: 'weniger', mis: 'kon-mis-bi-verhaeltnis', why: 'Ein enger Bogen verformt fast die ganze Dicke bleibend, der elastische Kern ist dünn', look: 'Wie viel vom Blech bleibt in einem engen Bogen noch elastisch?', before: ['bau', 2, 12], after: ['bau', 2, 4] },
  { id: 'dicke-hoch', text: 'Dickeres Blech, gleicher Radius', effect: 'weniger', mis: 'kon-mis-bi-verhaeltnis', why: 'Bei dickem Blech wird im selben Bogen ein größerer Teil bleibend verformt', look: 'Welcher Teil der Dicke bleibt bei dickem Blech elastisch?', before: ['bau', 1, 8], after: ['bau', 4, 8] },
  { id: 'dicke-runter', text: 'Dünneres Blech, gleicher Radius', effect: 'mehr', mis: 'kon-mis-bi-verhaeltnis', why: 'Bei dünnem Blech bleibt im selben Bogen ein größerer Teil elastisch', look: 'Welcher Teil der Dicke bleibt bei dünnem Blech elastisch?', before: ['bau', 4, 8], after: ['bau', 1, 8] },
  { id: 'beides', text: 'Radius und Blechdicke beide verdoppelt', effect: 'gleich', mis: 'kon-mis-bi-verhaeltnis', why: 'Es zählt das Verhältnis von Radius und Dicke, und das ist gleich geblieben', look: 'Was ist mit dem Verhältnis von Radius und Dicke passiert?', before: ['bau', 1, 4], after: ['bau', 2, 8] },
  { id: 'halb', text: 'Radius und Blechdicke beide halbiert', effect: 'gleich', mis: 'kon-mis-bi-verhaeltnis', why: 'Das Verhältnis von Radius und Dicke ist gleich geblieben', look: 'Was ist mit dem Verhältnis von Radius und Dicke passiert?', before: ['bau', 3, 12], after: ['bau', 1.5, 6] },
]
export const changeFactor = ([metal, s, r]: Change['before']) => springFactor(r, s, metalById(metal))
const EFFECT: Readonly<Record<Effect, string>> = { mehr: 'federt mehr zurück', weniger: 'federt weniger zurück', gleich: 'federt gleich viel zurück' }

const einfluss: KonGenerator = {
  kind: 'rueckfedern-einfluss',
  part: PART,
  weights: { 1: 3, 2: 5, 3: 5 },
  errors: ['kon-mis-bi-weich', 'kon-mis-bi-emodul', 'kon-mis-bi-verhaeltnis', 'kon-mis-bi-richtung', 'kon-mis-bi-bleibt', 'kon-mis-bi-werkzeugradius'],
  generate(level, rng, ref, focus) {
    const cards = [CARD]
    const topic = (c: Change) => c.id.split('-')[0]
    const pool = SPRING_CHANGES.filter((c) => level === 3 || c.effect !== 'gleich')
    const chosen: Change[] = []
    const need: readonly Effect[] = level === 3 ? ['mehr', 'weniger', 'gleich'] : ['mehr', 'weniger']
    for (const e of need) chosen.push(rng.pick(pool.filter((c) => c.effect === e && !chosen.some((x) => topic(x) === topic(c)))))
    for (const c of rng.shuffle(pool)) if (chosen.length < 4 && !chosen.some((x) => topic(x) === topic(c) || (x.effect === 'gleich' && c.effect === 'gleich'))) chosen.push(c)
    if (chosen.length < 4) return null
    const list = rng.shuffle(chosen)
    const targets = need.map((id) => ({ id: id as string, content: EFFECT[id] }))
    const rows: MatchRow[] = list.map((c, i) => ({ id: `fall-${i + 1}`, content: c.text, answer: c.effect, traps: targets.filter((t) => t.id !== c.effect).map((t) => rowTrap(t.id, c.mis, ex(c.look, c.look))) }))
    // ein anderer Biegeradius wäre schon ein anderes Werkzeug und ein anderes Teil: dazu keine Folgefragen
    const asked = rng.pick(list.filter((c) => c.effect !== 'gleich' && topic(c) !== 'radius'))
    const match: GuidedStep = {
      id: 'rueckfedern-einfluss',
      title: 'Was ändert sich?',
      question: 'Es ändert sich jeweils nur, was dasteht. Wie viel federt das Blech danach zurück?',
      choices: [],
      match: { rows, targets },
      hint: 'Wie viel der Blechdicke bleibt elastisch? Je mehr, desto stärker geht das Blech zurück.',
      explanation: { detailed: list.map((c) => `${c.text}: ${c.why}.`).join('\n'), short: list.map((c) => `${c.text}: ${EFFECT[c.effect]}.`).join('\n') },
      cards,
    }
    const more = asked.effect === 'mehr'
    const RESULTS: readonly KonWrong[] = [
      { content: 'Der Biegewinkel wird kleiner als bisher', mis: 'kon-mis-bi-richtung', why: ex('Überlege in zwei Schritten: Geht das Blech jetzt weiter oder weniger weit zurück? Und wie viel Winkel bleibt dann übrig?', 'Geht das Blech jetzt weiter oder weniger weit zurück?') },
      { content: 'Der Biegewinkel wird größer als bisher', mis: 'kon-mis-bi-richtung', why: ex('Überlege in zwei Schritten: Geht das Blech jetzt weiter oder weniger weit zurück? Und wie viel Winkel bleibt dann übrig?', 'Geht das Blech jetzt weiter oder weniger weit zurück?') },
      { content: 'Der Biegewinkel bleibt genau gleich', mis: 'kon-mis-bi-bleibt', why: ex('Gleich bleibt nur der Winkel im Werkzeug. Am Teil fehlt davon, was zurückfedert, und das hat sich geändert.', 'Gleich bleibt nur der Winkel im Werkzeug.') },
      { content: 'Nur der Radius ändert sich, der Winkel nie', mis: 'kon-mis-bi-werkzeugradius', why: ex('Beim Zurückfedern ändern sich Winkel und Radius immer zusammen.', 'Winkel und Radius ändern sich zusammen.') },
    ]
    const good = RESULTS[more ? 0 : 1]
    const result: GuidedStep = {
      id: 'rueckfedern-folge',
      title: 'Folge am Teil',
      question: `„${asked.text}“, das Werkzeug bleibt eingestellt wie bisher. Was gilt für das fertige Teil?`,
      choices: konChoices(rng, { content: good.content }, RESULTS.filter((x) => x !== good), focus),
      hint: 'Vom Winkel im Werkzeug geht ab, was zurückfedert.',
      explanation: ex(`Das Blech ${EFFECT[asked.effect]}. Vom gleichen Winkel im Werkzeug bleibt am Teil deshalb ${more ? 'weniger' : 'mehr'} übrig.`, `Es ${EFFECT[asked.effect]}, also bleibt ${more ? 'weniger' : 'mehr'} Winkel übrig.`),
      cards,
    }
    const FIXES: readonly KonWrong[] = [
      { content: 'Weiter biegen und einen kleineren Radius nehmen', mis: 'kon-mis-bi-richtung', why: ex('Damit gleicht man eine stärkere Rückfederung aus. Ist sie hier stärker geworden?', 'Das gleicht eine stärkere Rückfederung aus.') },
      { content: 'Weniger weit biegen und einen größeren Radius nehmen', mis: 'kon-mis-bi-richtung', why: ex('Damit gleicht man eine schwächere Rückfederung aus. Ist sie hier schwächer geworden?', 'Das gleicht eine schwächere Rückfederung aus.') },
      { content: 'Winkel und Radius am Werkzeug so lassen wie bisher', mis: 'kon-mis-bi-bleibt', why: ex('Dann stimmt das Teil nicht mehr, denn es federt jetzt anders zurück als vorher.', 'Es federt jetzt anders zurück als vorher.') },
      { content: 'Nur den Winkel anpassen, der Radius passt immer', mis: 'kon-mis-bi-werkzeugradius' },
    ]
    const fix = FIXES[more ? 0 : 1]
    const tool: GuidedStep = {
      id: 'rueckfedern-einstellen',
      title: 'Werkzeug anpassen',
      question: 'Das Teil soll trotzdem dieselbe Form bekommen wie bisher. Was änderst du am Werkzeug?',
      choices: konChoices(rng, { content: fix.content }, FIXES.filter((x) => x !== fix), focus),
      hint: 'Im Werkzeug muss das Blech um so viel weiter und enger gebogen sein, wie es danach zurückgeht.',
      explanation: ex(`Das Blech ${EFFECT[asked.effect]}. Deshalb biegt man im Werkzeug ${more ? 'weiter und enger' : 'nicht mehr so weit und so eng'} ${more ? 'als' : 'wie'} bisher.`, `Im Werkzeug ${more ? 'weiter und enger' : 'weniger weit und weniger eng'} biegen.`),
      cards: [CARD, TOOL],
    }
    const steps = level === 1 ? [match] : level === 2 ? [match, result] : [match, result, tool]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Rückfederung ohne Rechnung', situation: 'Ein Blech wird mit einem Werkzeug gebogen und losgelassen.', steps, cards, resultQuestion: 'Merke:', resultText: 'Festes Blech, kleiner E-Modul und ein weiter Bogen in dünnem Blech federn stark zurück.' },
      form: `rueckfedern-einfluss:${level}:${list.map((c) => c.id).sort().join('+')}${level > 1 ? `:${asked.id}` : ''}`,
      substance: `rueckfedern-einfluss-${topic(asked)}`,
    }
  },
}

export const BIEGEN_FEDER_GENERATORS: readonly KonGenerator[] = [bild, werkzeug, einfluss]
