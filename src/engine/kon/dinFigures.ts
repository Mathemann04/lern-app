import { COHESION, type MainGroup, type MainId, MAIN_GROUPS, type SubGroup, isMainId, mainGroup, subGroup } from './din8580.ts'
import { COHESION_SHAPES } from './cohesion.ts'
import { type ChainStep, type ProcessChain, chain8580 } from './prozessketten.ts'

// Bilder zur Einteilung nach DIN 8580 (M15 Schritt 7): Ids und Bedeutung, gezeichnet in ui/kon/CohesionView.tsx und DinView.tsx.
//   kon-din                       Baum mit sechs Hauptgruppen, zum Aufklappen
//   kon-din:<Hauptgruppe>[,<Nr>]  Baum mit hervorgehobener Hauptgruppe (und Gruppe)
//   kon-teilchen:<Hauptgr.>[,<0–3>]  Teilchenbild vorher und nachher, ohne Namen; Zahl: andere Fassung
//   kon-zusammenhalt[:<Haupt.>]   Teilchenbild zum Ablaufenlassen, mit Auswahl der Hauptgruppe
//   kon-prozesskette:<Kette>[,<i>-<i>…]  Schritte einer Kette (alle oder diese) mit ihren Hauptgruppen

export type DinFigure =
  | { readonly kind: 'dintree'; readonly main: MainGroup | null; readonly sub: SubGroup | null }
  | { readonly kind: 'cohesion'; readonly main: MainId; readonly shape: number }
  | { readonly kind: 'cohesionplay'; readonly start: MainId }
  | { readonly kind: 'chain8580'; readonly chain: ProcessChain; readonly steps: readonly ChainStep[] }

const KINDS: readonly string[] = ['dintree', 'cohesion', 'cohesionplay', 'chain8580']
export const isDinFigure = (f: { readonly kind: string }): f is DinFigure => KINDS.includes(f.kind)

export const DIN_TREE_ID = 'kon-din'
export const dinTreeId = (main: MainId, sub?: string) => `kon-din:${main}${sub && subGroup(sub) ? `,${sub}` : ''}`
export const cohesionId = (main: MainId, shape = 0) => `kon-teilchen:${main}${shape > 0 ? `,${shape}` : ''}`
export const cohesionPlayId = (main?: MainId) => `kon-zusammenhalt${main ? `:${main}` : ''}`
export const processChainId = (chain: ProcessChain, steps: readonly ChainStep[] = chain.steps) => `kon-prozesskette:${chain.id}${steps.length < chain.steps.length ? `,${steps.map((s) => chain.steps.indexOf(s)).join('-')}` : ''}`

export function dinFigure(name: string, rest: readonly string[]): DinFigure | null {
  const [one = '', two] = rest
  switch (name) {
    case 'kon-din': {
      if (rest.length === 0) return { kind: 'dintree', main: null, sub: null }
      if (!isMainId(one) || rest.length > 2) return null
      const sub = two === undefined ? null : subGroup(two)
      if (sub === undefined || (sub && sub.main !== one)) return null
      return { kind: 'dintree', main: mainGroup(one), sub }
    }
    case 'kon-teilchen':
      return isMainId(one) && rest.length <= 2 && (two === undefined || (/^[1-9]$/.test(two) && Number(two) < COHESION_SHAPES.length)) ? { kind: 'cohesion', main: one, shape: Number(two ?? 0) } : null
    case 'kon-zusammenhalt':
      if (rest.length === 0) return { kind: 'cohesionplay', start: 'urformen' }
      return rest.length === 1 && isMainId(one) ? { kind: 'cohesionplay', start: one } : null
    case 'kon-prozesskette': {
      const chain = chain8580(one)
      if (!chain || rest.length > 2) return null
      if (two === undefined) return { kind: 'chain8580', chain, steps: chain.steps }
      const steps = /^\d(-\d)+$/.test(two) ? two.split('-').map((i) => chain.steps[Number(i)]) : [undefined]
      return steps.every((s, i) => s !== undefined && (i === 0 || chain.steps.indexOf(s) > chain.steps.indexOf(steps[i - 1]!))) ? { kind: 'chain8580', chain, steps: steps as ChainStep[] } : null
    }
  }
  return null
}

// nur, was man sieht: Das Teilchenbild nennt nie die Hauptgruppe
const SEEN: Readonly<Record<MainId, string>> = {
  urformen: 'Vorher schweben viele einzelne Teilchen lose umher. Nachher sitzen sie dicht an dicht in einem Block.',
  umformen: 'Vorher ein hoher Block aus Teilchen. Nachher ein flacher, langer Streifen aus genauso vielen Teilchen.',
  trennen: 'Vorher ein Block aus Teilchen. Nachher ist der Block schmaler, und einige Teilchen liegen lose daneben.',
  fuegen: 'Vorher zwei Blöcke aus Teilchen mit Abstand dazwischen. Nachher sitzen die beiden Blöcke fest zusammen.',
  beschichten: 'Vorher ein Block, darüber einzelne lose Teilchen. Nachher liegen sie als eine Lage oben auf dem Block.',
  stoff: 'Vorher und nachher derselbe Block mit gleicher Form, nur sind die Teilchen nachher alle anders gefärbt.',
}
export const cohesionSeen = (id: MainId) => SEEN[id]

const mainText = (g: MainGroup) => `${g.no} ${g.name}${g.cohesion ? `, Zusammenhalt ${COHESION[g.cohesion].name}` : ''}`

export function dinFigureText(f: DinFigure): string {
  switch (f.kind) {
    case 'dintree':
      if (!f.main) return `Einteilung nach DIN 8580: ${MAIN_GROUPS.map(mainText).join('; ')}.`
      return `Einteilung nach DIN 8580, hervorgehoben ${mainText(f.main)}${f.sub ? `, Gruppe ${f.sub.no} ${f.sub.name}` : ''}.`
    case 'cohesion':
      return SEEN[f.main]
    case 'cohesionplay':
      return 'Teilchenbild eines Werkstücks. Man wählt eine Hauptgruppe und sieht, was mit den Teilchen geschieht.'
    case 'chain8580':
      return `${f.chain.name}: ${f.steps.map((s, i) => `${i + 1}. ${s.text} (${mainGroup(s.main).name})`).join(', ')}.`
  }
}
