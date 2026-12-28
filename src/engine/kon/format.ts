// Zahlen mit Einheit als Formel (M15 Schritt 1b): Dezimalkomma, schmaler Abstand vor der Einheit, Tausender mit schmalem Abstand
const thousands = (digits: string) => (digits.length > 4 ? digits.replace(/\B(?=(\d{3})+$)/g, '\\,') : digits)
export function numberTex(x: number, digits = 2): string {
  const [whole, rest] = (Math.round(x * 10 ** digits) / 10 ** digits).toString().split('.')
  return `${thousands(whole)}${rest ? `{,}${rest}` : ''}`
}
export const withUnit = (x: number, unit: string, digits?: number) => `$${numberTex(x, digits)}\\,${unit === '%' ? '\\%' : `\\text{${unit}}`}$`
export const hoursTex = (x: number) => withUnit(x, 'h')
// das Eurozeichen steht neben der Formel, denn KaTeX kennt es nicht
export const euroTex = (x: number, digits?: number) => `$${numberTex(x, digits)}$\u00a0€`
export const percentTex = (x: number) => withUnit(x, '%', 0)
