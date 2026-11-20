// Gitter und Zahlen an den Achsen der Graphen (FunctionGraph, TangentGraph)

// schöner Abstand der Gitterlinien: 1, 2 oder 5 mal eine Zehnerpotenz, etwa n Linien
export function niceStep(span: number, n: number): number {
  const raw = span / n
  const e = Math.pow(10, Math.floor(Math.log10(raw)))
  const m = raw / e
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e
}

// Zahl an der Achse mit Dezimalkomma und echtem Minus
export const tickText = (x: number, step: number) => {
  const digits = Math.max(0, -Math.floor(Math.log10(step)))
  return (Math.abs(x) < step / 1e6 ? 0 : x).toFixed(digits).replace('.', ',').replace('-', '−')
}

// Gitterlinien in [from, to] mit dem Abstand step
export function gridLines(from: number, to: number, step: number): number[] {
  const out: number[] = []
  for (let v = Math.ceil(from / step) * step; v <= to; v += step) out.push(v)
  return out
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Zahl als LaTeX mit Dezimalkomma: ab 100 ganz, ab 10 eine Stelle, sonst zwei
export function decimal(v: number): string {
  const a = Math.abs(v)
  const digits = a >= 100 ? 0 : a >= 10 ? 1 : 2
  let s = v.toFixed(digits)
  if (digits > 0) s = s.replace(/\.?0+$/, '')
  if (s === '-0') s = '0'
  return s.replace('.', '{,}')
}
export const spoken = (v: number) => decimal(v).replace('{,}', ',').replace('-', 'minus ')
// Formel für RichText in geschweiften Klammern: KaTeX bricht sie dann nicht am ≈ oder = um. Als einfache Zeichenkette mit
// Leerzeichen nach dem $: Der Build machte aus `$${'{'}…` sonst ungültigen Code
export const unbroken = (tex: string) => '$ {' + tex + '}$'
