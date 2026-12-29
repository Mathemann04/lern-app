import { type Rational, rat, ratAdd, ratDiv, ratMul, ratToNumber } from '../rational.ts'

// Zentrierbohrung (M15 Schritt 3b, Vorlesung FGK-V 207–212): Formen und Größe. Formel aus der Vorlesung (lag der Prüfung bei):
//   d₁ ≈ 1,15 · √( (F_G1 + 2,5 · a · f · R_m) · 2,9 / R_m )
// F_G1 = Gewichtskraft an dieser Seite (die Hälfte), a = Schnitttiefe, f = Vorschub je Umdrehung, R_m = Zugfestigkeit; Kräfte in N, Maße in mm.
// Formen nach DIN 332-1: R gewölbt, A gerade, B und C gerade mit Schutzsenkung. Den Unterschied zwischen B und C fragt die App nicht ab
// (in freien Quellen nicht eindeutig gefunden, 29.12.2026).

export type CentreForm = 'R' | 'A' | 'B' | 'C'
export const CENTRE_FORMS: readonly { readonly id: CentreForm; readonly name: string; readonly seen: string; readonly use: string }[] = [
  { id: 'R', name: 'Form R', seen: 'Zentrierbohrung mit gewölbter Lauffläche', use: 'gewölbte Lauffläche' },
  { id: 'A', name: 'Form A', seen: 'Zentrierbohrung mit gerader Lauffläche, die bis zur Stirnfläche reicht', use: 'gerade Lauffläche, ohne Schutz' },
  { id: 'B', name: 'Form B', seen: 'Zentrierbohrung mit gerader Lauffläche und einer flacheren kegeligen Senkung davor', use: 'gerade Lauffläche, dazu eine kegelige Schutzsenkung' },
  { id: 'C', name: 'Form C', seen: 'Zentrierbohrung mit gerader Lauffläche und einer stumpfen Senkung davor', use: 'gerade Lauffläche, dazu eine Schutzsenkung' },
]
export const centreForm = (id: string) => CENTRE_FORMS.find((f) => f.id === id)

export type Cut = { readonly a: Rational; readonly f: Rational; readonly rm: number }
export const FACTOR = rat(115, 100)
export const CUT_FACTOR = rat(25, 10)
export const ROOT_FACTOR = rat(29, 10)

export const cutForce = ({ a, f, rm }: Cut): Rational => ratMul(ratMul(CUT_FACTOR, a), ratMul(f, rat(rm)))
// Zahl unter der Wurzel
export const radicand = (force: Rational, cut: Cut): Rational => ratDiv(ratMul(ratAdd(force, cutForce(cut)), ROOT_FACTOR), rat(cut.rm))
export const centreExact = (force: Rational, cut: Cut): number => 1.15 * Math.sqrt(ratToNumber(radicand(force, cut)))
export const roundTo = (x: number, digits: number): Rational => rat(Math.round(x * 10 ** digits), 10 ** digits)
export const centreD1 = (force: Rational, cut: Cut): Rational => roundTo(centreExact(force, cut), 2)

// größte Gewichtskraft an einer Seite, die eine vorhandene Bohrung d₁ trägt
export const maxForce = (d1: number, cut: Cut): number => ((d1 / 1.15) ** 2 * cut.rm) / 2.9 - ratToNumber(cutForce(cut))

// übliche Größen in mm (gestuft wie DIN 332-1); die Aufgabe nennt sie als „vorrätig“
export const SIZES: readonly number[] = [1.6, 2, 2.5, 3.15, 4, 5, 6.3, 8, 10]
export const nextSize = (d1: number) => SIZES.find((s) => s >= d1)
