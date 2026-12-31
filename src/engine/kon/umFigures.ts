import { ratToNumber, type Rational } from '../rational.ts'
import { type FormMetal, diameterFor, flowAfter, formMetal, volume } from './forming.ts'
import { type RollId, type Rolling, rolling } from './formingKinds.ts'
import { type SampleSet, type Struct, type StructId, structById } from './texture.ts'

// Bilder zu „Grundlagen der Umformtechnik“ (M15 Schritt 8): Ids und Bedeutung, gezeichnet in ui/kon/UpsetView.tsx, RollView.tsx, TextureView.tsx.
//   kon-stauchen:<d0>-<h0>-<h1>        Zylinder vorher und nachher, ohne neuen Durchmesser
//   kon-stauchen-spiel                 Stauchen zum Anfassen: Höhe schieben, das Volumen bleibt
//   kon-quader:<h>-<b>-<l>,<h>-<b>-<l>  Quader vorher und nachher mit Maßen
//   kon-walzart:<Art>                  Walzen und Werkstück, ohne Namen und ohne Drehsinn
//   kon-walzart-lauf:<Art>             dasselbe zum Ablaufenlassen, mit Drehsinn und Namen
//   kon-walzenform:<zylinder|ballig>   Walzen und Band von vorn, unter Last
//   kon-fasern:<gewalzt|geschnitten>   Faserverlauf im Gewinde
//   kon-fliesskurve:<Werkstoff>-<φ>[,m]  Fließkurve mit Anfangs- und Endwert; m: mit Mittelwert
//   kon-kornbild:<Gefüge>[,<0–2>]      Gefüge mit Strichmuster, ohne Namen
//   kon-textur-spiel                   Blech walzen: Dicke schieben, Körner strecken sich und richten sich aus
//   kon-proben:<a>-<b>-<c>             Zugfestigkeit längs, schräg und quer zur Walzrichtung
//   kon-napf:<glatt|zipfel>            Tiefgezogener Napf mit geradem oder welligem Rand
//   kon-versetzungen:<wenig|viel>      Kristallgitter mit wenigen oder vielen Versetzungen

export type Block = readonly [number, number, number]
export type FibreId = 'gewalzt' | 'geschnitten'
export type CrownId = 'zylinder' | 'ballig'
export type CupId = 'glatt' | 'zipfel'
export type DensityId = 'wenig' | 'viel'
export type UmFigure =
  | { readonly kind: 'upset'; readonly d0: number; readonly h0: number; readonly h1: number; readonly d1: number }
  | { readonly kind: 'upsetplay' }
  | { readonly kind: 'block'; readonly before: Block; readonly after: Block }
  | { readonly kind: 'rolling'; readonly roll: Rolling }
  | { readonly kind: 'rollingplay'; readonly roll: Rolling }
  | { readonly kind: 'crown'; readonly crown: CrownId }
  | { readonly kind: 'fibre'; readonly fibre: FibreId }
  | { readonly kind: 'flowcurve'; readonly metal: FormMetal; readonly phi: number; readonly mean: boolean }
  | { readonly kind: 'grains'; readonly struct: Struct; readonly variant: number }
  | { readonly kind: 'textureplay' }
  | { readonly kind: 'samples'; readonly values: SampleSet }
  | { readonly kind: 'cup'; readonly cup: CupId }
  | { readonly kind: 'dislocations'; readonly density: DensityId }

const KINDS: readonly string[] = ['upset', 'upsetplay', 'block', 'rolling', 'rollingplay', 'crown', 'fibre', 'flowcurve', 'grains', 'textureplay', 'samples', 'cup', 'dislocations']
export const isUmFigure = (f: { readonly kind: string }): f is UmFigure => KINDS.includes(f.kind)

const id = (x: number | Rational) => String(typeof x === 'number' ? x : ratToNumber(x))
export const upsetId = (u: { readonly d: number; readonly h0: number; readonly h1: number }) => `kon-stauchen:${u.d}-${u.h0}-${u.h1}`
export const upsetPlayId = () => 'kon-stauchen-spiel'
export const blockId = (before: Block, after: Block) => `kon-quader:${before.join('-')},${after.join('-')}`
export const rollingId = (r: RollId) => `kon-walzart:${r}`
export const rollingPlayId = (r: RollId) => `kon-walzart-lauf:${r}`
export const crownId = (c: CrownId) => `kon-walzenform:${c}`
export const fibreId = (f: FibreId) => `kon-fasern:${f}`
export const flowId = (m: FormMetal, phi: number | Rational, mean = false) => `kon-fliesskurve:${m.id}-${id(phi)}${mean ? ',m' : ''}`
export const grainId = (s: StructId, variant = 0) => `kon-kornbild:${s}${variant > 0 ? `,${variant}` : ''}`
export const texturePlayId = () => 'kon-textur-spiel'
export const samplesId = (s: SampleSet) => `kon-proben:${s.join('-')}`
export const cupId = (c: CupId) => `kon-napf:${c}`
export const dislocationId = (d: DensityId) => `kon-versetzungen:${d}`

export const VARIANTS = 3
const NUMBERS = /^\d+(\.\d+)?(-\d+(\.\d+)?)+$/
const numbers = (text: string, count: number): number[] | null => {
  const list = NUMBERS.test(text) ? text.split('-').map(Number) : []
  return list.length === count && list.every((x) => x > 0) ? list : null
}

export function umFigure(name: string, rest: readonly string[]): UmFigure | null {
  const [one = '', two] = rest
  const single = rest.length === 1
  switch (name) {
    case 'kon-stauchen': {
      const n = single ? numbers(one, 3) : null
      if (!n || n[2] >= n[1] || n[1] > 2 * n[0]) return null
      return { kind: 'upset', d0: n[0], h0: n[1], h1: n[2], d1: ratToNumber(diameterFor(volume(n[0], n[1]), n[2])) }
    }
    case 'kon-stauchen-spiel':
      return rest.length === 0 ? { kind: 'upsetplay' } : null
    case 'kon-quader': {
      const [a, b] = [numbers(one, 3), numbers(two ?? '', 3)]
      return a && b && rest.length === 2 ? { kind: 'block', before: a as unknown as Block, after: b as unknown as Block } : null
    }
    case 'kon-walzart':
    case 'kon-walzart-lauf': {
      const roll = single ? rolling(one) : undefined
      return roll ? { kind: name === 'kon-walzart' ? 'rolling' : 'rollingplay', roll } : null
    }
    case 'kon-walzenform':
      return single && (one === 'zylinder' || one === 'ballig') ? { kind: 'crown', crown: one } : null
    case 'kon-fasern':
      return single && (one === 'gewalzt' || one === 'geschnitten') ? { kind: 'fibre', fibre: one } : null
    case 'kon-fliesskurve': {
      const m = /^([a-z]+)-(\d(?:\.\d+)?)$/.exec(one)
      const metal = m ? formMetal(m[1]) : undefined
      if (!m || !metal || rest.length > 2 || (two !== undefined && two !== 'm') || Number(m[2]) <= 0 || Number(m[2]) > 1) return null
      return { kind: 'flowcurve', metal, phi: Number(m[2]), mean: two === 'm' }
    }
    case 'kon-kornbild': {
      const struct = structById(one)
      return struct && rest.length <= 2 && (two === undefined || (/^[1-9]$/.test(two) && Number(two) < VARIANTS)) ? { kind: 'grains', struct, variant: Number(two ?? 0) } : null
    }
    case 'kon-textur-spiel':
      return rest.length === 0 ? { kind: 'textureplay' } : null
    case 'kon-proben': {
      const n = single ? numbers(one, 3) : null
      return n ? { kind: 'samples', values: n as unknown as SampleSet } : null
    }
    case 'kon-napf':
      return single && (one === 'glatt' || one === 'zipfel') ? { kind: 'cup', cup: one } : null
    case 'kon-versetzungen':
      return single && (one === 'wenig' || one === 'viel') ? { kind: 'dislocations', density: one } : null
  }
  return null
}

const de = (x: number) => String(x).replace('.', ',')
export const flowEnds = (f: { readonly metal: FormMetal; readonly phi: number }): readonly [number, number] => [f.metal.k0, flowAfter(f.metal, f.phi)]

// nur, was man sieht: nie die Antwort (Walzart, Begriff, Umformgrad)
export function umFigureText(f: UmFigure): string {
  switch (f.kind) {
    case 'upset':
      return `Zylinder vor und nach dem Stauchen. Vorher ${de(f.d0)} mm Durchmesser und ${de(f.h0)} mm Höhe, nachher ${de(f.h1)} mm Höhe und ein größerer Durchmesser.`
    case 'upsetplay':
      return 'Ein Zylinder zwischen zwei Platten. Mit dem Regler wählt man die Höhe und sieht Durchmesser, Volumen und Umformgrad.'
    case 'block':
      return `Quader vorher und nachher. Vorher ${f.before.map(de).join(' mal ')} mm (Höhe, Breite, Länge), nachher ${de(f.after[0])} mm hoch, ${de(f.after[1])} mm breit und länger als vorher.`
    case 'rolling':
      return f.roll.seen
    case 'rollingplay':
      return `${f.roll.name}: ${f.roll.move}. Pfeile zeigen, wie sich die Walzen drehen.`
    case 'crown':
      return f.crown === 'zylinder' ? 'Zwei lange Walzen mit gleichmäßigem Durchmesser von vorn gesehen. Das Band dazwischen drückt sie auseinander, sie biegen sich in der Mitte weg.' : 'Zwei lange Walzen, die in der Mitte etwas dicker sind, von vorn gesehen. Das Band dazwischen ist überall gleich dick.'
    case 'fibre':
      return f.fibre === 'gewalzt' ? 'Schnitt durch ein Gewinde. Feine Linien im Werkstoff folgen den Zähnen in Wellen und laufen durch.' : 'Schnitt durch ein Gewinde. Feine Linien im Werkstoff sind gerade und enden an den Zähnen.'
    case 'flowcurve': {
      const [k0, k1] = flowEnds(f)
      return `Fließspannung über dem Umformgrad. Die Kurve beginnt bei ${k0} N/mm² und steigt bis zum Umformgrad ${de(f.phi)} auf ${k1} N/mm²${f.mean ? `, eine waagerechte Linie zeigt den Mittelwert ${de((k0 + k1) / 2)} N/mm²` : ''}.`
    }
    case 'grains':
      return f.struct.seen
    case 'textureplay':
      return 'Körner in einem Blech zwischen zwei Walzen. Mit dem Regler wählt man, wie weit das Blech schon gewalzt ist, und sieht die Körner.'
    case 'samples':
      return `Drei Balken mit der Zugfestigkeit: längs zur Walzrichtung ${f.values[0]}, schräg dazu ${f.values[1]}, quer dazu ${f.values[2]} N/mm².`
    case 'cup':
      return f.cup === 'glatt' ? 'Ein tiefgezogener Napf mit überall gleich hohem Rand.' : 'Ein tiefgezogener Napf, dessen Rand ringsum auf und ab geht.'
    case 'dislocations':
      return f.density === 'wenig' ? 'Ein Kristallgitter mit zwei Versetzungen.' : 'Ein Kristallgitter mit vielen Versetzungen dicht beieinander.'
  }
}

