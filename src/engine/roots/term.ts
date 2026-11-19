import { toLatex } from '../expr/print.ts'
import { type Expr, div, mul, neg, num, pow, variable } from '../expr/types.ts'
import { type Rational, ONE, isInteger, isOne, isZero, rat, ratAdd, ratMul, ratNeg, ratSign, ratSub } from '../rational.ts'

// Wurzelterme (M13 Schritt 5c-2b, Wurzelgesetze): die Aufgabe so, wie sie dasteht, als Bruch aus Faktoren (Zahlen, Potenzen,
// Wurzeln, Klammern mit Hochzahl), und ihr exakter Wert als Produkt von Potenzen mit Bruch-Hochzahlen. Alle Buchstaben stehen
// für positive Zahlen, alle Zahlen sind positiv; so gelten die Wurzelgesetze ohne Beträge (√(a²) = a).

// Faktor: natürliche Zahl, Potenz (Buchstabe oder natürliche Zahl ≥ 2 als Basis; Hochzahl 1 heißt nur die Basis), Wurzel
// \sqrt[index]{inner} oder Klammer mit Hochzahl
export type Fac =
  | { readonly kind: 'num'; readonly value: bigint }
  | { readonly kind: 'pow'; readonly base: string | bigint; readonly exp: Rational }
  | { readonly kind: 'root'; readonly index: number; readonly inner: Flat }
  | { readonly kind: 'paren'; readonly inner: Flat; readonly exp: Rational }

// Bruch aus Faktoren: oben, unten, Vorzeichen davor
export type Flat = { readonly sign: 1 | -1; readonly top: readonly Fac[]; readonly bot: readonly Fac[] }

// --- Bauhelfer ---

export const fnum = (value: number | bigint): Fac => ({ kind: 'num', value: BigInt(value) })
export const fpow = (base: string | number | bigint, exp: number | Rational = 1): Fac => ({
  kind: 'pow',
  base: typeof base === 'string' ? base : BigInt(base),
  exp: typeof exp === 'number' ? rat(exp) : exp,
})
export const froot = (index: number, top: readonly Fac[], bot: readonly Fac[] = []): Fac => ({ kind: 'root', index, inner: { sign: 1, top, bot } })
export const fparen = (top: readonly Fac[], bot: readonly Fac[], exp: number | Rational): Fac => ({ kind: 'paren', inner: { sign: 1, top, bot }, exp: typeof exp === 'number' ? rat(exp) : exp })
export const flat = (top: readonly Fac[], bot: readonly Fac[] = [], sign: 1 | -1 = 1): Flat => ({ sign, top, bot })

export const isLetterBase = (b: string | bigint): b is string => typeof b === 'string'

// --- LaTeX ---

export const ratLatex = (r: Rational): string => toLatex(num(r))

function baseLatex(b: string | bigint): string {
  return typeof b === 'string' ? b : `${b}`
}

// Beginnt der Faktor mit einer Ziffer (dann braucht es davor einen Malpunkt)?
const startsWithDigit = (f: Fac) => f.kind === 'num' || (f.kind === 'pow' && !isLetterBase(f.base))

export function facLatex(f: Fac): string {
  switch (f.kind) {
    case 'num':
      return `${f.value}`
    case 'pow':
      return isOne(f.exp) ? baseLatex(f.base) : `${baseLatex(f.base)}^{${ratLatex(f.exp)}}`
    case 'root':
      return f.index === 2 ? `\\sqrt{${flatLatex(f.inner)}}` : `\\sqrt[${f.index}]{${flatLatex(f.inner)}}`
    case 'paren':
      return `\\left(${flatLatex(f.inner)}\\right)^{${ratLatex(f.exp)}}`
  }
}

// Malpunkt: vor Zahlen, nach Wurzeln und Klammern, nach Potenzen mit Zahl als Basis oder mit Bruch-Hochzahl, zwischen Potenzen
// derselben Basis (a \cdot a^{2}); sonst nebeneinander (2a\sqrt{3})
function needsDot(prev: Fac, f: Fac): boolean {
  if (startsWithDigit(f)) return true
  if (prev.kind === 'root' || prev.kind === 'paren') return true
  // eine Zahl mit Hochzahl 1 steht wie eine Zahl da (2t, nicht 2 \cdot t)
  if (prev.kind === 'pow' && ((!isLetterBase(prev.base) && !isOne(prev.exp)) || !isInteger(prev.exp))) return true
  if (prev.kind === 'pow' && f.kind === 'pow' && prev.base === f.base) return true
  return false
}

export function productLatex(list: readonly Fac[]): string {
  if (list.length === 0) return '1'
  return list.map((f, i) => (i === 0 ? facLatex(f) : `${needsDot(list[i - 1], f) ? ' \\cdot ' : ''}${facLatex(f)}`)).join('')
}

export function flatLatex(t: Flat): string {
  const body = t.bot.length === 0 ? productLatex(t.top) : `\\frac{${productLatex(t.top)}}{${productLatex(t.bot)}}`
  return t.sign < 0 ? `-${body}` : body
}

// --- Term für die Gegenprobe (expr/evaluate.ts) und den Vergleich im freien Modus ---

export function facExpr(f: Fac): Expr {
  switch (f.kind) {
    case 'num':
      return num(f.value)
    case 'pow': {
      const base = typeof f.base === 'string' ? variable(f.base) : num(f.base)
      return isOne(f.exp) ? base : pow(base, num(f.exp))
    }
    case 'root':
      return { kind: 'root', arg: flatExpr(f.inner), index: f.index }
    case 'paren':
      return pow(flatExpr(f.inner), num(f.exp))
  }
}

const productExpr = (list: readonly Fac[]): Expr => (list.length === 0 ? num(1) : list.length === 1 ? facExpr(list[0]) : mul(...list.map(facExpr)))

export function flatExpr(t: Flat): Expr {
  const body = t.bot.length === 0 ? productExpr(t.top) : div(productExpr(t.top), productExpr(t.bot))
  return t.sign < 0 ? neg(body) : body
}

// Buchstaben (sortiert)
export function lettersOf(t: Flat, into: Set<string> = new Set()): Set<string> {
  for (const f of [...t.top, ...t.bot]) {
    if (f.kind === 'pow' && typeof f.base === 'string') into.add(f.base)
    if (f.kind === 'root' || f.kind === 'paren') lettersOf(f.inner, into)
  }
  return into
}

// --- Exakter Wert: Vorzeichen und Potenzen von Primzahlen und Buchstaben mit Bruch-Hochzahlen ---

// Schlüssel „L:a“ für Buchstaben, „P:2“ für Primzahlen
export type Val = { readonly sign: 1 | -1; readonly exps: ReadonlyMap<string, Rational> }

// Primfaktoren einer natürlichen Zahl (Probedivision; die Zahlen der Aufgaben sind klein)
export function factorize(v: bigint): Array<[bigint, number]> {
  const out: Array<[bigint, number]> = []
  let rest = v
  for (let p = 2n; p * p <= rest; p += p === 2n ? 1n : 2n) {
    let k = 0
    while (rest % p === 0n) {
      rest /= p
      k++
    }
    if (k > 0) out.push([p, k])
  }
  if (rest > 1n) out.push([rest, 1])
  return out
}

export const isPrime = (v: bigint) => v >= 2n && factorize(v).length === 1 && factorize(v)[0][1] === 1

function addTo(map: Map<string, Rational>, key: string, e: Rational) {
  const sum = ratAdd(map.get(key) ?? rat(0), e)
  if (isZero(sum)) map.delete(key)
  else map.set(key, sum)
}

export const ONE_VAL: Val = { sign: 1, exps: new Map() }

export function numberVal(v: bigint, e: Rational = ONE): Val {
  if (v <= 0n) throw new Error('Nur natürliche Zahlen')
  const map = new Map<string, Rational>()
  for (const [p, k] of factorize(v)) addTo(map, `P:${p}`, ratMul(rat(k), e))
  return { sign: 1, exps: map }
}

export function valMul(a: Val, b: Val): Val {
  const map = new Map(a.exps)
  for (const [key, e] of b.exps) addTo(map, key, e)
  return { sign: (a.sign * b.sign) as 1 | -1, exps: map }
}

export function valInv(a: Val): Val {
  return { sign: a.sign, exps: new Map([...a.exps].map(([key, e]) => [key, ratNeg(e)])) }
}

export function valPow(a: Val, r: Rational): Val {
  if (a.sign < 0 && !isInteger(r)) throw new Error('Wurzel aus einer negativen Zahl')
  const sign = a.sign < 0 && isInteger(r) && r.n % 2n !== 0n ? -1 : 1
  const map = new Map<string, Rational>()
  for (const [key, e] of a.exps) addTo(map, key, ratMul(e, r))
  return { sign, exps: map }
}

export function facVal(f: Fac): Val {
  switch (f.kind) {
    case 'num':
      return numberVal(f.value)
    case 'pow': {
      if (typeof f.base === 'string') return isZero(f.exp) ? ONE_VAL : { sign: 1, exps: new Map([[`L:${f.base}`, f.exp]]) }
      return numberVal(f.base, f.exp)
    }
    case 'root':
      return valPow(valueOf(f.inner), rat(1, f.index))
    case 'paren':
      return valPow(valueOf(f.inner), f.exp)
  }
}

export function valueOf(t: Flat): Val {
  let v: Val = { sign: t.sign, exps: new Map() }
  for (const f of t.top) v = valMul(v, facVal(f))
  for (const f of t.bot) v = valMul(v, valInv(facVal(f)))
  return v
}

export function valEquals(a: Val, b: Val): boolean {
  if (a.sign !== b.sign || a.exps.size !== b.exps.size) return false
  for (const [key, e] of a.exps) {
    const o = b.exps.get(key)
    if (!o || o.n !== e.n || o.d !== e.d) return false
  }
  return true
}

export const sameValue = (a: Flat, b: Flat) => valEquals(valueOf(a), valueOf(b))

// --- Endformen ---

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
const lcm = (a: bigint, b: bigint) => (a / gcd(a, b)) * b

// ganzzahliger Teil (abgerundet) und Rest in [0, 1)
export function floorRat(r: Rational): bigint {
  const q = r.n / r.d
  return r.n < 0n && q * r.d !== r.n ? q - 1n : q
}
const fracPart = (r: Rational) => ratSub(r, rat(floorRat(r)))

const keysSorted = (v: Val) => [...v.exps.keys()].sort((a, b) => (a[0] !== b[0] ? (a[0] === 'P' ? -1 : 1) : a[0] === 'P' ? Number(BigInt(a.slice(2)) - BigInt(b.slice(2))) : a.localeCompare(b)))

// Wurzelform (auch für reine Zahlen): Zahl gekürzt, Buchstaben außerhalb mit ganzen Hochzahlen, höchstens eine Wurzel (Index =
// kleinstes gemeinsames Vielfaches der Nenner der Hochzahlen) mit ganzzahligem Radikanden ohne k-te Potenzen, Nenner ohne Wurzel:
// 2^{-1/2} = √2 / 2, a^{7/6} = a·⁶√a, x^{-1/3} = ∛(x²) / x
export function rootForm(v: Val): Flat {
  let coefTop = 1n
  let coefBot = 1n
  let radNum = 1n
  const outTop: Fac[] = []
  const outBot: Fac[] = []
  const radLetters: Array<[string, Rational]> = []
  let m = 1n
  for (const key of keysSorted(v)) m = lcm(m, fracPart(v.exps.get(key)!).d)
  for (const key of keysSorted(v)) {
    const e = v.exps.get(key)!
    const fl = floorRat(e)
    const fr = fracPart(e)
    if (key.startsWith('P:')) {
      const p = BigInt(key.slice(2))
      if (fl > 0n) coefTop *= p ** fl
      if (fl < 0n) coefBot *= p ** -fl
      if (!isZero(fr)) radNum *= p ** ((fr.n * m) / fr.d)
    } else {
      const name = key.slice(2)
      if (fl > 0n) outTop.push(fpow(name, rat(fl)))
      if (fl < 0n) outBot.push(fpow(name, rat(-fl)))
      if (!isZero(fr)) radLetters.push([name, rat((fr.n * m) / fr.d)])
    }
  }
  const top: Fac[] = []
  if (coefTop !== 1n) top.push(fnum(coefTop))
  top.push(...outTop)
  if (m > 1n) top.push(froot(Number(m), [...(radNum !== 1n ? [fnum(radNum)] : []), ...radLetters.map(([name, e]) => fpow(name, e))]))
  const bot: Fac[] = []
  if (coefBot !== 1n) bot.push(fnum(coefBot))
  bot.push(...outBot)
  return { sign: v.sign, top, bot }
}

// Potenzform: Zahlen ausgerechnet (Primzahlen mit Bruch-Hochzahl bleiben Potenzen), Buchstaben als Potenzen, negative Hochzahlen
// im Nenner: a^{-1/2} b^{2/3} = b^{2/3} / a^{1/2}
export function powerForm(v: Val): Flat {
  let coefTop = 1n
  let coefBot = 1n
  const top: Fac[] = []
  const bot: Fac[] = []
  for (const key of keysSorted(v)) {
    const e = v.exps.get(key)!
    const base: string | bigint = key.startsWith('P:') ? BigInt(key.slice(2)) : key.slice(2)
    const positive = ratSign(e) > 0
    const abs = positive ? e : ratNeg(e)
    if (typeof base !== 'string' && isInteger(abs)) {
      if (positive) coefTop *= base ** abs.n
      else coefBot *= base ** abs.n
      continue
    }
    ;(positive ? top : bot).push(fpow(base, abs))
  }
  return {
    sign: v.sign,
    top: [...(coefTop !== 1n ? [fnum(coefTop)] : []), ...top],
    bot: [...(coefBot !== 1n ? [fnum(coefBot)] : []), ...bot],
  }
}

// --- Hilfen für die Schritte ---

// Monom mit ganzen Hochzahlen: Zahl (positiv, als Bruch) und Buchstaben (Hochzahlen auch negativ)
export type Mono = { readonly num: bigint; readonly den: bigint; readonly letters: ReadonlyMap<string, bigint> }

// Wert eines Bruchs aus Zahlen und Buchstaben-Potenzen mit ganzen Hochzahlen als Monom; null, wenn es nicht geht
export function monoOf(t: Flat): Mono | null {
  let numer = 1n
  let denom = 1n
  const letters = new Map<string, bigint>()
  const add = (f: Fac, side: 1 | -1): boolean => {
    if (f.kind === 'num') {
      if (side > 0) numer *= f.value
      else denom *= f.value
      return true
    }
    if (f.kind === 'pow' && isInteger(f.exp)) {
      if (typeof f.base === 'string') {
        const e = (letters.get(f.base) ?? 0n) + BigInt(side) * f.exp.n
        if (e === 0n) letters.delete(f.base)
        else letters.set(f.base, e)
        return true
      }
      const k = f.exp.n * BigInt(side)
      if (k >= 0n) numer *= f.base ** k
      else denom *= f.base ** -k
      return true
    }
    return false
  }
  for (const f of t.top) if (!add(f, 1)) return null
  for (const f of t.bot) if (!add(f, -1)) return null
  const g = gcd(numer, denom)
  return { num: numer / g, den: denom / g, letters }
}

export const monoMul = (a: Mono, b: Mono): Mono => {
  const letters = new Map(a.letters)
  for (const [l, e] of b.letters) {
    const s = (letters.get(l) ?? 0n) + e
    if (s === 0n) letters.delete(l)
    else letters.set(l, s)
  }
  const n = a.num * b.num
  const d = a.den * b.den
  const g = gcd(n, d)
  return { num: n / g, den: d / g, letters }
}

export const monoInv = (a: Mono): Mono => ({ num: a.den, den: a.num, letters: new Map([...a.letters].map(([l, e]) => [l, -e])) })

export const ONE_MONO: Mono = { num: 1n, den: 1n, letters: new Map() }

// Monom als Faktoren oben und unten (Zahl vorn, Buchstaben alphabetisch)
export function monoFacs(m: Mono): { top: Fac[]; bot: Fac[] } {
  const names = [...m.letters.keys()].sort()
  const top: Fac[] = [...(m.num !== 1n ? [fnum(m.num)] : [])]
  const bot: Fac[] = [...(m.den !== 1n ? [fnum(m.den)] : [])]
  for (const l of names) {
    const e = m.letters.get(l)!
    if (e > 0n) top.push(fpow(l, rat(e)))
    else bot.push(fpow(l, rat(-e)))
  }
  return { top, bot }
}

export const isOneMono = (m: Mono) => m.num === 1n && m.den === 1n && m.letters.size === 0

// k-te Wurzel ziehen, so weit es geht: Zahl n = s^k · t mit größtem s; Buchstabe a^e = (a^{⌊e/k⌋})^k · a^{e mod k}
export function extractInt(n: bigint, k: number): { out: bigint; rest: bigint } {
  let out = 1n
  let rest = 1n
  for (const [p, e] of factorize(n)) {
    out *= p ** BigInt(Math.floor(e / k))
    rest *= p ** BigInt(e % k)
  }
  return { out, rest }
}

export const gcdOf = gcd
