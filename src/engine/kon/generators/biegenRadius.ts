import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import { ratMul, ratToNumber } from '../../rational.ts'
import { BEND_FAULTS, type BendFault, type BendFaultId, bendFaultId } from '../bendFaults.ts'
import { BEND_ZONES, type BendZone, bendZoneId, grainId } from '../bendFigures.ts'
import { type Grain, maxThickness, minRadius } from '../bending.ts'
import { type WorkWrong, compareWhy, f, mmTex, partSlug, r100, resultTex, sheetPart, texOf, verdictStep, workStep } from './bendShared.ts'
import { complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap } from './shared.ts'

// Biegefehler und kleinster Biegeradius (M15 Schritt 5), Unterthema „Biegefehler und kleinster Biegeradius“:
// - biegefehler: Fehler am Bild erkennen, Ursache, Abhilfe; Klausurniveau vier Fehlern ihre Abhilfe zuordnen
// - biegezone: Stellen des Bogens beschriften, dann fragen, was dort passiert
// - biegeradius: kleinster Radius quer und längs zur Walzrichtung, Abhilfe, rückwärts die größte Blechdicke (auch frei)

const PART = 'radius'
const FEHLER = 'kon-biegefehler'
const ZONE = 'kon-bogen'
const RADIUS = 'kon-biegeradius'
const MIS = 'kon-mis-bi-fehler'

// andere Fehler, deren Ursache und Abhilfe hier sicher nicht passt
const othersOf = (x: BendFault) => BEND_FAULTS.filter((o) => o !== x && !x.also.includes(o.id))

// Ursachen, die bleiben und nur ausgeglichen werden
const STAYS: Partial<Record<BendFaultId, string>> = {
  winkel: 'Zurück federt das Blech immer noch, aber jetzt landet es beim Zielwinkel.',
  radius: 'Der Bogen geht immer noch auf, aber jetzt landet er beim Zielradius.',
  wulst: 'Gestaucht wird das Blech innen immer noch, aber an den Enden ist jetzt Platz dafür.',
}

const fehler: KonGenerator = {
  kind: 'biegefehler',
  part: PART,
  weights: { 1: 5, 2: 4, 3: 3 },
  errors: [MIS],
  generate(level, rng, ref, focus) {
    const cards = [FEHLER]
    if (level === 3) {
      let chosen: BendFault[]
      do chosen = rng.shuffle(BEND_FAULTS).slice(0, 4)
      while (chosen.some((a) => chosen.some((b) => a.also.includes(b.id))))
      const ask = rng.pick(['cause', 'remedy'] as const)
      const targets = rng.shuffle(chosen.map((x) => ({ id: x.id as string, content: x[ask] })))
      const rows: MatchRow[] = chosen.map((x, i) => ({
        id: `fehler-${i + 1}`,
        content: x.name,
        answer: x.id,
        traps: chosen.filter((o) => o !== x).map((o) => rowTrap(o.id, MIS, ex(`${o[ask]}: Das gehört zu „${o.name}“. Überlege, was bei „${x.name}“ wirklich passiert.`, `Das gehört zu „${o.name}“.`))),
      }))
      const match: GuidedStep = {
        id: `biegefehler-${ask === 'cause' ? 'ursachen' : 'abhilfen'}`,
        title: ask === 'cause' ? 'Ursachen' : 'Abhilfen',
        question: ask === 'cause' ? 'Woher kommt welcher Fehler?' : 'Was hilft gegen welchen Fehler?',
        choices: [],
        match: { rows, targets },
        hint: 'Stell dir jeden Fehler am Teil vor: Was ist dort beim Biegen mit dem Blech passiert?',
        // die Ursachen sind erst die nächste Frage, wenn zuerst die Abhilfen gefragt sind
        explanation: { detailed: chosen.map((x) => (ask === 'cause' ? `${x.name}: ${x.why.detailed}` : `${x.name}: ${x.remedy}.`)).join('\n'), short: chosen.map((x) => `${x.name}: ${x[ask]}.`).join('\n') },
        cards,
      }
      const asked = rng.pick(chosen)
      const other = ask === 'cause' ? 'remedy' : 'cause'
      const second: GuidedStep = {
        id: `biegefehler-${other === 'cause' ? 'ursache' : 'abhilfe'}`,
        title: other === 'cause' ? 'Ursache' : 'Abhilfe',
        question: other === 'cause' ? `Woher kommt „${asked.name}“?` : `Was hilft gegen „${asked.name}“?`,
        choices: konChoices(rng, { content: asked[other] }, rng.shuffle(chosen.filter((o) => o !== asked)).map((o): KonWrong => ({ content: o[other], mis: MIS, why: ex(`Das gehört zu „${o.name}“. Denk an die Zuordnung von eben.`, `Das gehört zu „${o.name}“.`) })), focus),
        hint: 'Du hast den Fehler gerade schon zugeordnet. Denk von dort aus weiter.',
        explanation: asked.why,
        cards,
      }
      return {
        task: { ref, instruction: 'Biegefehler verstehen', steps: [match, second], cards, resultQuestion: `${asked.name}:`, resultText: `${asked.cause}. Abhilfe: ${asked.remedy}.`, resultFigure: bendFaultId(asked.id) },
        form: `biegefehler:3:${ask}:${chosen.map((x) => x.id).sort().join('+')}`,
        substance: `biegefehler-${asked.id}`,
      }
    }
    const x = rng.pick(BEND_FAULTS)
    const pool = rng.shuffle(othersOf(x)).slice(0, 3)
    const figure = bendFaultId(x.id)
    const name: GuidedStep = {
      id: 'biegefehler-name',
      title: 'Fehler erkennen',
      question: 'Was stimmt an diesem Teil nicht?',
      choices: konChoices(rng, { content: x.name }, pool.map((o): KonWrong => ({ content: o.name, mis: MIS, why: ex(`${o.look}. Siehst du das hier?`, `${o.look}.`) })), focus),
      hint: 'Such die Stelle, an der das Teil anders aussieht, als es soll.',
      explanation: ex(`${x.look}.`, `${x.look}.`),
      cards,
      figure,
    }
    const cause: GuidedStep = {
      id: 'biegefehler-ursache',
      title: 'Ursache',
      question: level === 1 ? 'Woher kommt das?' : `Das Bild zeigt den Fehler „${x.name}“. Woher kommt er?`,
      choices: konChoices(rng, { content: x.cause }, pool.map((o): KonWrong => ({ content: o.cause, mis: MIS, why: ex(`Dadurch entsteht ein anderer Fehler: „${o.name}“.`, `Dadurch entsteht „${o.name}“.`) })), focus),
      hint: 'Was ist mit dem Blech genau an dieser Stelle passiert?',
      explanation: x.why,
      cards,
      ...(level === 1 ? {} : { figure }),
    }
    const remedy: GuidedStep = {
      id: 'biegefehler-abhilfe',
      title: 'Abhilfe',
      question: 'Was hilft beim nächsten Teil?',
      choices: konChoices(rng, { content: x.remedy }, pool.map((o): KonWrong => ({ content: o.remedy, mis: MIS, why: ex(`Das hilft gegen einen anderen Fehler: „${o.name}“.`, `Das hilft gegen „${o.name}“.`) })), focus),
      hint: 'Geh von der Ursache aus: Was müsste man anders machen, damit sie nicht mehr schadet?',
      explanation: ex(`${x.remedy}. ${STAYS[x.id] ?? `Dann fällt die Ursache weg: „${x.cause}“.`}`, `${x.remedy}.`),
      cards,
    }
    const steps = level === 1 ? [name, cause] : [cause, remedy]
    return {
      task: { ref, instruction: level === 1 ? 'Biegefehler erkennen' : 'Biegefehler abstellen', steps, cards, resultQuestion: level === 1 ? 'Der Fehler:' : `${x.name}:`, resultText: level === 1 ? `${x.name}. Ursache: ${x.cause}.` : `${x.remedy}.`, resultFigure: figure },
      form: `biegefehler:${level}:${x.id}:${pool.map((o) => o.id).sort().join('+')}`,
      substance: `biegefehler-${x.id}`,
    }
  },
}

// ---------------------------------------------------------------- Zonen

const ZONE_MIS: Readonly<Record<BendZone, Partial<Record<BendZone, string>>>> = {
  aussen: { innen: 'kon-mis-bi-seiten', kern: 'kon-mis-bi-neutral', schenkel: 'kon-mis-bi-kern' },
  innen: { aussen: 'kon-mis-bi-seiten', kern: 'kon-mis-bi-neutral', schenkel: 'kon-mis-bi-kern' },
  kern: { aussen: 'kon-mis-bi-neutral', innen: 'kon-mis-bi-neutral', schenkel: 'kon-mis-bi-kern' },
  schenkel: { aussen: 'kon-mis-bi-kern', innen: 'kon-mis-bi-kern', kern: 'kon-mis-bi-kern' },
}
const ZONE_LOOK: Readonly<Record<BendZone, string>> = {
  aussen: 'Diese Seite liegt am weitesten vom Mittelpunkt des Bogens weg, ihr Weg ist am längsten',
  kern: 'Diese Stelle liegt zwischen beiden Oberflächen, ihr Weg bleibt fast gleich lang',
  innen: 'Diese Seite liegt dem Mittelpunkt des Bogens am nächsten, ihr Weg ist am kürzesten',
  schenkel: 'Hier ist das Blech gerade geblieben',
}
type ZoneAsk = { readonly id: string; readonly question: string; readonly answer: BendZone; readonly hint: string; readonly why: string }
const ZONE_ASKS: readonly ZoneAsk[] = [
  { id: 'riss', question: 'Wo reißt das Blech zuerst, wenn es zu eng gebogen wird?', answer: 'aussen', hint: 'Reißen kann nur, was gezogen wird.', why: 'Hier wird das Blech am stärksten gedehnt, also reißt es hier zuerst' },
  { id: 'feder', question: 'Welche Stelle sorgt dafür, dass das Blech zurückfedert?', answer: 'kern', hint: 'Zurück will nur, was sich elastisch verformt hat.', why: 'Hier verformt sich das Blech nur elastisch und will zurück in die alte Form' },
  { id: 'wulst', question: 'Welche Stelle drückt das Blech an den Enden der Kante seitlich heraus?', answer: 'innen', hint: 'Ausweichen muss, was zusammengedrückt wird.', why: 'Hier wird das Blech gestaucht, und was gestaucht wird, weicht zur Seite aus' },
  { id: 'unveraendert', question: 'Welche Stelle bleibt beim Biegen ganz unverändert?', answer: 'schenkel', hint: 'Wo ist das Blech noch genauso gerade wie vorher?', why: 'Hier wird gar nicht gebogen' },
]

const zone: KonGenerator = {
  kind: 'biegezone',
  part: PART,
  weights: { 1: 3, 2: 2 },
  errors: ['kon-mis-bi-seiten', 'kon-mis-bi-neutral', 'kon-mis-bi-kern'],
  generate(level, rng, ref, focus) {
    const cards = [ZONE]
    const figure = bendZoneId(true)
    // Einstieg: Namen der Stellen, Vertiefung: was dort geschieht
    const field = level === 1 ? 'name' : 'does'
    // „ganz unverändert“ stünde in der Vertiefung schon in der Zuordnung davor
    const picked = rng.shuffle(ZONE_ASKS.filter((a) => level === 1 || a.id !== 'unveraendert')).slice(0, level === 1 ? 1 : 2)
    const plain = picked.some((a) => a.id === 'unveraendert')
    const targets = rng.shuffle(BEND_ZONES.map((z) => ({ id: z.id as string, content: z[field] })))
    const label: GuidedStep = {
      id: level === 1 ? 'biegezone-namen' : 'biegezone-vorgang',
      title: 'Beschriften',
      question: level === 1 ? 'Wie heißen die Stellen in diesem Bogen?' : 'Was geschieht beim Biegen an welcher Stelle?',
      choices: [],
      match: {
        rows: BEND_ZONES.map((z, i) => ({ id: `stelle-${i + 1}`, content: `Stelle ${i + 1}`, spot: String(i + 1), answer: z.id, traps: BEND_ZONES.filter((o) => o !== z).map((o) => rowTrap(o.id, ZONE_MIS[z.id][o.id]!, ex(`${ZONE_LOOK[z.id]}. Passt das dazu?`, 'Vergleiche, wie lang der Weg hier ist.'))) })),
        targets,
      },
      hint: 'Vergleiche die Wege: Welche Seite des Bogens ist länger, welche kürzer?',
      explanation: { detailed: BEND_ZONES.map((z, i) => (plain ? `Stelle ${i + 1}: ${z.name}.` : `Stelle ${i + 1}, ${z.name}: ${z.does}.`)).join('\n'), short: BEND_ZONES.map((z, i) => `Stelle ${i + 1}: ${z[field]}.`).join('\n') },
      cards,
      figure,
    }
    const asks = picked.map((a): GuidedStep => {
      const at = BEND_ZONES.findIndex((z) => z.id === a.answer)
      return {
        id: `biegezone-${a.id}`,
        title: 'Nachgefragt',
        question: a.question,
        choices: konChoices(
          rng,
          { content: `Stelle ${at + 1}` },
          BEND_ZONES.flatMap((z, i) => (i === at ? [] : [{ content: `Stelle ${i + 1}`, mis: ZONE_MIS[a.answer][z.id]!, why: ex(`${z.does}. Passt das zur Frage?`, `${z.does}.`) }])),
          focus,
          // im Bild antippen
        ).map((c) => ({ ...c, spot: c.content.slice(-1) })),
        hint: a.hint,
        explanation: ex(`${a.why}.`, `${a.why}.`),
        cards,
        figure,
      }
    })
    const steps = [label, ...asks]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'In den Bogen schauen', steps, cards, resultQuestion: 'Im Bogen:', resultText: 'Außen gedehnt, innen gestaucht, in der Mitte nur elastisch verformt.', resultFigure: bendZoneId() },
      form: `biegezone:${level}:${picked.map((a) => a.id).join('+')}`,
      substance: `biegezone-${picked.at(-1)!.id}`,
    }
  },
}

// ---------------------------------------------------------------- Kleinster Radius

const FACTORS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.5, 1.8, 2, 2.5]
const THICK = [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5]
const LAGE: Readonly<Record<Grain, string>> = { quer: 'quer zur Walzrichtung', laengs: 'längs zur Walzrichtung' }
const FORMULA = f`$r_{i,\text{min}} = c \cdot s_0$, liegt die Biegekante längs zur Walzrichtung, $r_{i,\text{min}} = (c + 0{,}5) \cdot s_0$`
const YES = 'Ja, dieser Radius ist groß genug'
const NO = 'Nein, das Blech würde außen reißen'

// kleinster Radius als Rechenschritt (auch in der Klausuraufgabe)
export function minRadiusStep(rng: Parameters<typeof workStep>[0], c: number, s: number, grain: Grain, spec: { readonly id: string; readonly question: string; readonly figure?: string }, focus?: string): GuidedStep | null {
  const [cr, sr] = [r100(c), r100(s)]
  const value = minRadius(cr, sr, grain)
  const plain = { setup: `${texOf(c)} \\cdot ${texOf(s)}`, value: ratMul(cr, sr) }
  const along = { setup: f`(${texOf(c)} + 0{,}5) \cdot ${texOf(s)}`, value: minRadius(cr, sr, 'laengs') }
  const wrongs: WorkWrong[] = rng.shuffle([
    grain === 'laengs' ? { rule: 'kon-radius-walzrichtung', ...plain } : { rule: 'kon-radius-zuschlag', ...along },
    { rule: 'kon-radius-halb-mm', setup: f`${texOf(c)} \cdot ${texOf(s)} + 0{,}5`, value: r100(c * s + 0.5), ...(grain === 'quer' ? { why: ex('Einen festen Wert in Millimetern dazuzuzählen passt nie: Dickes Blech braucht mehr Radius als dünnes. Schau außerdem, wie die Biegekante liegt.', 'Schau noch einmal, wie die Biegekante liegt.') } : {}) },
    grain === 'laengs' ? { rule: 'kon-radius-geteilt', setup: f`\frac{${texOf(s)}}{${texOf(c)} + 0{,}5}`, value: maxThickness(cr, sr, 'laengs') } : { rule: 'kon-radius-geteilt', setup: f`\frac{${texOf(s)}}{${texOf(c)}}`, value: maxThickness(cr, sr, 'quer') },
    grain === 'laengs' ? { rule: 'kon-radius-nur-c', setup: f`${texOf(c)} + 0{,}5`, value: r100(c + 0.5) } : { rule: 'kon-radius-nur-c', setup: f`c`, value: cr },
  ])
  return workStep(
    rng,
    {
      ...spec,
      title: 'Kleinster Biegeradius',
      correct: grain === 'laengs' ? along : plain,
      unit: 'mm',
      digits: 2,
      wrongs,
      hint: 'Wie liegt die Biegekante zu den Walzlinien? Danach richtet sich, was vor der Blechdicke steht.',
      explanation: ex(`Die Biegekante liegt ${LAGE[grain]}: $${(grain === 'laengs' ? along : plain).setup} ${resultTex(value, 2)}$.${grain === 'laengs' ? ' Der Zuschlag gleicht aus, dass das gewalzte Blech in dieser Lage weniger Dehnung verträgt.' : ''}`, `${cap(LAGE[grain])}: $${(grain === 'laengs' ? along : plain).setup} ${resultTex(value, 2)}$.`),
      cards: [RADIUS],
    },
    focus,
  )
}

const radius: KonGenerator = {
  kind: 'biegeradius',
  part: PART,
  weights: { 1: 6, 2: 6, 3: 8 },
  free: true,
  errors: ['kon-radius-walzrichtung', 'kon-radius-zuschlag', 'kon-radius-halb-mm', 'kon-radius-geteilt', 'kon-radius-nur-c', 'kon-mis-bi-scharf', 'kon-mis-bi-seiten', 'kon-mis-bi-walz', 'kon-mis-bi-laengs', 'kon-mis-bi-dicke'],
  generate(level, rng, ref, focus) {
    const cards = [RADIUS]
    const part = sheetPart(rng)
    const c = rng.pick(FACTORS)
    const s = rng.pick(THICK)
    const across = c * s
    const along = (c + 0.5) * s
    const extra: readonly KonWrong[] = [
      { content: 'Nein, das Blech würde innen reißen', mis: 'kon-mis-bi-seiten', why: ex('Innen wird das Blech zusammengedrückt, dort reißt es nicht. Und vergleiche die beiden Radien.', 'Innen wird das Blech zusammengedrückt.') },
      { content: 'Ja, beim Biegeradius gibt es keine Grenze nach unten', mis: 'kon-mis-bi-scharf' },
    ]
    const check = (planned: number, limit: number, id = 'biegeradius-reicht', question = `Im Lager liegt ein Werkzeug mit Innenradius ${mmTex(planned)}. Kann man es nehmen?`): GuidedStep =>
      verdictStep(
        rng,
        planned >= limit,
        { yes: YES, no: NO },
        extra,
        { mis: 'kon-mis-bi-scharf', why: compareWhy('Der Radius darf größer sein als der berechnete, aber nicht kleiner.') },
        { id, title: 'Reicht der Radius?', question, hint: 'Der berechnete Radius ist der kleinste, der noch geht.', explanation: ex(`Nötig sind mindestens ${mmTex(limit)}, das Werkzeug hat ${mmTex(planned)}.${planned >= limit ? '' : ' Der Bogen wäre zu eng, außen würde das Blech zu stark gedehnt.'}`, `Nötig ${mmTex(limit)}, vorhanden ${mmTex(planned)}.`), cards },
        focus,
      )

    if (level === 1) {
      const grain: Grain = rng.chance(0.5) ? 'quer' : 'laengs'
      const limit = grain === 'quer' ? across : along
      const ok = rng.chance(0.5)
      const planned = Math.round(limit * (ok ? rng.pick([1.2, 1.4, 1.7]) : rng.pick([0.5, 0.65, 0.8])) * 10) / 10
      if (planned < 0.2 || Math.abs(planned / limit - 1) < 0.1) return null
      const steps = [minRadiusStep(rng, c, s, grain, { id: 'biegeradius-min', question: 'Wie groß muss der Innenradius mindestens sein?', figure: grainId(grain) }, focus), check(planned, limit)]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Wie eng darf gebogen werden?', situation: `${part} aus ${mmTex(s)} dickem Blech. Für dieses Blech ist $c = ${texOf(c)}$ (Beispielwert). Formel: ${FORMULA}.`, steps, cards, resultQuestion: 'Kleinster Innenradius:', resultText: `${mmTex(limit)}.`, resultFigure: grainId(grain) },
        form: `biegeradius:1:${partSlug(part)}:${grain}:${ok ? 'reicht' : 'zu-eng'}:${s < 1.5 ? 'duenn' : 'dick'}`,
        substance: `biegeradius-${grain}`,
      }
    }
    if (level === 2) {
      // Das geplante Werkzeug reicht nur quer zur Walzrichtung: Zuschnitt drehen
      const planned = Math.round((across + along) * 5) / 10
      if (planned - across < 0.12 || along - planned < 0.12 || planned < across * 1.05) return null
      const remedy: GuidedStep = {
        id: 'biegeradius-abhilfe',
        title: 'Abhilfe',
        question: 'Blech, Dicke und Werkzeug sollen bleiben. Was hilft?',
        choices: konChoices(
          rng,
          { content: 'Den Zuschnitt um 90° drehen' },
          rng.shuffle<KonWrong>([
            { content: 'Nichts, die Lage des Zuschnitts ist egal', mis: 'kon-mis-bi-walz' },
            { content: 'Das Blech von der anderen Seite aus biegen', mis: 'kon-mis-bi-seiten', why: ex('Dann liegt nur die andere Oberfläche außen. Gedehnt wird sie genauso stark.', 'Dann wird die andere Seite genauso stark gedehnt.') },
            { content: 'Die Kante länger machen, dann verteilt sich die Dehnung', mis: 'kon-mis-bi-scharf', why: ex('Die Dehnung hängt am Radius und an der Dicke. An der Länge der Kante ändert sie sich nicht.', 'Die Dehnung hängt nicht an der Länge der Kante.') },
            { content: 'Schneller biegen, damit kein Riss entsteht', mis: 'kon-mis-bi-scharf', why: ex('Die Außenseite wird genauso weit gedehnt, egal wie schnell. Schau, was du an der Lage der Kante ändern kannst.', 'Die Außenseite wird trotzdem genauso weit gedehnt.') },
          ]),
          focus,
        ),
        hint: 'Wovon hängt der kleinste Radius noch ab, wenn Werkstoff und Dicke feststehen?',
        explanation: ex(`Gedreht liegt die Biegekante quer zur Walzrichtung. Dann genügen $${texOf(c)} \\cdot ${texOf(s)} ${resultTex(minRadius(r100(c), r100(s), 'quer'), 2)}$, und das Werkzeug passt.`, `Quer genügen $${texOf(c)} \\cdot ${texOf(s)} ${resultTex(minRadius(r100(c), r100(s), 'quer'), 2)}$.`),
        cards,
      }
      const which: GuidedStep = {
        id: 'biegeradius-lage',
        title: 'Walzrichtung',
        question: 'Warum braucht das Blech in dieser Lage mehr Radius?',
        choices: konChoices(
          rng,
          { content: 'Es wird quer zu den gestreckten Körnern gedehnt und reißt leichter' },
          rng.shuffle<KonWrong>([
            { content: 'Es ist längs zur Walzrichtung dicker als quer dazu und reißt leichter', mis: 'kon-mis-bi-dicke', why: ex('Die Dicke ist überall gleich, sie steht ja in der Aufgabe. Unterschiedlich ist das Gefüge in den beiden Richtungen.', 'Die Dicke ist überall gleich.') },
            { content: 'Es verträgt längs zur Walzrichtung sogar einen engeren Bogen', mis: 'kon-mis-bi-laengs', why: ex('Vergleiche mit dem, was du gerade ausgerechnet hast: Ohne den Zuschlag wäre der Radius kleiner. Der Zuschlag gilt gerade für diese Lage.', 'Vergleiche: Für welche Lage gilt der Zuschlag?') },
            { content: 'Es wird an dieser Kante innen gedehnt und außen gestaucht', mis: 'kon-mis-bi-seiten' },
          ]),
          focus,
        ),
        hint: 'Beim Walzen werden die Körner im Blech lang gezogen. In welche Richtung zieht der Bogen?',
        explanation: ex('Gedehnt wird immer quer zur Biegekante. Läuft die Kante längs zu den Körnern, werden sie auseinandergezogen wie Holz quer zur Faser. Das verträgt weniger Dehnung.', 'Der Bogen zieht die gestreckten Körner auseinander, wie Holz quer zur Faser.'),
        cards,
      }
      const steps = [minRadiusStep(rng, c, s, 'laengs', { id: 'biegeradius-min', question: 'Wie groß muss der Innenradius mindestens sein?', figure: grainId('laengs') }, focus), check(planned, along), rng.chance(0.35) || focus === 'kon-mis-bi-laengs' ? which : remedy]
      if (!complete(steps, focus)) return null
      const asked = steps[2] === which ? 'grund' : 'abhilfe'
      return {
        task: { ref, instruction: 'Reicht der Biegeradius?', situation: `${part} aus ${mmTex(s)} dickem Blech, $c = ${texOf(c)}$ (Beispielwert). Formel: ${FORMULA}.`, steps, cards, resultQuestion: 'So passt es:', resultText: `Mit gedrehtem Zuschnitt genügen ${mmTex(across)} Innenradius statt ${mmTex(along)}.`, resultFigure: grainId('quer') },
        form: `biegeradius:2:${partSlug(part)}:${asked}:${s < 1.5 ? 'duenn' : 'dick'}:${c < 1 ? 'weich' : 'hart'}`,
        substance: `biegeradius-${asked}`,
      }
    }
    // Klausurniveau: zwei Kanten über Eck, ohne Formel; dann rückwärts zur größten Blechdicke
    const layout = rng.pick(['ab', 'ba'] as const)
    const [acrossName, alongName] = [layout[0].toUpperCase(), layout[1].toUpperCase()]
    const tools = [1, 1.5, 2, 2.5, 3, 4, 5, 6].filter((t) => t < along - 0.15 && t > along * 0.35)
    if (tools.length === 0) return null
    const tool = rng.pick(tools)
    const [cr, tr] = [r100(c), r100(tool)]
    const most = maxThickness(cr, tr, 'laengs')
    const max = ratToNumber(most)
    const stock = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5]
    const fits = stock.filter((x) => x <= max)
    const chosen = fits.at(-1)
    const next = stock.find((x) => x > max)
    if (chosen === undefined || next === undefined || Math.abs(max / next - 1) < 0.03 || Math.abs(max / chosen - 1) < 0.01 || fits.length < 2) return null
    const edge: GuidedStep = {
      id: 'biegeradius-kante',
      title: 'Maßgebende Kante',
      question: 'Beide Kanten bekommen denselben Radius. Welche bestimmt, wie groß er sein muss?',
      choices: konChoices(
        rng,
        { content: `Kante ${alongName}` },
        [
          { content: `Kante ${acrossName}`, mis: 'kon-mis-bi-laengs' },
          { content: 'Beide, die Lage ist egal', mis: 'kon-mis-bi-walz' },
          { content: 'Keine, nur die Dicke zählt', mis: 'kon-mis-bi-walz', why: ex('Die Dicke zählt mit, ist aber an beiden Kanten gleich. Schau, was an den Kanten verschieden ist.', 'Die Dicke ist an beiden Kanten gleich.') },
        ],
        focus,
      ),
      hint: 'Vergleiche den Verlauf jeder Kante mit den Walzlinien.',
      explanation: ex(`Kante ${alongName} liegt längs zur Walzrichtung und braucht den größeren Radius. Reicht er dort, reicht er an Kante ${acrossName} erst recht.`, `Kante ${alongName} liegt längs zur Walzrichtung.`),
      cards,
      figure: grainId(layout),
    }
    const back = workStep(
      rng,
      {
        id: 'biegeradius-dicke',
        title: 'Größte Blechdicke',
        question: `Es gibt nur ein Werkzeug mit Innenradius ${mmTex(tool)}. Wie dick darf das Blech dann höchstens sein?`,
        correct: { setup: f`\frac{${texOf(tool)}}{${texOf(c)} + 0{,}5}`, value: most },
        unit: 'mm',
        digits: 2,
        wrongs: rng.shuffle<WorkWrong>([
          { rule: 'kon-radius-walzrichtung', setup: f`\frac{${texOf(tool)}}{${texOf(c)}}`, value: maxThickness(cr, tr, 'quer') },
          { rule: 'kon-radius-geteilt', setup: f`(${texOf(c)} + 0{,}5) \cdot ${texOf(tool)}`, value: minRadius(cr, tr, 'laengs'), why: ex('So rechnet man von der Dicke zum Radius. Hier ist der Radius bekannt und die Dicke gesucht, also umgekehrt.', 'Hier ist der Radius bekannt und die Dicke gesucht.') },
          { rule: 'kon-radius-halb-mm', setup: f`\frac{${texOf(tool)} - 0{,}5}{${texOf(c)}}`, value: maxThickness(cr, r100(tool - 0.5), 'quer') },
          { rule: 'kon-radius-nur-c', setup: f`${texOf(tool)} - ${texOf(c)}`, value: r100(tool - c), why: ex('Der Faktor hat keine Einheit und lässt sich nicht von einem Maß abziehen. Er sagt, das Wievielfache der Dicke der Radius ist.', 'Der Faktor ist kein Maß in Millimetern.') },
        ]),
        hint: 'Stell die Regel für den kleinsten Radius nach der Dicke um.',
        explanation: ex(f`Aus $r_{i,\text{min}} = (c + 0{,}5) \cdot s_0$ folgt $s_0 = \frac{${texOf(tool)}}{${texOf(c)} + 0{,}5} ${resultTex(most, 2)}$.`, f`$\frac{${texOf(tool)}}{${texOf(c)} + 0{,}5} ${resultTex(most, 2)}$.`),
        cards,
      },
      focus,
    )
    const around = [chosen, next, stock[stock.indexOf(chosen) - 1], stock[stock.indexOf(next) + 1]].filter((x) => x !== undefined)
    const pick: GuidedStep = {
      id: 'biegeradius-blech',
      title: 'Blech wählen',
      question: 'Welches Blech aus dem Lager ist das dickste, das noch geht?',
      choices: konChoices(
        rng,
        { content: mmTex(chosen) },
        around
          .filter((x) => x !== chosen)
          .map((x): KonWrong => (x > max ? { content: mmTex(x), mis: 'kon-mis-bi-dicke', why: ex('Dieses Blech ist dicker als dein Ergebnis. Dann würde es außen zu stark gedehnt.', 'Dieses Blech ist dicker als dein Ergebnis.') } : { content: mmTex(x), mis: 'kon-mis-bi-scharf', why: ex('Dieses Blech ginge auch, es gibt aber ein dickeres, das noch passt.', 'Es gibt ein dickeres, das noch passt.') })),
        focus,
      ),
      hint: 'Dein Ergebnis ist die obere Grenze.',
      explanation: ex(`Höchstens $${texOf(most)}\\,\\text{mm}$ sind erlaubt. Das nächstdünnere Blech im Lager hat ${mmTex(chosen)}.`, `Das nächstdünnere Blech hat ${mmTex(chosen)}.`),
      cards,
    }
    const steps = [edge, minRadiusStep(rng, c, s, 'laengs', { id: 'biegeradius-min', question: 'Welchen Innenradius brauchen beide Kanten mindestens?' }, focus), back, pick]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zwei Kanten über Eck', situation: `${part} aus ${mmTex(s)} dickem Blech mit zwei Biegekanten. Mindestrundungsfaktor $c = ${texOf(c)}$ (Beispielwert). Im Lager liegt Blech mit ${stock.map((x) => `$${texOf(x)}$`).join('; ')} mm Dicke.`, steps, cards, resultQuestion: 'Ergebnis:', resultText: `Mindestens ${mmTex(along)} Innenradius, mit dem kleineren Werkzeug höchstens ${mmTex(chosen)} dickes Blech.`, resultFigure: grainId(layout) },
      form: `biegeradius:3:${partSlug(part)}:${layout}:${s < 1.5 ? 'duenn' : 'dick'}:${c < 1 ? 'weich' : 'hart'}`,
      substance: 'biegeradius-dicke',
    }
  },
}

export const BIEGEN_RADIUS_GENERATORS: readonly KonGenerator[] = [fehler, zone, radius]
