import type { Explanation } from '../explain/texts.ts'
import { EIGENSCHAFTEN_ERROR_RULES } from './errorRulesEigenschaften.ts'
import { HEBEL_ERROR_RULES } from './errorRulesHebel.ts'
import { PROBEN_ERROR_RULES } from './errorRulesProben.ts'
import { VERGLEICH_ERROR_RULES } from './errorRulesVergleich.ts'
import { ZUSTAND_ERROR_RULES } from './errorRulesZustand.ts'
import { ZUG_ERROR_RULES } from './errorRulesZug.ts'

// Typische Rechenfehler der Werkstoffkunde (M5, Katalog in docs/PLAN-M5.md, „Katalog der Rechenfehler“). Vorsilbe „wk-“,
// Denkfehler der Wissensfragen „wk-mis-“ (misconceptions/). Der Text nennt den Fehler und die Regel, verrät aber nicht das
// Ergebnis des Schritts. Je Thema steht course dabei (Fehlerstatistik in errorCatalog.ts).

export type WkErrorRule = {
  readonly id: string
  // Thema (Id aus ui/catalog.ts)
  readonly course: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

const T = String.raw
const GRUPPEN = 'wk-gruppen'

export const WK_ERROR_RULES: readonly WkErrorRule[] = [
  // ---------------------------------------------------------------- Dichte: Leicht- oder Schwermetall
  {
    id: 'wk-dichte-kehrwert',
    course: GRUPPEN,
    name: 'Volumen durch Masse statt Masse durch Volumen',
    wrongFormula: T`\rho = \frac{V}{m} = \frac{40\,\mathrm{cm^3}}{108\,\mathrm{g}}`,
    why: {
      detailed: T`Die Dichte sagt, wie viel Masse in einem Kubikzentimeter steckt: $\rho = \frac{m}{V}$, die Masse steht oben. Der Kehrwert $\frac{V}{m}$ gibt an, wie viel Platz ein Gramm braucht, und hat die Einheit $\mathrm{cm^3/g}$. Die Einheit verrät den Fehler: Eine Dichte hat die Masse im Zähler.`,
      short: T`$\rho = \frac{m}{V}$: Masse oben, Volumen unten.`,
    },
  },
  {
    id: 'wk-dichte-produkt',
    course: GRUPPEN,
    name: 'Masse mal Volumen statt geteilt',
    wrongFormula: T`\rho = m \cdot V = 108\,\mathrm{g} \cdot 40\,\mathrm{cm^3}`,
    why: {
      detailed: T`Die Dichte ist Masse **je** Volumen, also ein Quotient: $\rho = \frac{m}{V}$. Das Produkt $m \cdot V$ hätte die Einheit $\mathrm{g \cdot cm^3}$ und wächst mit der Größe des Stücks; die Dichte eines Stoffs hängt aber nicht davon ab, wie groß das Stück ist.`,
      short: T`Dichte ist Masse je Volumen: teilen, nicht malnehmen.`,
    },
  },
  {
    id: 'wk-dichte-einheit',
    course: GRUPPEN,
    name: T`Dichte in $\mathrm{kg/m^3}$ mit der Grenze $5\,\mathrm{g/cm^3}$ verglichen`,
    wrongFormula: T`2700 > 5 \;\Rightarrow\; \text{Schwermetall}`,
    why: {
      detailed: T`Die Grenze $5\,\mathrm{g/cm^3}$ gilt in genau dieser Einheit (gleich viel sind $5\,\mathrm{kg/dm^3}$ oder $5000\,\mathrm{kg/m^3}$). Eine Dichte in $\mathrm{kg/m^3}$ hat eine tausendmal größere Zahl. Vergleiche erst, wenn beide Werte dieselbe Einheit haben.`,
      short: T`Erst in dieselbe Einheit umrechnen: $5\,\mathrm{g/cm^3} = 5000\,\mathrm{kg/m^3}$.`,
    },
  },
  {
    id: 'wk-grenze-wasser',
    course: GRUPPEN,
    name: 'Grenze bei der Dichte von Wasser gezogen',
    wrongFormula: T`2{,}7\,\mathrm{\tfrac{g}{cm^3}} > 1\,\mathrm{\tfrac{g}{cm^3}} \;\Rightarrow\; \text{Schwermetall}`,
    why: {
      detailed: T`Ob ein Stück schwimmt, entscheidet der Vergleich mit Wasser (knapp $1\,\mathrm{g/cm^3}$). Die Einteilung in Leicht- und Schwermetalle zieht die Grenze aber bei $5\,\mathrm{g/cm^3}$. Auch übliche Leichtmetalle wie Aluminium sinken im Wasser.`,
      short: T`Die Grenze liegt bei $5\,\mathrm{g/cm^3}$, nicht bei Wasser.`,
    },
  },
  {
    id: 'wk-kgm3-richtung',
    course: GRUPPEN,
    name: T`Von $\mathrm{kg/m^3}$ nach $\mathrm{g/cm^3}$ malgenommen statt geteilt`,
    wrongFormula: T`2700\,\mathrm{\tfrac{kg}{m^3}} = 2\,700\,000\,\mathrm{\tfrac{g}{cm^3}}`,
    why: {
      detailed: T`Ein Kubikzentimeter ist winzig gegen einen Kubikmeter: In ihm steckt nur ein Millionstel der Masse, gemessen in Gramm aber tausendmal mehr Zahl. Zusammen: $1\,\mathrm{kg/m^3} = \frac{1000\,\mathrm{g}}{1\,000\,000\,\mathrm{cm^3}} = 0{,}001\,\mathrm{g/cm^3}$. In $\mathrm{g/cm^3}$ steht also die kleinere Zahl.`,
      short: T`$1\,\mathrm{kg/m^3} = 0{,}001\,\mathrm{g/cm^3}$: Die Zahl wird kleiner.`,
    },
  },
  {
    id: 'wk-volumen-faktor',
    course: GRUPPEN,
    name: 'Volumen mit dem Faktor einer Länge oder Fläche umgerechnet',
    wrongFormula: T`1\,\mathrm{cm^3} = 10\,\mathrm{mm^3}`,
    why: {
      detailed: T`$1\,\mathrm{cm} = 10\,\mathrm{mm}$ gilt für Längen. Ein Würfel mit $1\,\mathrm{cm}$ Kante ist aber in allen drei Richtungen $10\,\mathrm{mm}$ lang: $1\,\mathrm{cm^3} = 10 \cdot 10 \cdot 10\,\mathrm{mm^3} = 1000\,\mathrm{mm^3}$. Bei Volumen kommt der Faktor der Länge hoch drei, nicht einfach (wie bei Längen) und nicht ins Quadrat (wie bei Flächen).`,
      short: T`$1\,\mathrm{cm^3} = 1000\,\mathrm{mm^3}$, $1\,\mathrm{m^3} = 10^6\,\mathrm{cm^3}$: Faktor hoch drei.`,
    },
  },
  {
    id: 'wk-volumen-million',
    course: GRUPPEN,
    name: T`Von $\mathrm{mm^3}$ nach $\mathrm{cm^3}$ durch eine Million geteilt`,
    wrongFormula: T`24\,000\,\mathrm{mm^3} = 0{,}024\,\mathrm{cm^3}`,
    why: {
      detailed: T`Durch eine Million teilt man von $\mathrm{mm^3}$ nach $\mathrm{dm^3}$ (Liter), denn ein Dezimeter sind 100 Millimeter. Ein Zentimeter sind nur 10 Millimeter, und $10^3 = 1000$.`,
      short: T`$1\,\mathrm{cm^3} = 10^3\,\mathrm{mm^3}$; $10^6\,\mathrm{mm^3}$ sind ein $\mathrm{dm^3}$.`,
    },
  },
  {
    id: 'wk-masse-nicht-umgerechnet',
    course: GRUPPEN,
    name: 'Kilogramm nicht in Gramm umgerechnet',
    wrongFormula: T`2700\,\mathrm{\tfrac{kg}{m^3}} = \frac{2700}{10^6}\,\mathrm{\tfrac{g}{cm^3}}`,
    why: {
      detailed: T`Beim Umrechnen ändern sich beide Einheiten: Das Volumen von $\mathrm{m^3}$ in $\mathrm{cm^3}$ und die Masse von $\mathrm{kg}$ in $\mathrm{g}$. Wer nur das Volumen umrechnet, bekommt eine tausendmal zu kleine Zahl.`,
      short: 'Masse und Volumen umrechnen, nicht nur das Volumen.',
    },
  },
  {
    id: 'wk-kreis-durchmesser',
    course: GRUPPEN,
    name: T`Kreisfläche mit dem Durchmesser wie mit dem Radius gerechnet`,
    wrongFormula: T`A = \pi\,d^2`,
    why: {
      detailed: T`Die Kreisfläche ist $A = \pi\,r^2$ mit dem Radius. Wer den Durchmesser einsetzt, braucht $A = \frac{\pi}{4}\,d^2$, denn $r = \frac{d}{2}$ und $\left(\frac{d}{2}\right)^2 = \frac{d^2}{4}$. Ohne das Viertel wird die Fläche und damit das Volumen des Stabs viermal zu groß.`,
      short: T`$A = \pi r^2 = \frac{\pi}{4}\,d^2$.`,
    },
  },
  // ---------------------------------------------------------------- Bronze: Massen aus dem Verhältnis
  {
    id: 'wk-verhaeltnis-als-anteil',
    course: GRUPPEN,
    name: 'Massenverhältnis als Anteil gelesen',
    wrongFormula: T`\text{Cu} : \text{Sn} = 9 : 1 \;\Rightarrow\; w_\text{Sn} = \frac{1}{9}`,
    why: {
      detailed: T`Ein Verhältnis $a : b$ heißt: $a$ Teile Kupfer kommen auf $b$ Teile Zinn. Das Ganze sind dann $a + b$ Teile. Der Anteil eines Stoffs ist seine Zahl von Teilen geteilt durch **alle** Teile, nicht durch die Teile des anderen Stoffs.`,
      short: 'Anteil = eigene Teile geteilt durch alle Teile zusammen.',
    },
  },
  {
    id: 'wk-anteile-vertauscht',
    course: GRUPPEN,
    name: 'Anteile von Kupfer und Zinn vertauscht',
    wrongFormula: T`w_\text{Sn} = \frac{9}{9 + 1}`,
    why: {
      detailed: T`In einer Bronze ist Kupfer der Hauptbestandteil, Zinn der kleinere Teil. Lies im Verhältnis nach, welche Zahl zu welchem Stoff gehört: Die Reihenfolge der Namen ist die Reihenfolge der Zahlen.`,
      short: 'Welche Zahl gehört im Verhältnis zu welchem Stoff?',
    },
  },
  {
    id: 'wk-anteil-mal-statt-geteilt',
    course: GRUPPEN,
    name: 'Mit dem Anteil malgenommen statt durch ihn geteilt',
    wrongFormula: T`m = w_\text{Sn} \cdot m_\text{Sn}`,
    why: {
      detailed: T`Es gilt $m_\text{Sn} = w_\text{Sn} \cdot m$. Ist die Zinnmasse bekannt und die ganze Masse gesucht, stellt man um: $m = \frac{m_\text{Sn}}{w_\text{Sn}}$. Probe mit dem Gefühl: Das ganze Stück ist schwerer als sein Zinn.`,
      short: T`Umstellen: $m = \frac{m_\text{Sn}}{w_\text{Sn}}$, das Ganze ist schwerer als ein Teil.`,
    },
  },
  {
    id: 'wk-nur-kupfer',
    course: GRUPPEN,
    name: 'Nur das Kupfer statt des ganzen Stücks gerechnet',
    wrongFormula: T`m = 9 \cdot m_\text{Sn}`,
    why: {
      detailed: T`Aus dem Verhältnis folgt zunächst die Masse des Kupfers, die zum Zinn passt. Das fertige Stück besteht aber aus Kupfer **und** Zinn: Seine Masse ist die Summe beider.`,
      short: 'Das ganze Stück ist Kupfer plus Zinn.',
    },
  },
  // ---------------------------------------------------------------- Zustandsdiagramme lesen (Schritt 2b-1): Ablesefehler
  ...ZUSTAND_ERROR_RULES,
  // ---------------------------------------------------------------- Hebelgesetz und Gefüge (Schritt 3a-1)
  ...HEBEL_ERROR_RULES,
  // ---------------------------------------------------------------- Zugversuch (Schritt 4a-1)
  ...ZUG_ERROR_RULES,
  // ---------------------------------------------------------------- Zugversuch: Proben und Schraubenklassen (Schritt 4b-1)
  ...PROBEN_ERROR_RULES,
  // ---------------------------------------------------------------- Zugversuch: Werkstoffe vergleichen (Schritt 4b-2)
  ...VERGLEICH_ERROR_RULES,
  // ---------------------------------------------------------------- Eigenschaften und Kennwerte (Schritt 5a-2)
  ...EIGENSCHAFTEN_ERROR_RULES,
]

const BY_ID = new Map(WK_ERROR_RULES.map((r) => [r.id, r]))

export function wkErrorRule(id: string): WkErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Rechenfehler ${id}`)
  return rule
}
