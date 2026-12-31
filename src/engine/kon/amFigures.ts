import { type AmCategory, type AmId, AM_CATEGORIES } from './additive.ts'

// Bilder zu „Additive Fertigungsverfahren“ (M15 Schritt 9): Ids und Bedeutung, gezeichnet in ui/kon/PrintProcessView.tsx und PrintDataView.tsx.
//   kon-druckprinzip:<Kategorie>          Prinzipbild, ohne Namen
//   kon-druckprinzip-lauf:<Kategorie>     dasselbe zum Ablaufenlassen, mit Namen
//   kon-druckweg                          vom Modell am Rechner bis zum fertigen Teil in sechs Bildern
//   kon-pyramide                          Dreieck der Druck-Kunststoffe mit allen Namen
//   kon-pyramide:felder                   Stufen und Aufbau benannt, die sechs Kunststoffe als Nummern 1 bis 6
//   kon-pyramide:achsen                   Kunststoffe benannt, Stufen (1 bis 3) und Aufbau (4, 5) als Nummern
//   kon-schichtstapel:<H>-<h>             Teil mit Höhe und vergrößerter Schicht, Maße in mm
//   kon-stufen:<h>[-<h>]                  Schräge aus Schichten, eine oder zwei Schichtdicken in mm nebeneinander
//   kon-stufen-spiel                      Schichtdicke schieben: Stufen, Anzahl der Schichten und Druckzeit
//   kon-stueckkosten[:<Reihenfolge>]      Kosten je Stück über der Stückzahl; mit Reihenfolge der Buchstaben d, z, s: Nummern statt Namen
//   kon-werkzeugkosten:<Werkzeug>-<Guss>-<Druck>[,s]  Kosten von Spritzguss und Druck über der Stückzahl; s: mit der Stückzahl, ab der beide gleich viel kosten

export type CurveId = 'd' | 'z' | 's'
export const CURVES: Readonly<Record<CurveId, { readonly name: string; readonly look: string }>> = {
  d: { name: '3D-Druck', look: 'fast waagerecht' },
  z: { name: 'Zerspanen', look: 'fällt am Anfang etwas, dann flach' },
  s: { name: 'Spritzgießen', look: 'beginnt sehr hoch, endet am tiefsten' },
}
export const CURVE_IDS: readonly CurveId[] = ['d', 'z', 's']
export type AmFigure =
  | { readonly kind: 'amprinciple'; readonly category: AmCategory }
  | { readonly kind: 'amrun'; readonly category: AmCategory }
  | { readonly kind: 'amway' }
  | { readonly kind: 'pyramid'; readonly mode: 'names' | 'fields' | 'axes' }
  | { readonly kind: 'stack'; readonly height: number; readonly layer: number }
  | { readonly kind: 'slope'; readonly layers: readonly number[] }
  | { readonly kind: 'slopeplay' }
  | { readonly kind: 'unitcurves'; readonly order: readonly CurveId[] | null }
  | { readonly kind: 'toolcosts'; readonly tool: number; readonly moulded: number; readonly print: number; readonly solved: boolean }

const KINDS: readonly string[] = ['amprinciple', 'amrun', 'amway', 'pyramid', 'stack', 'slope', 'slopeplay', 'unitcurves', 'toolcosts']
export const isAmFigure = (f: { readonly kind: string }): f is AmFigure => KINDS.includes(f.kind)

export const principleId = (id: AmId) => `kon-druckprinzip:${id}`
export const principleRunId = (id: AmId) => `kon-druckprinzip-lauf:${id}`
export const wayId = () => 'kon-druckweg'
export const pyramidId = (mode: 'names' | 'fields' | 'axes' = 'names') => (mode === 'names' ? 'kon-pyramide' : `kon-pyramide:${mode === 'fields' ? 'felder' : 'achsen'}`)
export const stackId = (height: number, layer: number) => `kon-schichtstapel:${height}-${layer}`
export const slopeId = (...layers: readonly number[]) => `kon-stufen:${layers.join('-')}`
export const slopePlayId = () => 'kon-stufen-spiel'
export const curvesId = (order?: readonly CurveId[]) => (order ? `kon-stueckkosten:${order.join('')}` : 'kon-stueckkosten')
export const toolCostsId = (tool: number, moulded: number, print: number, solved = false) => `kon-werkzeugkosten:${tool}-${moulded}-${print}${solved ? ',s' : ''}`

const NUMBERS = /^\d+(\.\d+)?(-\d+(\.\d+)?)*$/
const numbers = (text: string, ...counts: readonly number[]): number[] | null => {
  const list = NUMBERS.test(text) ? text.split('-').map(Number) : []
  return counts.includes(list.length) && list.every((x) => x > 0) ? list : null
}
export const LAYER_LIMITS = { min: 0.05, max: 0.8 } as const
const isLayer = (h: number) => h >= LAYER_LIMITS.min && h <= LAYER_LIMITS.max

export function amFigure(name: string, rest: readonly string[]): AmFigure | null {
  const [one = '', two] = rest
  const single = rest.length === 1
  const bare = rest.length === 0
  switch (name) {
    case 'kon-druckprinzip':
    case 'kon-druckprinzip-lauf': {
      const category = single ? AM_CATEGORIES.find((c) => c.id === one) : undefined
      return category ? { kind: name === 'kon-druckprinzip' ? 'amprinciple' : 'amrun', category } : null
    }
    case 'kon-druckweg':
      return bare ? { kind: 'amway' } : null
    case 'kon-pyramide':
      if (bare) return { kind: 'pyramid', mode: 'names' }
      return single && (one === 'felder' || one === 'achsen') ? { kind: 'pyramid', mode: one === 'felder' ? 'fields' : 'axes' } : null
    case 'kon-schichtstapel': {
      const n = single ? numbers(one, 2) : null
      return n && isLayer(n[1]) && n[0] >= 2 && n[0] <= 400 ? { kind: 'stack', height: n[0], layer: n[1] } : null
    }
    case 'kon-stufen': {
      const n = single ? numbers(one, 1, 2) : null
      return n && n.every(isLayer) ? { kind: 'slope', layers: n } : null
    }
    case 'kon-stufen-spiel':
      return bare ? { kind: 'slopeplay' } : null
    case 'kon-stueckkosten': {
      if (bare) return { kind: 'unitcurves', order: null }
      const order = one.split('') as CurveId[]
      return single && order.length === 3 && CURVE_IDS.every((c) => order.includes(c)) ? { kind: 'unitcurves', order } : null
    }
    case 'kon-werkzeugkosten': {
      const n = numbers(one, 3)
      if (!n || n[1] >= n[2] || rest.length > 2 || (two !== undefined && two !== 's')) return null
      return { kind: 'toolcosts', tool: n[0], moulded: n[1], print: n[2], solved: two === 's' }
    }
  }
  return null
}

const de = (x: number) => String(x).replace('.', ',')

// nur, was man sieht: nie die Antwort (Kategorie, Kunststoff, Verfahren zur Kurve)
export function amFigureText(f: AmFigure): string {
  switch (f.kind) {
    case 'amprinciple':
      return f.category.seen
    case 'amrun':
      return `${f.category.name}: ${f.category.does}. Das Teil wächst Schicht für Schicht.`
    case 'amway':
      return 'Sechs Bilder: Modell am Rechner, Oberfläche aus Dreiecken, in Schichten geschnitten, im Drucker, vom Druckbett genommen, fertig nachgearbeitet.'
    case 'pyramid':
      if (f.mode === 'fields') return 'Dreieck mit drei Stufen und zwei Hälften. Stufen und Hälften sind beschriftet, die sechs Kunststoffe sind durch die Nummern 1 bis 6 ersetzt.'
      if (f.mode === 'axes') return 'Dreieck mit den sechs Kunststoffen. Die drei Stufen und die beiden Hälften sind durch die Nummern 1 bis 5 ersetzt.'
      return 'Dreieck der Druck-Kunststoffe. Unten PLA und ABS, in der Mitte PA und PC, oben PEEK und PEI. Links die teilkristallinen, rechts die amorphen.'
    case 'stack':
      return `Ein Teil auf dem Druckbett, ${de(f.height)} mm hoch. Vergrößert daneben einzelne Schichten, jede ${de(f.layer)} mm dick.`
    case 'slope':
      return f.layers.length === 1 ? `Schräge Fläche aus Schichten von ${de(f.layers[0])} mm, sie sieht aus wie eine Treppe.` : `Zweimal dieselbe schräge Fläche, links aus Schichten von ${de(f.layers[0])} mm, rechts von ${de(f.layers[1])} mm.`
    case 'slopeplay':
      return 'Eine schräge Fläche aus Schichten. Mit dem Regler wählt man die Schichtdicke und sieht Stufen, Anzahl der Schichten und Druckzeit.'
    case 'unitcurves':
      return f.order ? `Kosten je Stück über der Stückzahl mit drei Kurven. ${f.order.map((c, i) => `Kurve ${i + 1}: ${CURVES[c].look}`).join('. ')}.` : `Kosten je Stück über der Stückzahl. ${CURVE_IDS.map((c) => `${CURVES[c].name}: ${CURVES[c].look}`).join('. ')}.`
    case 'toolcosts':
      return `Kosten über der Stückzahl als zwei Geraden. Drucken beginnt bei null und steigt steil, Spritzgießen beginnt bei ${de(f.tool)} € und steigt flach.${f.solved ? ' Der Schnittpunkt ist markiert.' : ''}`
  }
}
