import { type Rational, ratToNumber } from '../rational.ts'

// Zahlen mit Einheit als Formel (M15 Schritt 1b): Dezimalkomma, schmaler Abstand vor der Einheit, Tausender mit schmalem Abstand
const thousands = (digits: string) => (digits.replace('-', '').length > 4 ? digits.replace(/\B(?=(\d{3})+$)/g, '\\,') : digits)
// kaufmännisch gerundet; der winzige Zuschlag fängt ab, dass der Rechner aus 20,185 · 100 nur 2018,4999… macht
const scaled = (x: number, factor: number) => Math.sign(x) * Math.round(Math.abs(x) * factor + 1e-6)
export function numberTex(x: number, digits = 2): string {
  const [whole, rest] = (scaled(x, 10 ** digits) / 10 ** digits).toString().split('.')
  return `${thousands(whole)}${rest ? `{,}${rest}` : ''}`
}
export const withUnit = (x: number, unit: string, digits?: number) => `$${numberTex(x, digits)}\\,${unit === '%' ? '\\%' : `\\text{${unit}}`}$`
export const hoursTex = (x: number) => withUnit(x, 'h')
// das Eurozeichen steht neben der Formel, denn KaTeX kennt es nicht
export const euroTex = (x: number, digits?: number) => `$${numberTex(x, digits)}$\u00a0€`
export const percentTex = (x: number) => withUnit(x, '%', 0)

// Beträge (Schritt 2): ganze Euro ohne Komma, sonst immer zwei Stellen („2{,}30“, nie „2{,}3“)
export function moneyNumber(r: Rational | number, digits: 0 | 2 | 'auto' = 'auto'): string {
  const x = typeof r === 'number' ? r : ratToNumber(r)
  const cents = scaled(x, 100)
  if (digits === 0 || (digits === 'auto' && cents % 100 === 0)) return numberTex(x, 0)
  const [whole, rest] = (cents / 100).toFixed(2).split('.')
  return `${thousands(whole)}{,}${rest}`
}
export const moneyTex = (r: Rational | number) => `$${moneyNumber(r)}$\u00a0€`
// Preis je Stück aus Cent, immer mit zwei Stellen: 230 → „2,30 €“
export const centNumber = (cents: number) => moneyNumber(cents / 100, 2)
export const centTex = (cents: number) => `$${centNumber(cents)}$\u00a0€`
export const pieceTex = (r: Rational | number) => `$${moneyNumber(r, 2)}$\u00a0€`
export const countTex = (n: Rational | number) => `$${numberTex(typeof n === 'number' ? n : ratToNumber(n), 0)}$ Stück`
// Umformgrad immer mit drei Stellen (Schritt 8): −0,470
export const phiNumber = (r: Rational | number) => (typeof r === 'number' ? r : ratToNumber(r)).toFixed(3).replace('.', '{,}')
