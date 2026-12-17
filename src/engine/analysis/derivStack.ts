import type { DerivStack, Pt, StackFrame, StackSpecial } from './graph.ts'
import { decimalLatex, snapSweep } from './touchSweep.ts'

// Bild „f, f′ und f″ untereinander“ (M13 Schritt 8b-4, docs/PLAN-M13.md „f, f′ und f″ untereinander: so gebaut“): was das Bild an
// der Stelle des Reglers zeigt. Die Stellen und die Sätze an den besonderen Stellen rechnet die Aufgabe (curve/discStack.ts), hier
// nur der Satz an den übrigen Stellen; die Oberfläche (ui/draw/DerivStack.tsx) rechnet nichts selbst.

export type StackState = {
  readonly frame: StackFrame
  // besondere Stelle (Hoch-, Tief-, Sattel- oder Wendepunkt), sonst null
  readonly special: StackSpecial | null
  // kurze Tangente an f
  readonly tangent: readonly [Pt, Pt]
  // Satz unter dem Bild (Text mit Formeln)
  readonly text: string
}

// Formel in geschweiften Klammern: KaTeX bricht sie nicht um
const unbroken = (tex: string) => '$ {' + tex + '}$'
// so klein, dass es nur Rundung ist (die Stelle liegt genau auf einer Nullstelle)
const ZERO = 1e-9

// „$f'(x) \approx 1{,}24 > 0$, also steigt $f$.“; ganz nahe an 0 „knapp über 0“, auf einer Nullstelle „= 0“
function signSentence(name: string, v: number, up: string, down: string, flat: string): string {
  if (Math.abs(v) < ZERO) return `${unbroken(`${name}(x) = 0`)}${flat}.`
  const then = `also ${v > 0 ? up : down}`
  if (Math.abs(v) < 0.005) return `${unbroken(`${name}(x)`)} ist knapp ${v > 0 ? 'über' : 'unter'} $0$, ${then}.`
  return `${unbroken(`${name}(x) \\approx ${decimalLatex(v)} ${v > 0 ? '> 0' : '< 0'}`)}, ${then}.`
}

export function stackAt(stack: DerivStack, index: number): StackState {
  const i = Math.min(Math.max(0, Math.round(index)), stack.frames.length - 1)
  const frame = stack.frames[i]
  const [y, m] = frame.v
  const h = stack.tangentHalf
  const tangent: readonly [Pt, Pt] = [
    [frame.x - h, y - m * h],
    [frame.x + h, y + m * h],
  ]
  const special = stack.specials.find((s) => s.index === i) ?? null
  if (special) return { frame, special, tangent, text: special.text }
  const parts: string[] = []
  stack.panels.forEach((p, k) => {
    if (p.kind === 'd1') parts.push(signSentence("f'", frame.v[k], 'steigt $f$', 'fällt $f$', ': waagrechte Tangente'))
    if (p.kind === 'd2') parts.push(signSentence("f''", frame.v[k], 'ist $f$ linksgekrümmt', 'ist $f$ rechtsgekrümmt', ''))
  })
  // „Bei x = 0,35: f'(x) ≈ 1,24 > 0, also steigt f. f''(x) ≈ …“
  return { frame, special: null, tangent, text: `Bei ${unbroken(`x = ${decimalLatex(frame.x)}`)}: ${parts.join(' ')}` }
}

// Einrasten wie bei „Berührstelle ziehen“ (analysis/touchSweep.ts): auf den besonderen Stellen
export const snapStack = (stack: DerivStack, prev: number, next: number, drag = false): number => snapSweep({ hits: stack.specials }, prev, next, drag)
