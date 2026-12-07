import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { FUNCTION_CARD_LIST } from '../explain/functionCards.ts'
import { LIMIT_CARD_LIST } from '../explain/limitCards.ts'
import { parseRichText } from '../explain/richText.ts'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import { type Analysis, type Unit } from './chain.ts'
import { EDGE_CARD, type EdgePair, LIMIT_RULE_CARDS, edgePairs, edgeSteps, edgeTrace } from './edges.ts'
import { EDGE_ERROR_IDS, EDGE_LIMIT_IDS, FUNCTION_ERROR_RULES } from './functionErrorRules.ts'
import { isErrorOf } from '../errorCatalog.ts'
import { type Pt, ptEq, ptValue } from './interval.ts'
import { type InverseFamily, buildInverse } from './inverseTasks.ts'
import { LIMIT_ERROR_RULES } from './limitErrorRules.ts'
import { PARAM_REF, paramEnv } from './param.ts'

// Verhalten am Rand (M13 Schritt 5a-2a): Jeder Grenzwert wird unabhängig mit Kommazahlen an der angezeigten Funktion
// nachgeprüft (Werte immer näher am Rand bzw. immer größere |x|), jede falsche Antwort stammt aus einem bekannten Fehler,
// jeder neue Fehler kommt vor und steht auf einer Karte. Seit M13 Schritt 5a-2b auch Funktionen mit Parameter: nachgeprüft für
// mehrere Werte des Parameters.

// Familien der Klausuraufgabe und weitere mit offenen Rändern
const FAMILIES: readonly InverseFamily[] = ['logistic', 'logisticGap', 'recipLn', 'negLn', 'expDecay', 'mob', 'expRecip', 'mobExp', 'recip', 'exp', 'ln', 'lnExp', 'logisticPar', 'gapPar', 'negLnPar', 'recipLnPar', 'expRecipPar', 'expDecayK', 'logisticK']
// Werte des Parameters für die Gegenprobe (ohne Parameter nur einer)
const PARAM_VALUES = [0.37, PARAM_REF, 6.1]

type Built = { readonly family: InverseFamily; readonly expr: Expr; readonly latex: string; readonly units: readonly Unit[]; readonly analysis: Analysis; readonly steps: readonly GuidedStep[]; readonly pairs: readonly EdgePair[]; readonly param?: string }

const cache = new Map<InverseFamily, Built[]>()
function built(family: InverseFamily): Built[] {
  let list = cache.get(family)
  if (list) return list
  list = []
  for (let seed = 1; list.length < 120 && seed < 2000; seed++) {
    const rng = createRng(`ränder:${family}:${seed}`)
    const t = buildInverse(rng, 4, family)
    if (!t || t.given) continue
    const e = edgeSteps(rng, t.units, t.analysis)
    if (!e) continue
    list.push({ family, expr: t.expr, latex: t.functionLatex, units: t.units, analysis: t.analysis, steps: e.steps, pairs: e.pairs, ...(t.param ? { param: t.param } : {}) })
  }
  cache.set(family, list)
  return list
}

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// Stellen immer näher am Rand bzw. immer weiter draußen
// (für ±∞ vom anderen Rand des äußersten Stücks aus: base)
function approach(x: Pt, side: 1 | -1, base: number, pv: number): number[] {
  if (x.kind === 'inf') return [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1e3, 1e4, 1e6, 1e10, 1e20, 1e50, 1e100].map((k) => base + x.sign * k)
  const a = ptValue(x, pv)
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((k) => a + side * Math.max(1, Math.abs(a)) * 10 ** -k)
}

// Grenzwert numerisch plausibel? Gerechnet wird, bis die Zahlen zu groß werden (e^{1000} gibt es nicht). Endlich: Der Abstand
// wird kleiner und ist am Ende klein; ±∞: Die Werte laufen stetig in diese Richtung, über 10 hinaus bzw. deutlich (ln).
function plausible(f: Expr, x: Pt, side: 1 | -1, limit: Pt, base: number, pv = PARAM_REF): { ok: boolean; values: number[] } {
  const values: number[] = []
  for (const v of approach(x, side, base, pv)) {
    const y = evaluate(f, { ...paramEnv(pv), x: v })
    if (!Number.isFinite(y)) break
    values.push(y)
  }
  if (values.length < 2) return { ok: false, values }
  if (limit.kind === 'inf') {
    const last = values.at(-1)!
    const rising = values.every((v, i) => i === 0 || limit.sign * v >= limit.sign * values[i - 1] - 1e-9)
    // ein Logarithmus wächst langsam: dann reicht es, dass die Werte stetig und deutlich in diese Richtung laufen
    return { ok: rising && (limit.sign * last > 10 || limit.sign * (last - values[0]) > 8), values }
  }
  const L = ptValue(limit, pv)
  const gaps = values.map((v) => Math.abs(v - L))
  const shrinking = gaps.every((g, i) => i === 0 || g <= gaps[i - 1] + 1e-9)
  return { ok: values.length >= 3 && shrinking && gaps.at(-1)! < 0.5 && gaps.at(-1)! <= 0.6 * gaps[0] + 1e-9, values }
}

describe.each(FAMILIES)('Verhalten am Rand: %s', (family) => {
  it('genug Aufgaben mit offenen Rändern; jeder Grenzwert stimmt mit Kommazahlen an der angezeigten Funktion', () => {
    const list = built(family)
    expect(list.length, family).toBe(120)
    for (const t of list) {
      for (const pair of t.pairs) {
        for (const e of pair.edges) {
          for (const pv of t.param ? PARAM_VALUES : [PARAM_REF]) {
            // für ±∞: Stellen im äußersten Stück (rechts bzw. links von seinem anderen Rand)
            const piece = e.x.pt.kind === 'inf' && e.x.pt.sign > 0 ? t.analysis.pieces.at(-1)!.x.lo : t.analysis.pieces[0].x.hi
            const base = piece.kind === 'inf' ? 0 : ptValue(piece, pv)
            const check = plausible(t.expr, e.x.pt, e.x.side, e.limit.pt, base, pv)
            expect(check.ok, `${t.latex} (Parameter ${pv}): x → ${ptValue(e.x.pt, pv)} (${e.x.side}), Grenzwert ${ptValue(e.limit.pt, pv)}, Werte ${check.values.join('; ')}`).toBe(true)
          }
          // von innen nach außen gerechnet dasselbe
          expect(ptEq(edgeTrace(t.units, e.x)!.at(-1)!.pt, e.limit.pt), t.latex).toBe(true)
        }
        // an einer Lücke ist f nicht definiert
        if (pair.kind === 'gap' && (pair.edges[0].x.pt.kind === 'rat' || pair.edges[0].x.pt.kind === 'par')) {
          for (const pv of t.param ? PARAM_VALUES : [PARAM_REF]) expect(Number.isFinite(evaluate(t.expr, { ...paramEnv(pv), x: ptValue(pair.edges[0].x.pt, pv) })), t.latex).toBe(false)
        }
      }
      // eine Frage je Paar: äußere Ränder, Lücken
      expect(t.steps.map((s) => s.id), t.latex).toEqual(['rand', ...t.pairs.slice(1).map((_, i) => (i === 0 ? 'luecke' : `luecke-${i + 1}`))])
    }
  })

  it('Fragen: eine richtige Antwort, mindestens drei, Fehler bekannt, nie gleich der richtigen; lesbar', () => {
    const known = new Set([...FUNCTION_ERROR_RULES, ...LIMIT_ERROR_RULES].map((r) => r.id))
    for (const t of built(family)) {
      for (const s of t.steps) {
        expect(s.choices.filter((c) => c.correct), t.latex).toHaveLength(1)
        expect(s.choices.length, `${t.latex}: ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(s.choices.map((c) => c.content)).size, t.latex).toBe(s.choices.length)
        for (const c of s.choices) {
          expectRenderable(c.content, t.latex)
          if (c.correct) continue
          expect(known.has(c.errorRuleId!), `${t.latex}: ${c.errorRuleId}`).toBe(true)
          expect(c.whyWrong, t.latex).toBeDefined()
        }
        for (const text of [s.question, s.hint, s.explanation.detailed, s.explanation.short]) expectRenderable(text, `${t.latex}: ${s.id}`)
        // Karten: die zum Rand und die zu den Fehlern aus „Grenzwerte“
        expect(s.cards[0]).toBe(EDGE_CARD)
        for (const c of s.choices) if (c.errorRuleId && LIMIT_RULE_CARDS[c.errorRuleId]) expect(s.cards, c.errorRuleId).toContain(LIMIT_RULE_CARDS[c.errorRuleId])
      }
    }
  })
})

describe('Verhalten am Rand: Fehler und Karten', () => {
  it('jeder neue Fehler am Rand kommt vor und steht auf der Karte „Verhalten an den Rändern“', () => {
    const used = new Set(FAMILIES.flatMap((f) => built(f).flatMap((t) => t.steps.flatMap((s) => s.choices.map((c) => c.errorRuleId)))))
    const card = FUNCTION_CARD_LIST.find((c) => c.id === EDGE_CARD)!
    for (const id of EDGE_ERROR_IDS) {
      expect(used.has(id), id).toBe(true)
      expect(card.errors, id).toContain(id)
    }
    expect([...card.errors].sort()).toEqual([...EDGE_ERROR_IDS].sort())
  })

  it('jeder Fehler aus „Grenzwerte“ steht auf der Karte, die die Frage zeigt', () => {
    for (const [rule, cardId] of Object.entries(LIMIT_RULE_CARDS)) {
      expect(LIMIT_CARD_LIST.find((c) => c.id === cardId)?.errors, `${rule} auf ${cardId}`).toContain(rule)
    }
  })

  // seit der Prüfung von M14 Schritt 4: Fehler aus „Grenzwerte“ zählen im Fortschritt auch bei Umkehrfunktionen und Grundbegriffe
  it('jeder Fehler aus „Grenzwerte“, der am Rand vorkommt, hat eine Karte und steht in den Fehlerlisten der Themen', () => {
    const used = new Set(FAMILIES.flatMap((f) => built(f).flatMap((t) => t.steps.flatMap((s) => s.choices.map((c) => c.errorRuleId ?? '')))))
    const limits = [...used].filter((id) => id.startsWith('lim-'))
    expect(limits.length).toBeGreaterThan(3)
    for (const id of limits) expect(Object.keys(LIMIT_RULE_CARDS), id).toContain(id)
    expect([...EDGE_LIMIT_IDS].sort()).toEqual(Object.keys(LIMIT_RULE_CARDS).sort())
    for (const id of EDGE_LIMIT_IDS) {
      expect(isErrorOf('funktionen', id), id).toBe(true)
      expect(isErrorOf('grundbegriffe', id), id).toBe(true)
    }
  })

  it('ein Rand, der dazugehört (Parabel mit x ≥ h), hat keinen Grenzwert: keine Frage', () => {
    const t = buildInverse(createRng('ränder:parabel'), 4, 'parabola')!
    expect(edgePairs(t.analysis)).toBeNull()
  })
})
