import { buildTask11 } from './task11.ts'
import { describe, expect, it } from 'vitest'
import { examState, itemsOf, openAnswer, sequenceAnswer, truthOf, withAnswer } from '../../exam/grade.ts'
import type { ExamAnswers, ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import { ratToNumber } from '../../rational.ts'
import { num } from '../texCheck.ts'
import { KON_EXAM_TASKS } from './index.ts'
import { isRational } from './shared.ts'

// Rechnungen der Klausuraufgaben 1, 2, 10 und 12 (M15 Schritt 4), 9 (Schritt 5), 11 (Schritt 6), 7 (Schritt 7), 6 (Schritt 8) und 5 (Schritt 9) mit eigenen Formeln aus dem gezeigten Text nachgerechnet, einmal mit
// richtigen und einmal mit falschen Zwischenergebnissen (Folgefehler).

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1)
const after = (text: string, before: RegExp): number => {
  const m = new RegExp(`${before.source}\\$?(-?[\\d{},\\\\]*\\d\\}?)`).exec(text)
  if (!m) throw new Error(`${before} fehlt in „${text}“`)
  return num(m[1])
}
const near = (a: number, b: number, share: number) => Math.abs(a - b) <= share * Math.abs(b) + 1e-9
const partOf = (task: ExamTask, item: ExamItem) => task.parts.find((p) => p.items.includes(item))!

type Get = (id: string) => number
// Ergebnis einer Frage aus dem Text; get: frühere Ergebnisse (richtig oder selbst falsch gerechnet). string: Teil der richtigen Antwort
type Rule = { readonly match: RegExp; readonly whole?: boolean; readonly calc: (at: { task: ExamTask; part: ExamPart; item: ExamItem; get: Get }) => number | string | null }

// prüft jede Frage, für die es eine Regel gibt; own zählt die mit falschen Zwischenergebnissen
function check(no: number, rules: readonly Rule[]) {
  const seen = new Map<string, { right: number; own: number }>()
  for (const seed of SEEDS) {
    const task = KON_EXAM_TASKS[no](seed)
    const truth = truthOf(task)
    for (const item of itemsOf(task)) {
      const rule = rules.find((r) => r.match.test(`${partOf(task, item).items.map((x) => x.id).join(' ')} > ${item.id}`))
      if (!rule) {
        expect(truth.get(item.id)!.build.numeric, `${no}/${seed} ${item.id}: Zahl ohne Gegenprobe`).toBeUndefined()
        continue
      }
      const key = item.id.replace(/^[a-c]-/, '')
      const count = seen.get(key) ?? { right: 0, own: 0 }
      seen.set(key, count)
      const compare = (get: Get, content: string, value: unknown, context: string, share: number): boolean => {
        const mine = rule.calc({ task, part: partOf(task, item), item, get })
        if (mine === null) return false
        if (typeof mine === 'string') expect(content.startsWith(mine), `${context}: ${content} statt ${mine}`).toBe(true)
        else {
          expect(isRational(value), context).toBe(true)
          const v = ratToNumber(value as Parameters<typeof ratToNumber>[0])
          expect(near(v, mine, share) || (rule.whole === true && v === Math.round(mine)), `${context}: ${v} statt ${mine}`).toBe(true)
        }
        return true
      }
      const { build } = truth.get(item.id)!
      const right = build.options.find((o) => o.id === build.correct)!
      const valueOf = (o: { value?: unknown }) => ratToNumber(o.value as Parameters<typeof ratToNumber>[0])
      if (compare((id) => valueOf(truth.get(id)!.option), right.content, right.value, `${no}/${seed} ${item.id}`, 0.006)) count.right++
      // je eine frühere Zahl falsch
      for (const dep of item.dependsOn) {
        const before = truth.get(dep)!.build
        for (const wrong of before.options.filter((o) => o.id !== before.correct && isRational(o.value))) {
          let answers: ExamAnswers = {}
          for (const other of itemsOf(task)) {
            if (other.id === item.id) break
            const { build: b } = examState(task, answers).find((s) => s.item.id === other.id)!
            const next = b!.open ? openAnswer(b!.open.keys.map((k) => k.id)) : b!.sequence ? sequenceAnswer(b!.sequence.order) : other.id === dep ? wrong.id : b!.expected
            answers = withAnswer(task, answers, other.id, next)
          }
          const states = examState(task, answers)
          const own = states.find((s) => s.item.id === item.id)!.build
          if (!own || own.expected === own.correct) continue
          const mine = own.options.find((o) => o.id === own.expected)!
          const get: Get = (id) => valueOf(states.find((s) => s.item.id === id)!.chosen!)
          if (compare(get, mine.content, mine.value, `${no}/${seed} ${item.id} mit ${dep} = ${wrong.content}`, 0.03)) count.own++
        }
      }
    }
  }
  return seen
}

describe('Klausuraufgabe 1: Durchlaufzeit', () => {
  type Station = { readonly name: string; readonly hours: number }
  const stations = (text: string): Station[] => [...text.split('folgen: ')[1].matchAll(/([^,$]+?) \$([\d{},]+)\\,\\text\{h\}\$/g)].map((m) => ({ name: m[1].trim(), hours: num(m[2]) }))
  const waits = (s: Station) => /^(Liegen|Warten)/.test(s.name)
  const works = (s: Station) => !waits(s) && !/^Transport/.test(s.name)
  const total = (list: readonly Station[]) => list.reduce((sum, s) => sum + s.hours, 0)

  it('Summe aller Stationen, Anteil der Bearbeitung und halbierte Liegezeiten', () => {
    const seen = check(1, [
      { match: /> a-durchlaufzeit$/, calc: ({ part }) => total(stations(part.prompt)) },
      { match: /> a-anteil$/, calc: ({ part, get }) => (100 * total(stations(part.prompt).filter(works))) / get('a-durchlaufzeit') },
      { match: /> a-kuerzen$/, calc: ({ part, get }) => get('a-durchlaufzeit') - total(stations(part.prompt).filter(waits)) / 2 },
    ])
    expect(seen.get('durchlaufzeit')!.right).toBe(SEEDS.length)
    for (const key of ['anteil', 'kuerzen']) expect(seen.get(key)!.own, key).toBeGreaterThan(20)
  })
})

describe('Klausuraufgabe 2: Kostenvergleich', () => {
  // Zahlen der Tabelle nach den gezeigten Zeilen und dem Zinssatz: Kaufpreis-Dauer-sonstige Fixkosten-Lohn-Material-Energie(-Kapazität); die drei letzten Kosten in Cent je Stück
  type Machine = { readonly price: number; readonly interest: number; readonly fixed: number; readonly variable: number }
  // Zinsen vom halben Kaufpreis
  function machines(figure: string): Machine[] {
    const [, percent, ...rest] = figure.split(':')[1].split(',')
    return rest.map((code) => {
      const [price, years, other, wage, material, energy] = code.split('-').map(Number)
      const interest = (price * Number(percent)) / 200
      return { price, interest, fixed: price / years + interest + other, variable: (wage + material + energy) / 100 }
    })
  }
  const which = (id: string) => (/-b$/.test(id) ? 1 : 0)
  const planned = (task: ExamTask) => after(task.intro, /Geplant sind /)

  it('Fixkosten, Kosten je Stück, Grenzstückzahl und Empfehlung', () => {
    const seen = check(2, [
      { match: /> a-(abschreibung|afa)-[ab]$/, calc: () => null },
      { match: /> a-zins-[ab]$/, calc: ({ task, item }) => machines(task.figure!)[which(item.id)].interest },
      {
        match: /> a-fix-[ab]$/,
        calc: ({ task, item, get }) => {
          const m = machines(task.figure!)[which(item.id)]
          const own = item.dependsOn.find((d) => d.includes('zins'))
          return m.fixed - m.interest + (own ? get(own) : m.interest)
        },
      },
      { match: /> a-stueck-[ab]$/, calc: ({ task, item, get }) => get(item.dependsOn[0]) / planned(task) + machines(task.figure!)[which(item.id)].variable },
      {
        match: /> b-grenze$/,
        calc: ({ task, get }) => {
          const [a, b] = machines(task.figure!)
          return (get('a-fix-b') - get('a-fix-a')) / (a.variable - b.variable)
        },
      },
    ])
    for (const key of ['fix-a', 'fix-b', 'grenze']) expect(seen.get(key)!.right, key).toBe(SEEDS.length)
    expect(seen.get('grenze')!.own).toBeGreaterThan(100)
    expect((seen.get('stueck-a')?.own ?? 0) + (seen.get('stueck-b')?.own ?? 0)).toBeGreaterThan(100)
  })
})

describe('Klausuraufgabe 9: Zuschnitt, Rückfederung und Loch', () => {
  // Schenkel und Zahl der Biegungen aus dem Bild (kon-profil:<s>x<r>,40l60l40,a)
  const legs = (figure: string) => figure.split(',')[1].split(/[lr]/).map(Number)
  const thick = (part: ExamPart) => after(part.prompt, / aus /)
  const hole = (part: ExamPart) => after(part.prompt, /mit einem Loch von /)
  const planned = (part: ExamPart) => after(part.prompt, /bis zur Lochmitte: /)
  const factor = ({ part, item, get }: { part: ExamPart; item: ExamItem; get: Get }) => (item.dependsOn.length > 0 ? get(item.dependsOn[0]) : after(part.prompt, /k_R = /))
  const c = (part: ExamPart) => after(part.prompt, /Mindestrundungsfaktor \$c = /)

  it('Zuschnitt, Werkzeug, Biegeradius, Lochabstand und die Entscheidungen', () => {
    const seen = check(9, [
      {
        match: /> a-laenge$/,
        calc: ({ part, item }) => {
          const list = legs(item.figure!)
          return list.reduce((a, b) => a + b, 0) - (list.length - 1) * after(part.prompt, /v = /)
        },
      },
      { match: /> a-anbau$/, calc: ({ part, item, get }) => get('a-laenge') + after(item.question, /Schenkel mit /) - after(part.prompt, /v = /) },
      { match: /> a-streifen$/, calc: ({ item, get }) => (after(item.question, /Reicht er für /) * get('a-laenge') <= after(item.question, /liegt ein /) ? 'Ja, es bleibt etwas übrig' : 'Nein, es fehlt ein Stück') },
      { match: /> b-faktor$/, calc: ({ part }) => after(part.prompt, /misst man am Blech /) / after(part.prompt, /biegt das Werkzeug bis /) },
      { match: /> b-winkel$/, calc: (at) => after(at.item.question, /Am Teil sollen /) / factor(at) },
      { match: /> b-werkzeug$/, calc: (at) => factor(at) * (after(at.item.question, /der Innenradius /) + thick(at.part) / 2) - thick(at.part) / 2 },
      { match: /> b-radius$/, calc: ({ part }) => (c(part) + 0.5) * thick(part) },
      { match: /> b-dicke$/, calc: ({ part, item }) => after(item.question, /Werkzeug mit Innenradius /) / (c(part) + 0.5) },
      // A quer zur Walzrichtung (ab): Die Kante B läuft längs und ist die strengere
      { match: /> b-kante$/, calc: ({ item }) => (item.figure!.endsWith('ab') ? 'Kante B' : 'Kante A') },
      { match: /> c-vorhanden$/, calc: ({ part }) => planned(part) - thick(part) - hole(part) / 2 },
      { match: /> c-abstand$/, calc: ({ part }) => after(part.prompt, /Innenradius /) + 1.5 * thick(part) },
      { match: /> c-mitte$/, calc: ({ part, get }) => get('c-abstand') + thick(part) + hole(part) / 2 },
      { match: /> c-passt$/, calc: ({ get }) => (get('c-vorhanden') >= get('c-abstand') ? 'Ja, das Loch bleibt beim Biegen rund' : 'Nein, das Loch wird beim Biegen oval') },
    ])
    expect(seen.get('laenge')!.right).toBe(SEEDS.length)
    for (const key of ['anbau', 'streifen', 'faktor', 'winkel', 'werkzeug', 'radius', 'dicke', 'kante', 'vorhanden', 'abstand', 'mitte', 'passt']) expect(seen.get(key)?.right ?? 0, key).toBeGreaterThan(8)
    for (const key of ['anbau', 'streifen', 'winkel', 'werkzeug', 'mitte', 'passt']) expect(seen.get(key)!.own, key).toBeGreaterThan(5)
  })
})

describe('Klausuraufgabe 10: Grundloch und Zentrierbohrung', () => {
  const core = (text: string) => after(text, /Kernloch \$d = /)
  const runout = (text: string) => after(text, /Auslauf /)
  const cut = (text: string) => ({ a: after(text, /Schnitttiefe \$a = /), f: after(text, /Vorschub \$f = /), rm: after(text, /Zugfestigkeit \$R_m = /) })
  const diameter = (force: number, { a, f, rm }: ReturnType<typeof cut>) => 1.15 * Math.sqrt(((force + 2.5 * a * f * rm) * 2.9) / rm)
  const changed = (question: string, c: ReturnType<typeof cut>) =>
    question.includes('Schnitttiefe wird verdoppelt') ? { ...c, a: 2 * c.a } : question.includes('Vorschub wird verdoppelt') ? { ...c, f: 2 * c.f } : { ...c, f: 1.5 * c.f }
  const sizes = (text: string) => [...text.split('Zentrierbohrer mit')[1].matchAll(/\$([\d{},]+)\$/g)].map((m) => num(m[1]))

  it('Kernloch, Kegel, Restwand, größte Gewindelänge und die Entscheidung', () => {
    const seen = check(10, [
      // klein: Gewinde und Wand aus dem Text, Restwand aus den eigenen Werten
      { match: /-rest > [abc]-kernloch$/, calc: ({ part }) => after(part.prompt, /In eine Wand kommen /) + runout(part.prompt) },
      { match: /> [abc]-kernloch$/, calc: ({ part, item }) => after(item.question, /Die Schraube braucht /) + runout(part.prompt) },
      { match: /> [abc]-kegel$/, calc: ({ part }) => 0.3 * core(part.prompt) },
      { match: /> [abc]-rest$/, calc: ({ item, get }) => after(item.question, /Die Wand ist /) - get(item.dependsOn[0]) - get(item.dependsOn[1]) },
      { match: /> [abc]-groesste$/, calc: ({ part, item, get }) => after(part.prompt, /Die Wand ist /) - after(item.question, /Bohrspitze sollen /) - runout(part.prompt) - get(item.dependsOn[0]) },
      { match: /> [abc]-reicht$/, calc: ({ item, get }) => (after(item.question, /Die Schraube braucht /) <= get(item.dependsOn[0]) ? 'Ja, das Gewinde passt' : 'Nein, mit Auslauf') },
      // Zentrierbohrung auslegen
      { match: /-d1 .*> [abc]-kraft$/, calc: ({ part }) => (after(part.prompt, /Das Teil wiegt /) * 9.81) / 2 },
      { match: /> [abc]-d1$/, calc: ({ part, item, get }) => diameter(get(item.dependsOn[0]), cut(part.prompt)) },
      { match: /> [abc]-groesse$/, calc: ({ part, item, get }) => sizes(part.prompt).find((s) => s >= get(item.dependsOn[0]))! },
      { match: /> [abc]-neu$/, calc: ({ part, item, get }) => diameter(get(item.dependsOn[0]), changed(item.question, cut(part.prompt))) },
      // rückwärts: Probe durch Einsetzen in die Formel
      {
        match: /-masse .*> [abc]-kraft$/,
        calc: ({ part, item }) => {
          const c = cut(part.prompt)
          const d1 = after(item.question, /d_1 = /)
          let [low, high] = [0, 100_000]
          for (let i = 0; i < 80; i++) {
            const mid = (low + high) / 2
            if (diameter(mid, c) < d1) low = mid
            else high = mid
          }
          return low
        },
      },
      // auf ganze Kilogramm gerundet
      { match: /> [abc]-masse$/, whole: true, calc: ({ item, get }) => (2 * get(item.dependsOn[0])) / 9.81 },
      { match: /> [abc]-traegt$/, calc: ({ item, get }) => (after(item.question, /Das Teil wiegt /) <= get(item.dependsOn[0]) ? 'Ja, die Bohrung' : 'Nein, dafür') },
    ])
    for (const key of ['kernloch', 'kegel', 'rest', 'groesste', 'reicht', 'kraft', 'd1', 'groesse', 'neu', 'masse', 'traegt']) expect(seen.get(key)?.right ?? 0, key).toBeGreaterThan(8)
    for (const key of ['rest', 'groesste', 'reicht', 'd1', 'groesse', 'neu', 'masse', 'traegt']) expect(seen.get(key)!.own, key).toBeGreaterThan(5)
  })
})

describe('Klausuraufgabe 12: Fügezeit, Arbeitsplan und Bauweisen', () => {
  const perYear = (part: ExamPart) => after(part.prompt, /Gebaut werden /)
  const wage = (item: ExamItem) => after(item.question, /Stunde Montage kostet /)
  const euros = ({ part, item, get }: { part: ExamPart; item: ExamItem; get: Get }) => (get(item.dependsOn[0]) * perYear(part) * wage(item)) / 3600
  const share = (text: string) => (text.includes('soll jeder Stift angefast') ? 0.4 : 0.3)
  const count = (text: string) => after(text, /\) kommen /)
  // Zeilen des Arbeitsplans aus dem Bild: Vorgang, Anzahl, Sekunden
  const rows = (part: ExamPart) => part.items[0].figure!.split(':')[1].split(',').map((r) => ({ id: r.split('-')[0], n: Number(r.split('-')[1]), s: Number(r.split('-')[2]) }))
  const REMOVED: Readonly<Record<string, string>> = { Wechseln: 'schluessel', Messen: 'messen', Anreißen: 'anreissen', Wenden: 'wenden', Schrauben: 'schrauben' }
  // beide Bauweisen aus dem Bild: Teile in Cent, Sekunden, Werkzeug in Euro
  const builds = (part: ExamPart) => {
    const [split, whole, pay] = part.items[0].figure!.split(':')[1].split(',')
    const read = (code: string) => code.split('-').map(Number)
    return { split: read(split), whole: read(whole), pay: Number(pay) }
  }

  it('Ersparnis, Geld im Jahr, Montagekosten, Stückzahl und die Entscheidungen', () => {
    const seen = check(12, [
      { match: /> [abc]-geraet$/, calc: ({ part }) => share(part.prompt) * after(part.prompt, /scharfen Kanten dauert jeder /) * count(part.prompt) },
      { match: /> [abc]-jahr$/, calc: euros },
      { match: /> [abc]-lohnt$/, calc: ({ part, item, get }) => (after(item.question, /Jede Fase kostet /) * count(part.prompt) * perYear(part) < get(item.dependsOn[0]) ? 'Ja, die Montage' : 'Nein, die Fasen') },
      { match: /> [abc]-zeit$/, calc: ({ part }) => rows(part).reduce((sum, r) => sum + r.n * r.s, 0) },
      {
        match: /-zeit .*> [abc]-ersparnis$/,
        calc: ({ part, item }) => {
          const row = rows(part).find((r) => r.id === REMOVED[/das (\S+)(?: des Werkzeugs)? entfällt/.exec(item.question)![1]])!
          return row.n * row.s
        },
      },
      { match: /> [abc]-montage$/, calc: ({ part }) => (builds(part).split[1] * builds(part).pay) / 3600 },
      {
        match: /> [abc]-ersparnis$/,
        calc: ({ part, item, get }) => {
          const { split, whole, pay } = builds(part)
          return split[0] / 100 + get(item.dependsOn[0]) - whole[0] / 100 - (whole[1] * pay) / 3600
        },
      },
      { match: /> [abc]-stueckzahl$/, calc: ({ part, item, get }) => after(part.prompt, /Werkzeug für /) / get(item.dependsOn[0]) },
      { match: /> [abc]-empfehlung$/, calc: ({ item, get }) => (after(item.question, /Geplant sind insgesamt /) > get(item.dependsOn[0]) ? 'Ein Teil: Die Menge' : 'Mehrere Teile: Für das') },
    ])
    for (const key of ['geraet', 'jahr', 'lohnt', 'zeit', 'ersparnis', 'montage', 'stueckzahl', 'empfehlung']) expect(seen.get(key)?.right ?? 0, key).toBeGreaterThan(8)
    for (const key of ['jahr', 'lohnt', 'ersparnis', 'stueckzahl', 'empfehlung']) expect(seen.get(key)!.own, key).toBeGreaterThan(5)
  })
})

describe('Klausuraufgabe 11: Nähte, Stückzahl und Überlappung', () => {
  const thickness = (text: string) => after(text, /Nahtdicke \$a = /)
  // zwei Längen im Text; Seiten: Blech, Rechteckrohr: Umfang, Stücke: auf beiden Seiten
  const total = (text: string) => {
    if (text.includes('Rechteckrohr')) return 2 * (after(text, /Außen misst es /) + after(text, /Außen misst es [^$]*\$[^$]*\$ mal /))
    if (text.includes('Nahtstücke')) return 2 * Number(/sitzen (\d+) Nahtstücke/.exec(text)![1]) * after(text, /Nahtstücke von je /)
    return 2 * after(text, /Es ist /)
  }
  const old = (text: string) => ({ a: after(text, /Sie ist \$a = /), l: after(text, /dick und \$L = /) })
  const thin = (text: string) => after(text, /dünnere Naht mit \$a = /)

  it('neue Länge, Schweißgut, Ersparnis, Nahtlänge, Tragfläche und lohnende Stückzahl', () => {
    const seen = check(11, [
      { match: /> b-neu$/, calc: ({ part }) => (old(part.prompt).a * old(part.prompt).l) / thin(part.prompt) },
      { match: /b-neu .*> b-gut$/, calc: ({ part, get }) => thin(part.prompt) ** 2 * get('b-neu') },
      { match: /> b-gespart$/, calc: ({ part, get }) => 100 * (1 - get('b-gut') / (old(part.prompt).a ** 2 * old(part.prompt).l)) },
      { match: /> b-laenge$/, calc: ({ part }) => total(part.prompt) },
      { match: /> b-flaeche$/, calc: ({ part, get }) => thickness(part.prompt) * get('b-laenge') },
      { match: /> b-gut$/, calc: ({ part, get }) => thickness(part.prompt) ** 2 * get('b-laenge') },
      { match: /> b-zeit$/, calc: ({ part }) => after(part.prompt, /fallen je Stück /) / after(part.prompt, /Der Schweißer schafft /) },
      { match: /> b-geld$/, calc: ({ part, get }) => (get('b-zeit') * after(part.prompt, /Arbeitsstunde kostet /)) / 60 },
      { match: /> b-anzahl$/, whole: true, calc: ({ part, get }) => after(part.prompt, /kostet einmalig /) / get('b-geld') },
      // kleinste Überlappung, die die Last trägt (Tragkraft in Zehntel kN steht in der Bild-Id)
      {
        match: /> c-laenge$/,
        calc: ({ part, item }) => {
          const forces = item.figure!.split(':')[1].split('-').map((x) => Number(x) / 10)
          return [5, 10, 20, 40][forces.findIndex((x) => x >= after(part.prompt, /Verbindung muss /))]
        },
      },
    ])
    for (const key of ['neu', 'gut', 'gespart', 'laenge', 'flaeche', 'zeit', 'geld', 'anzahl']) expect(seen.get(key)?.right ?? 0, key).toBeGreaterThan(5)
    for (const key of ['gut', 'gespart', 'flaeche', 'geld', 'anzahl']) expect(seen.get(key)!.own, key).toBeGreaterThan(5)
  })
  it('Stückzahl und Glühen stehen dabei, und neben der Frage nach Maßnahmen gegen Verzug steht keine', () => {
    let [spots, measures] = [0, 0]
    for (let seed = 1; seed <= 300; seed++) {
      const [a, b] = buildTask11(seed).parts
      const figure = b.items[0].figure ?? ''
      if (figure.startsWith('kon-schweiss-stellen:')) {
        spots++
        expect(/in großer Stückzahl/.test(b.prompt), b.prompt).toBe(figure.includes('absatz-'))
        expect(/noch geglüht/.test(b.prompt), b.prompt).toBe(figure.includes('hohlraum-'))
      }
      if (!a.items.some((x) => x.id === 'a-massnahmen')) continue
      measures++
      expect(b.prompt).not.toMatch(/dünnere Naht|gebogen|Lücken|links und rechts|beiden Seiten/i)
    }
    expect(spots).toBeGreaterThan(30)
    expect(measures).toBeGreaterThan(40)
  })
})

describe('Klausuraufgabe 7: Zielkosten', () => {
  const euro = (text: string) => [...text.matchAll(/\$([\d{},\\]+)\$/g)].map((m) => num(m[1]))
  it('Preis minus Gewinn minus Verkauf, dann der Abstand zum Entwurf', () => {
    const seen = check(7, [
      { match: / c-zielkosten$/, calc: ({ part }) => { const [price, profit, sales] = euro(part.prompt); return price - profit - sales } },
      { match: / c-abstand$/, calc: ({ part, get }) => euro(part.prompt)[3] - get('c-zielkosten') },
    ])
    expect(seen.get('zielkosten')!.right).toBeGreaterThan(5)
    expect(seen.get('abstand')!.own).toBeGreaterThan(10)
  })
})

describe('Klausuraufgabe 6: Umformgrad und Umformarbeit', () => {
  // „von $a$ auf $b$“ in der Reihenfolge des Textes
  const fromTo = (text: string) => [...text.matchAll(/von \$(?:h_0 = )?([\d{},]+)\\,\\text\{mm\}\$ auf \$(?:h_1 = )?([\d{},]+)\\,/g)].map((m) => [num(m[1]), num(m[2])] as const)
  const upset = (text: string) => (text.includes('d_0 = ') ? ([after(text, /h_0 = /), after(text, /h_1 = /)] as const) : fromTo(text)[0])
  const volume = (d: number, h: number) => (Math.PI / 4) * d * d * h
  // Fließspannungen im Text: am Anfang und Ende oder schon gemittelt
  const mean = (text: string) => (text.includes('k_{fm} = ') ? after(text, /k_\{fm\} = /) : (after(text, /k_\{f0\} = /) + after(text, /k_\{f1\} = /)) / 2)
  const has = (item: ExamItem, id: string) => item.dependsOn.includes(id)

  it('Umformgrade, Volumen, Arbeit, Stufen und Maße, auch mit eigenen falschen Zwischenergebnissen', () => {
    const seen = check(6, [
      { match: /b-rohling .*> b-phi$/, calc: ({ part, get }) => Math.log(after(part.prompt, /h_1 = /) / get('b-rohling')) },
      { match: /b-anzahl .*> b-phi$/, calc: ({ part }) => Math.log(fromTo(part.prompt)[0][1] / fromTo(part.prompt)[0][0]) },
      { match: /> b-phi$/, calc: ({ part }) => Math.log(upset(part.prompt)[1] / upset(part.prompt)[0]) },
      { match: /b-rohling .*> b-volumen$/, calc: ({ part }) => volume(after(part.prompt, /d_1 = /), after(part.prompt, /h_1 = /)) },
      { match: /> b-volumen$/, calc: ({ part }) => volume(after(part.prompt, /d_0 = /), after(part.prompt, /h_0 = /)) },
      { match: /> b-rohling$/, calc: ({ part, get }) => get('b-volumen') / volume(after(part.prompt, /d_0 = /), 1) },
      { match: /> b-mittel$/, calc: ({ part }) => mean(part.prompt) },
      {
        match: /> b-ideell$/,
        calc: ({ part, item, get }) => (Math.abs(get('b-phi')) * (has(item, 'b-volumen') ? get('b-volumen') : after(part.prompt, /V = /)) * (has(item, 'b-mittel') ? get('b-mittel') : mean(part.prompt))) / 1e6,
      },
      { match: /> b-noetig$/, calc: ({ part, get }) => get('b-ideell') / after(part.prompt, /eta_F = /) },
      { match: /> b-phi-1$/, calc: ({ part }) => { const m = /von \$([\d{},]+)\\,\\text\{mm\}\$ auf \$([\d{},]+)/.exec(part.prompt)!; return Math.log(num(m[2]) / num(m[1])) } },
      { match: /> b-phi-2$/, calc: ({ part }) => Math.log(after(part.prompt, /dann auf /) / after(part.prompt, /mm\}\$ auf /)) },
      { match: /> b-gesamt$/, calc: ({ get }) => get('b-phi-1') + get('b-phi-2') },
      { match: /> b-anzahl$/, whole: true, calc: ({ part, get }) => Math.ceil(Math.abs(get('b-phi')) / after(part.prompt, /vom Betrag /)) },
      { match: /> b-phi-h$/, calc: ({ part }) => Math.log(fromTo(part.prompt)[0][1] / fromTo(part.prompt)[0][0]) },
      { match: /> b-phi-b$/, calc: ({ part }) => Math.log(fromTo(part.prompt)[1][1] / fromTo(part.prompt)[1][0]) },
      { match: /> b-phi-l$/, calc: ({ get }) => -get('b-phi-h') - get('b-phi-b') },
      { match: /> b-laenge$/, calc: ({ part, get }) => after(part.prompt, /ist das Stück /) * Math.exp(get('b-phi-l')) },
    ])
    for (const key of ['phi', 'volumen', 'rohling', 'mittel', 'ideell', 'noetig', 'phi-1', 'phi-2', 'gesamt', 'anzahl', 'phi-h', 'phi-b', 'phi-l', 'laenge']) expect(seen.get(key)?.right ?? 0, key).toBeGreaterThan(5)
    for (const key of ['phi', 'rohling', 'ideell', 'noetig', 'gesamt', 'anzahl', 'phi-l', 'laenge']) expect(seen.get(key)!.own, key).toBeGreaterThan(5)
  })
  it('das richtige Volumen: Rohling und fertiges Teil haben gleich viel Werkstoff, der Block auch', () => {
    let [blanks, blocks] = [0, 0]
    for (const seed of SEEDS) {
      const task = KON_EXAM_TASKS[6](seed)
      const part = task.parts[1]
      const truth = truthOf(task)
      const value = (id: string) => ratToNumber(truth.get(id)!.build.numeric!.value)
      if (part.items.some((x) => x.id === 'b-rohling')) {
        blanks++
        expect(near(volume(after(part.prompt, /d_0 = /), value('b-rohling')), volume(after(part.prompt, /d_1 = /), after(part.prompt, /h_1 = /)), 0.005), task.form).toBe(true)
      }
      if (part.items.some((x) => x.id === 'b-laenge')) {
        blocks++
        const [[h0, h1], [b0, b1]] = fromTo(part.prompt)
        expect(near(h1 * b1 * value('b-laenge'), h0 * b0 * after(part.prompt, /ist das Stück /), 0.005), task.form).toBe(true)
      }
    }
    expect(blanks).toBeGreaterThan(5)
    expect(blocks).toBeGreaterThan(5)
  })
  it('kein Teil beantwortet einen anderen: neben dem Glühen steht nichts vom Glühen, neben steigender Fließspannung keine Wahl zwischen kalt und warm', () => {
    let [glow, heat] = [0, 0]
    for (let seed = 1; seed <= 300; seed++) {
      const task = KON_EXAM_TASKS[6](seed)
      const truth = truthOf(task)
      const ids = itemsOf(task).map((x) => x.id)
      const text = (at: number) => [task.parts[at].prompt, ...task.parts[at].items.flatMap((x) => [x.question, ...(truth.get(x.id)!.build.open ? [] : truth.get(x.id)!.build.options.map((o) => o.content))])].join(' ')
      if (ids.includes('b-gluehen')) {
        glow++
        expect(text(0) + text(2), task.form).not.toMatch(/glüh/i)
      }
      if (ids.includes('a-grund') && /Tiefziehen dagegen/.test(text(0))) expect(text(1) + text(2), task.form).not.toMatch(/glüh/i)
      if (ids.includes('c-wahl')) {
        heat++
        expect(task.parts[1].prompt, task.form).not.toMatch(/k_\{f0\}|glüh/)
      }
    }
    expect(glow).toBeGreaterThan(40)
    expect(heat).toBeGreaterThan(20)
  })
})

describe('Klausuraufgabe 5: Druckkosten, Werkzeug, Zeit und Winkel', () => {
  const DEG = 180 / Math.PI
  const plain = (text: string) => text.replace(/\\,/g, '')
  it('Kosten, Stückzahl, Schichten und Winkel, auch mit eigenen falschen Zwischenergebnissen', () => {
    const seen = check(5, [
      { match: /> b-maschine$/, calc: ({ part }) => (after(part.prompt, /wird in /) + after(part.prompt, /\\text\{h\}\$ /) / 60) * after(part.prompt, /Maschine kostet /) },
      { match: /> b-gesamt$/, calc: ({ part, get }) => get('b-maschine') + (after(part.prompt, /und braucht /) / 1000) * after(part.prompt, /der Draht /) },
      { match: /> b-grenze$/, calc: ({ part }) => after(plain(part.prompt), /Werkzeug für /) / (after(part.prompt, /kostet gedruckt /) - after(part.prompt, /sind es nur /)) },
      { match: /> b-entscheiden$/, calc: ({ item, get }) => (after(plain(item.question), /Gebraucht werden /) < get('b-grenze') ? 'Drucken, denn bei so wenigen' : 'Spritzgießen, denn die Ersparnis') },
      { match: /> b-schicht$/, calc: ({ part, item }) => (after(part.prompt, /Schichten von /) * after(part.prompt, /\\text\{mm\}\$ in /)) / after(item.question, /höchstens /) },
      { match: /> b-dickste$/, calc: ({ part }) => (after(part.prompt, /höchstens /) / 100) * after(part.prompt, /Die Düse hat /) },
      { match: /> b-urteil$/, calc: ({ get }) => (get('b-schicht') <= get('b-dickste') ? 'Ja, die nötige Schicht liegt unter' : 'Nein, die nötige Schicht wäre dicker') },
      { match: /> b-stehend$/, calc: ({ part }) => after(part.prompt, /Platte misst /) / after(part.prompt, /Schichten von /) },
      { match: /> b-liegend$/, calc: ({ part }) => num(/\\times ([\d{},]+)\\,/.exec(part.prompt)![1]) / after(part.prompt, /Schichten von /) },
      { match: /> b-gespart$/, calc: ({ item, get }) => ((get('b-stehend') - get('b-liegend')) * after(item.question, /Schicht kostet /)) / 60 },
      { match: /> c-winkel$/, calc: ({ part }) => Math.atan(after(part.prompt, /breiter: Auf /) / after(part.prompt, /die Schräge /)) * DEG },
      { match: /> c-urteil$/, calc: ({ item, get }) => (get('c-winkel') > after(item.question, /Schrägen ab /) ? 'Ohne Stütze, denn' : 'Mit Stütze, denn') },
    ])
    for (const key of ['maschine', 'gesamt', 'grenze', 'entscheiden', 'schicht', 'dickste', 'urteil', 'stehend', 'liegend', 'gespart', 'winkel']) expect(seen.get(key)?.right ?? 0, key).toBeGreaterThan(3)
    for (const key of ['gesamt', 'entscheiden', 'gespart']) expect(seen.get(key)!.own, key).toBeGreaterThan(5)
  })
})
