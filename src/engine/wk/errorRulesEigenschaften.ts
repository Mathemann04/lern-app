import type { WkErrorRule } from './errorRules.ts'

// Typische Rechenfehler im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1,
// Rechenschemata 1 bis 5 und 11; Katalog in docs/PLAN-M5.md). Sie stehen an den falschen Antworten der Rechnungen
// (generators/ekDichte.ts, ekAusdehnung.ts, ekLeitung.ts). Der Text nennt den Fehler und die Regel, verrät aber nicht das
// Ergebnis der Aufgabe. Vorsilbe „wk-ek-“.

const T = String.raw
const EK = 'wk-eigenschaften'

export const EIGENSCHAFTEN_ERROR_RULES: readonly WkErrorRule[] = [
  // ---------------------------------------------------------------- Dichte und Leichtbau
  {
    id: 'wk-ek-masse-kehrwert',
    course: EK,
    name: 'Volumen durch Dichte statt Dichte mal Volumen',
    wrongFormula: T`m = \frac{V}{\rho} = \frac{60\,\mathrm{cm^3}}{2{,}7\,\mathrm{g/cm^3}}`,
    why: {
      detailed: T`Aus $\rho = \frac{m}{V}$ folgt durch Malnehmen mit $V$: $m = \rho \cdot V$. Wer durch die Dichte teilt, bekommt die Einheit $\mathrm{cm^6/g}$ statt Gramm. Probe mit Wasser: $1\,\mathrm{cm^3}$ wiegt $1\,\mathrm{g}$, $2\,\mathrm{cm^3}$ wiegen $2\,\mathrm{g}$; mehr Volumen und mehr Dichte heißt mehr Masse.`,
      short: T`$m = \rho \cdot V$: mehr Dichte, mehr Masse.`,
    },
  },
  {
    id: 'wk-ek-masse-dichte-durch-volumen',
    course: EK,
    name: 'Dichte durch Volumen statt Dichte mal Volumen',
    wrongFormula: T`m = \frac{\rho}{V}`,
    why: {
      detailed: T`$\rho = \frac{m}{V}$ heißt: Die Masse steckt im Zähler. Nach $m$ umgestellt wird mit $V$ **mal**genommen: $m = \rho \cdot V$. Ein größeres Teil aus demselben Werkstoff ist schwerer, nicht leichter.`,
      short: T`Umstellen: $m = \rho \cdot V$, nicht $\frac{\rho}{V}$.`,
    },
  },
  {
    id: 'wk-ek-volumen-einheit',
    course: EK,
    name: 'Einheiten von Dichte und Volumen nicht angepasst',
    wrongFormula: T`m = 2{,}7\,\mathrm{\tfrac{g}{cm^3}} \cdot 1{,}2\,\mathrm{dm^3} = 3{,}24\,\mathrm{g}`,
    why: {
      detailed: T`Dichte und Volumen müssen zusammenpassen. Es gilt $1\,\mathrm{g/cm^3} = 1\,\mathrm{kg/dm^3} = 1000\,\mathrm{kg/m^3}$ und $1\,\mathrm{dm^3} = 1000\,\mathrm{cm^3}$. Mit $\mathrm{cm^3}$ kommt Gramm heraus, mit $\mathrm{dm^3}$ Kilogramm. Hier stimmt ein Faktor 1000 nicht.`,
      short: T`$1\,\mathrm{g/cm^3} = 1\,\mathrm{kg/dm^3}$; ein Faktor 1000 fehlt oder ist zu viel.`,
    },
  },
  {
    id: 'wk-ek-ersparnis-bezug-neu',
    course: EK,
    name: 'Änderung auf den neuen Wert bezogen',
    wrongFormula: T`\frac{m_\text{alt} - m_\text{neu}}{m_\text{neu}}`,
    why: {
      detailed: T`Eine Änderung in Prozent bezieht sich auf den Ausgangswert, also auf das, was man **vorher** hatte: $\frac{\text{neu} - \text{alt}}{\text{alt}}$. Wer durch den neuen Wert teilt, bekommt eine andere Zahl, weil der Nenner ein anderer ist.`,
      short: 'Prozent der Änderung immer bezogen auf den alten Wert.',
    },
  },
  {
    id: 'wk-ek-ersparnis-anteil',
    course: EK,
    name: 'Ersparnis und verbleibender Anteil verwechselt',
    wrongFormula: T`\text{Ersparnis} = \frac{m_\text{neu}}{m_\text{alt}} \cdot 100\,\%`,
    why: {
      detailed: T`$\frac{m_\text{neu}}{m_\text{alt}}$ sagt, wie viel von der alten Masse **übrig bleibt**. Gespart ist der Rest bis $100\,\%$. Umgekehrt: Soll ein Teil um $x\,\%$ leichter werden, dürfen höchstens $100\,\% - x$ der alten Masse bleiben.`,
      short: T`Gespart ist $100\,\%$ minus dem Anteil, der bleibt.`,
    },
  },
  {
    id: 'wk-ek-ersparnis-faktor',
    course: EK,
    name: 'Verhältnis alt zu neu als Prozent genommen',
    wrongFormula: T`\frac{m_\text{alt}}{m_\text{neu}} \cdot 100\,\%`,
    why: {
      detailed: T`$\frac{m_\text{alt}}{m_\text{neu}}$ sagt, wievielmal so schwer das alte Teil ist. Eine Ersparnis ist aber der Unterschied bezogen auf das alte Teil: $\frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}}$. Eine Ersparnis über $100\,\%$ gibt es nicht.`,
      short: T`Ersparnis $= \frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}}$, nie über $100\,\%$.`,
    },
  },
  {
    id: 'wk-ek-dichteverhaeltnis-kehrwert',
    course: EK,
    name: 'Verhältnis der Dichten umgedreht',
    wrongFormula: T`m_\text{neu} = m_\text{alt} \cdot \frac{\rho_\text{alt}}{\rho_\text{neu}}`,
    why: {
      detailed: T`Bei gleichem Volumen verhalten sich die Massen wie die Dichten: $\frac{m_\text{neu}}{m_\text{alt}} = \frac{\rho_\text{neu}}{\rho_\text{alt}}$. Prüfe die Richtung: Ein Teil aus dem leichteren Werkstoff muss auch leichter werden. Mit umgedrehtem Bruch kommt das Gegenteil heraus.`,
      short: 'Leichterer Werkstoff, leichteres Teil: der Bruch steht andersherum.',
    },
  },
  {
    id: 'wk-ek-nur-volumen',
    course: EK,
    name: 'Beim Volumen stehen geblieben',
    wrongFormula: T`\frac{m_\text{alt}}{\rho_\text{alt}} = V`,
    why: {
      detailed: T`$\frac{m}{\rho}$ ist das Volumen des Teils, ein guter Zwischenschritt. Gefragt ist aber eine Masse: Das Volumen mal die Dichte des **neuen** Werkstoffs gibt sie.`,
      short: 'Das ist das Volumen; mal der neuen Dichte gibt die Masse.',
    },
  },
  {
    id: 'wk-ek-dichte-differenz',
    course: EK,
    name: 'Dichten abgezogen statt geteilt',
    wrongFormula: T`m_\text{neu} = m_\text{alt} - (\rho_\text{alt} - \rho_\text{neu})`,
    why: {
      detailed: T`Dichten sagen, wie viel Masse **je Kubikzentimeter** drinsteckt. Bei gleichem Volumen ändert sich die Masse daher im **Verhältnis** der Dichten, nicht um ihren Unterschied. Ein Unterschied in $\mathrm{g/cm^3}$ lässt sich auch gar nicht von einer Masse abziehen.`,
      short: 'Gleiches Volumen: Massen im Verhältnis der Dichten.',
    },
  },
  {
    id: 'wk-ek-ziel-grenze',
    course: EK,
    name: 'Nur leichter, aber nicht leicht genug',
    wrongFormula: T`\rho_\text{neu} < \rho_\text{alt}\ \text{reicht nicht}`,
    why: {
      detailed: T`Gesucht ist nicht irgendein leichterer Werkstoff, sondern einer, der die geforderte Ersparnis schafft. Seine Dichte muss unter der Grenze aus dem ersten Schritt liegen. Vergleiche jede Dichte mit dieser Grenze.`,
      short: 'Die Dichte muss unter der berechneten Grenze liegen.',
    },
  },
  {
    id: 'wk-ek-dichte-kehrwert',
    course: EK,
    name: 'Volumen durch Masse statt Masse durch Volumen',
    wrongFormula: T`\rho = \frac{V}{m}`,
    why: {
      detailed: T`Die Dichte sagt, wie viel Masse in einem Kubikzentimeter steckt: $\rho = \frac{m}{V}$, die Masse steht oben. $\frac{V}{m}$ hat die Einheit $\mathrm{cm^3/g}$ und gibt an, wie viel Platz ein Gramm braucht.`,
      short: T`$\rho = \frac{m}{V}$: Masse oben, Volumen unten.`,
    },
  },
  {
    id: 'wk-ek-dichte-produkt',
    course: EK,
    name: 'Masse mal Volumen statt Masse durch Volumen',
    wrongFormula: T`\rho = m \cdot V`,
    why: {
      detailed: T`Dichte ist Masse **je** Volumen, also geteilt: $\rho = \frac{m}{V}$. Das Produkt hätte die Einheit $\mathrm{g \cdot cm^3}$ und wüchse mit der Größe des Teils; die Dichte eines Werkstoffs hängt aber nicht davon ab, wie groß das Stück ist.`,
      short: T`„Je“ heißt teilen: $\rho = \frac{m}{V}$.`,
    },
  },
  {
    id: 'wk-ek-schwimmt-richtung',
    course: EK,
    name: 'Schwimmen und Sinken vertauscht',
    wrongFormula: T`\rho < 1\,\mathrm{g/cm^3}\ \Rightarrow\ \text{sinkt}`,
    why: {
      detailed: T`Wasser hat knapp $1\,\mathrm{g/cm^3}$. Ein Teil mit **kleinerer** Dichte ist leichter als dieselbe Menge Wasser und wird nach oben gedrückt: Es schwimmt. Ist die Dichte größer, sinkt es.`,
      short: T`Weniger dicht als Wasser: schwimmt; dichter: sinkt.`,
    },
  },
  // ---------------------------------------------------------------- Wärmeausdehnung
  {
    id: 'wk-ek-dl-ohne-potenz',
    course: EK,
    name: T`Die Zehnerpotenz von $\alpha$ vergessen`,
    wrongFormula: T`\Delta l = 500\,\mathrm{mm} \cdot 23{,}1 \cdot 80\,\mathrm{K}`,
    why: {
      detailed: T`In der Tabelle steht $\alpha$ in $10^{-6}/\mathrm{K}$: Die Zahl $23{,}1$ bedeutet $23{,}1 \cdot 10^{-6}$ je Kelvin. Ohne die Zehnerpotenz liegt das Ergebnis um den Faktor $10^{6}$ daneben. Längenänderungen durch Wärme sind klein.`,
      short: T`$\alpha$ steht in $10^{-6}/\mathrm{K}$: die Zehnerpotenz mitnehmen.`,
    },
  },
  {
    id: 'wk-ek-dl-temperatur',
    course: EK,
    name: 'Endtemperatur statt Temperaturänderung',
    wrongFormula: T`\Delta l = l_0 \cdot \alpha \cdot \vartheta_1`,
    why: {
      detailed: T`In $\Delta l = l_0 \cdot \alpha \cdot \Delta T$ steht die **Änderung** der Temperatur: $\Delta T = \vartheta_1 - \vartheta_0$. Gemessen wird $l_0$ ja schon bei $\vartheta_0$; nur was sich danach ändert, verlängert das Teil.`,
      short: T`$\Delta T = \vartheta_1 - \vartheta_0$, nicht die Endtemperatur.`,
    },
  },
  {
    id: 'wk-ek-dl-kelvin',
    course: EK,
    name: 'Bei einer Temperaturänderung 273,15 eingerechnet',
    wrongFormula: T`\Delta T = \vartheta_1 + 273{,}15`,
    why: {
      detailed: T`Eine Temperaturänderung ist in Kelvin und in Grad Celsius gleich groß: $1\,\mathrm{K}$ mehr ist $1\,^\circ\mathrm{C}$ mehr. Die $273{,}15$ gehören nur zu einer Temperatur selbst ($T = \vartheta + 273{,}15$), nie zu einem Unterschied.`,
      short: T`Änderung in K und °C gleich: keine $273{,}15$.`,
    },
  },
  {
    id: 'wk-ek-dl-meter',
    course: EK,
    name: 'Meter und Millimeter gemischt',
    wrongFormula: T`\Delta l = 12 \cdot 23{,}1 \cdot 10^{-6} \cdot 50 = 0{,}0139\ \text{als mm gelesen}`,
    why: {
      detailed: T`Eine Länge kommt in der Einheit heraus, in der man $l_0$ einsetzt: mit $l_0$ in Meter in Meter. Wer die Zahl dann als Millimeter liest oder Meter und Millimeter in einer Rechnung mischt, liegt um den Faktor 1000 daneben. Am sichersten alles vorher in Millimeter umrechnen.`,
      short: 'Alles in einer Einheit; Meter und Millimeter unterscheiden sich um 1000.',
    },
  },
  {
    id: 'wk-ek-dl-nur-aenderung',
    course: EK,
    name: 'Nur die Änderung statt der neuen Länge',
    wrongFormula: T`l_1 = \Delta l`,
    why: {
      detailed: T`$\Delta l$ ist nur, um wie viel sich die Länge ändert. Die neue Länge ist die alte plus diese Änderung: $l_1 = l_0 + \Delta l$.`,
      short: T`$l_1 = l_0 + \Delta l$.`,
    },
  },
  {
    id: 'wk-ek-dl-vorzeichen',
    course: EK,
    name: 'Richtung der Änderung falsch',
    wrongFormula: T`\text{abgekühlt, aber}\ \Delta l > 0`,
    why: {
      detailed: T`Beim Erwärmen wird ein Teil länger, beim Abkühlen kürzer. Mit $\Delta T = \vartheta_1 - \vartheta_0$ (neu minus alt) bekommt die Rechnung das Vorzeichen von selbst: Abkühlen gibt ein Minus. Ebenso beim Rückwärtsrechnen: Um eine Wand zu erreichen, muss das Teil wärmer werden, nicht kälter.`,
      short: T`$\Delta T = \vartheta_1 - \vartheta_0$: wärmer länger, kälter kürzer.`,
    },
  },
  {
    id: 'wk-ek-dl-spanne-vorzeichen',
    course: EK,
    name: 'Sommer und Winter zusammengezählt',
    wrongFormula: T`\Delta l_\text{S} + \Delta l_\text{W}`,
    why: {
      detailed: T`$\Delta l_\text{W}$ ist negativ: Im Winter ist das Teil kürzer als beim Einbau. Der Abstand zwischen der längsten und der kürzesten Länge ist der Unterschied $\Delta l_\text{S} - \Delta l_\text{W}$; das Minus vor dem negativen Wert macht daraus eine Summe der Beträge.`,
      short: T`Unterschied: $\Delta l_\text{S} - \Delta l_\text{W}$, mit Vorzeichen.`,
    },
  },
  {
    id: 'wk-ek-dl-spanne-halb',
    course: EK,
    name: 'Nur die Hälfte des Unterschieds',
    wrongFormula: T`\frac{\Delta l_\text{S} - \Delta l_\text{W}}{2}`,
    why: {
      detailed: T`Gefragt ist der ganze Weg zwischen der kürzesten und der längsten Länge. Geteilt durch 2 wäre das ein Mittelwert, keine Spanne. Die Fuge muss den ganzen Unterschied aufnehmen.`,
      short: 'Die ganze Spanne, nicht die Hälfte.',
    },
  },
  {
    id: 'wk-ek-dl-rueck-temperatur',
    course: EK,
    name: 'Änderung als Temperatur genommen',
    wrongFormula: T`\vartheta_1 = \Delta T`,
    why: {
      detailed: T`$\Delta T$ sagt, um wie viel es wärmer werden muss. Die Temperatur, bei der das passiert, ist die beim Einbau plus diese Änderung: $\vartheta_1 = \vartheta_0 + \Delta T$.`,
      short: T`$\vartheta_1 = \vartheta_0 + \Delta T$.`,
    },
  },
  {
    id: 'wk-ek-dl-umgestellt',
    course: EK,
    name: 'Falsch nach der Temperaturänderung umgestellt',
    wrongFormula: T`\Delta T = s \cdot l_0 \cdot \alpha`,
    why: {
      detailed: T`Aus $s = l_0 \cdot \alpha \cdot \Delta T$ wird $\Delta T$ frei, indem man durch $l_0 \cdot \alpha$ **teilt**: $\Delta T = \frac{s}{l_0 \cdot \alpha}$. Probe mit den Einheiten: $\frac{\mathrm{mm}}{\mathrm{mm} \cdot \mathrm{K^{-1}}} = \mathrm{K}$.`,
      short: T`$\Delta T = \frac{s}{l_0 \cdot \alpha}$: durch $l_0 \cdot \alpha$ teilen.`,
    },
  },
  // ---------------------------------------------------------------- Widerstand und Leiterwechsel
  {
    id: 'wk-ek-r-kehrwert',
    course: EK,
    name: 'Bruch umgedreht',
    wrongFormula: T`R = \frac{A}{\rho_\text{el} \cdot l}`,
    why: {
      detailed: T`Ein Leiter hat mehr Widerstand, je **länger** er ist und je schlechter der Werkstoff leitet, und weniger, je **dicker** er ist. Darum stehen $\rho_\text{el}$ und $l$ oben, $A$ unten: $R = \rho_\text{el} \cdot \frac{l}{A}$.`,
      short: T`$R = \rho_\text{el} \cdot \frac{l}{A}$: lang mehr, dick weniger Widerstand.`,
    },
  },
  {
    id: 'wk-ek-r-produkt',
    course: EK,
    name: 'Mit dem Querschnitt malgenommen',
    wrongFormula: T`R = \rho_\text{el} \cdot l \cdot A`,
    why: {
      detailed: T`Ein dickerer Leiter lässt den Strom leichter durch, sein Widerstand ist kleiner. Der Querschnitt steht darum im Nenner: $R = \rho_\text{el} \cdot \frac{l}{A}$. Die Einheiten zeigen es auch: $\Omega\,\mathrm{\tfrac{mm^2}{m}} \cdot \mathrm{\tfrac{m}{mm^2}} = \Omega$.`,
      short: T`Der Querschnitt steht im Nenner.`,
    },
  },
  {
    id: 'wk-ek-r-vertauscht',
    course: EK,
    name: 'Länge und Querschnitt vertauscht',
    wrongFormula: T`R = \rho_\text{el} \cdot \frac{A}{l}`,
    why: {
      detailed: T`Doppelt so lang heißt doppelt so viel Widerstand, doppelt so dick heißt halb so viel. Darum steht die Länge oben und der Querschnitt unten: $R = \rho_\text{el} \cdot \frac{l}{A}$.`,
      short: T`Länge oben, Querschnitt unten.`,
    },
  },
  {
    id: 'wk-ek-r-dichte',
    course: EK,
    name: 'Dichte statt spezifischem Widerstand',
    wrongFormula: T`R = \rho \cdot \frac{l}{A}\ \text{mit der Dichte}`,
    why: {
      detailed: T`Beide heißen $\rho$, sind aber verschiedene Größen: die Dichte $\rho$ in $\mathrm{g/cm^3}$ und der spezifische Widerstand $\rho_\text{el}$ in $\Omega\,\mathrm{mm^2/m}$. In die Formel für den Widerstand gehört $\rho_\text{el}$; die Einheit Ohm kommt nur damit heraus.`,
      short: T`Für $R$ gehört $\rho_\text{el}$ in die Formel, nicht die Dichte.`,
    },
  },
  {
    id: 'wk-ek-r-einheit',
    course: EK,
    name: 'Kilometer nicht in Meter umgerechnet',
    wrongFormula: T`R = \rho_\text{el} \cdot \frac{1{,}2\,\mathrm{km}}{A}\ \text{mit 1,2 eingesetzt}`,
    why: {
      detailed: T`$\rho_\text{el}$ steht in $\Omega\,\mathrm{mm^2/m}$: Die Länge gehört in **Meter**, der Querschnitt in $\mathrm{mm^2}$. $1\,\mathrm{km} = 1000\,\mathrm{m}$; ohne Umrechnen fehlt ein Faktor 1000.`,
      short: T`Länge in Meter: $1\,\mathrm{km} = 1000\,\mathrm{m}$.`,
    },
  },
  {
    id: 'wk-ek-r-umgestellt',
    course: EK,
    name: 'Falsch nach dem Querschnitt umgestellt',
    wrongFormula: T`A = \frac{R \cdot l}{\rho_\text{el}}`,
    why: {
      detailed: T`Aus $R = \rho_\text{el} \cdot \frac{l}{A}$: mit $A$ malnehmen gibt $R \cdot A = \rho_\text{el} \cdot l$, dann durch $R$ teilen. Probe mit dem Sinn: Ein größerer erlaubter Widerstand braucht einen **kleineren** Querschnitt, $R$ steht also im Nenner.`,
      short: T`$A = \frac{\rho_\text{el} \cdot l}{R}$: mehr Widerstand erlaubt, dünnerer Leiter.`,
    },
  },
  {
    id: 'wk-ek-kreis-durchmesser',
    course: EK,
    name: T`Durchmesser statt Radius in $\pi r^2$`,
    wrongFormula: T`A = \pi \cdot d^2`,
    why: {
      detailed: T`Die Kreisfläche ist $\pi r^2$ mit dem **Radius** $r = \frac{d}{2}$. Mit dem Durchmesser heißt das $A = \pi \cdot \left(\frac{d}{2}\right)^2 = \frac{\pi}{4} \cdot d^2$. Wer $d$ statt $r$ einsetzt, bekommt das Vierfache.`,
      short: T`$A = \frac{\pi}{4} \cdot d^2$; mit $d$ in $\pi r^2$ das Vierfache.`,
    },
  },
  {
    id: 'wk-ek-kreis-umfang',
    course: EK,
    name: 'Umfang statt Fläche',
    wrongFormula: T`A = \pi \cdot d`,
    why: {
      detailed: T`$\pi \cdot d$ ist der Umfang des Kreises, eine Länge in $\mathrm{mm}$. Der Querschnitt ist eine Fläche in $\mathrm{mm^2}$: $A = \frac{\pi}{4} \cdot d^2$, der Durchmesser steht im Quadrat.`,
      short: T`Fläche: $\frac{\pi}{4} \cdot d^2$; $\pi \cdot d$ ist der Umfang.`,
    },
  },
  {
    id: 'wk-ek-leiter-umgedreht',
    course: EK,
    name: 'Verhältnis der spezifischen Widerstände umgedreht',
    wrongFormula: T`A_\text{neu} = A_\text{alt} \cdot \frac{\rho_{\text{el},\text{alt}}}{\rho_{\text{el},\text{neu}}}`,
    why: {
      detailed: T`Gleicher Widerstand bei gleicher Länge heißt: $\frac{\rho_\text{el}}{A}$ bleibt gleich. Leitet der neue Werkstoff **schlechter** (größeres $\rho_\text{el}$), muss der Leiter **dicker** werden. Mit umgedrehtem Bruch kommt das Gegenteil heraus.`,
      short: 'Schlechter leitend, dicker: der Bruch steht andersherum.',
    },
  },
  {
    id: 'wk-ek-leiter-dichte',
    course: EK,
    name: 'Dichten statt spezifischer Widerstände',
    wrongFormula: T`A_\text{neu} = A_\text{alt} \cdot \frac{\rho_\text{neu}}{\rho_\text{alt}}`,
    why: {
      detailed: T`Für den Widerstand zählt, wie gut der Werkstoff leitet: $\rho_\text{el}$. Die Dichte sagt, wie schwer er ist, und kommt erst bei der Masse dazu. Beide heißen $\rho$, darum der Index $\text{el}$.`,
      short: T`Querschnitt über $\rho_\text{el}$, Masse über die Dichte.`,
    },
  },
  {
    id: 'wk-ek-leiter-gleich',
    course: EK,
    name: 'Querschnitt einfach behalten',
    wrongFormula: T`A_\text{neu} = A_\text{alt}`,
    why: {
      detailed: T`Ein anderer Werkstoff leitet anders gut. Bei gleichem Querschnitt hätte der neue Leiter einen anderen Widerstand. Damit $R = \rho_\text{el} \cdot \frac{l}{A}$ gleich bleibt, muss sich $A$ im selben Verhältnis ändern wie $\rho_\text{el}$.`,
      short: T`$A$ ändert sich im Verhältnis der $\rho_\text{el}$.`,
    },
  },
  {
    id: 'wk-ek-leiter-faktor',
    course: EK,
    name: 'Faktor als Änderung gelesen',
    wrongFormula: T`\frac{A_\text{neu}}{A_\text{alt}} \cdot 100\,\%\ \text{als Änderung}`,
    why: {
      detailed: T`$\frac{\text{neu}}{\text{alt}}$ sagt, wievielmal so groß der neue Wert ist. Die **Änderung** ist das, was dazukommt oder wegfällt: $\frac{\text{neu}}{\text{alt}} - 1$. Ein Faktor $1{,}5$ ist eine Zunahme um $50\,\%$, ein Faktor $0{,}8$ eine Abnahme um $20\,\%$.`,
      short: T`Änderung $= \frac{\text{neu}}{\text{alt}} - 1$.`,
    },
  },
  {
    id: 'wk-ek-leiter-nur-dichte',
    course: EK,
    name: 'Bei der Masse den neuen Querschnitt vergessen',
    wrongFormula: T`\frac{m_\text{neu}}{m_\text{alt}} = \frac{\rho_\text{neu}}{\rho_\text{alt}}`,
    why: {
      detailed: T`Die Masse eines Leiters ist $m = \rho \cdot A \cdot l$. Bei gleicher Länge ändert sie sich mit der Dichte **und** mit dem Querschnitt. Der neue Leiter hat einen anderen Querschnitt; der gehört mit in die Rechnung.`,
      short: T`$m = \rho \cdot A \cdot l$: Dichte und Querschnitt ändern sich.`,
    },
  },
  // ---------------------------------------------------------------- Wärmestrom durch eine Wand
  {
    id: 'wk-ek-wand-dicke-zaehler',
    course: EK,
    name: 'Dicke in den Zähler gesetzt',
    wrongFormula: T`\frac{Q}{t} = \lambda \cdot A \cdot \Delta T \cdot \Delta x`,
    why: {
      detailed: T`Eine dickere Wand lässt **weniger** Wärme durch, darum steht die Dicke im Nenner: $\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x}$. So dämmt man: dicker bauen.`,
      short: T`Dicker dämmt besser: $\Delta x$ steht unten.`,
    },
  },
  {
    id: 'wk-ek-wand-temperatur',
    course: EK,
    name: 'Eine Temperatur statt des Unterschieds',
    wrongFormula: T`\frac{Q}{t} = \lambda \cdot A \cdot \frac{\vartheta_\text{warm}}{\Delta x}`,
    why: {
      detailed: T`Wärme fließt nur, weil die beiden Seiten verschieden warm sind. In die Formel gehört darum der **Unterschied** $\Delta T$ zwischen innen und außen, nicht die Temperatur einer Seite. Sind beide Seiten gleich warm, fließt nichts.`,
      short: T`$\Delta T$ ist der Unterschied der beiden Seiten.`,
    },
  },
  {
    id: 'wk-ek-wand-zeit-vergessen',
    course: EK,
    name: 'Wärmestrom statt Wärme',
    wrongFormula: T`Q = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x}`,
    why: {
      detailed: T`$\lambda \cdot A \cdot \frac{\Delta T}{\Delta x}$ ist der Wärme**strom** in Watt, also Joule **je Sekunde**. Die Wärme $Q$ in einer Zeit ist dieser Strom mal die Zeit: $Q = \frac{Q}{t} \cdot t$.`,
      short: T`Wärme $=$ Wärmestrom $\cdot$ Zeit.`,
    },
  },
  {
    id: 'wk-ek-wand-dicke-einheit',
    course: EK,
    name: 'Dicke nicht in Meter',
    wrongFormula: T`\frac{\Delta T}{\Delta x}\ \text{mit}\ \Delta x\ \text{in mm eingesetzt}`,
    why: {
      detailed: T`$\lambda$ steht in $\mathrm{W/(m\,K)}$: Die Dicke gehört in **Meter** ($1\,\mathrm{mm} = 0{,}001\,\mathrm{m}$, $1\,\mathrm{cm} = 0{,}01\,\mathrm{m}$). Und umgekehrt: Was beim Umstellen herauskommt, ist ebenfalls in Meter und muss für Millimeter mal 1000 genommen werden.`,
      short: T`Dicke in Meter: $1\,\mathrm{mm} = 0{,}001\,\mathrm{m}$.`,
    },
  },
  {
    id: 'wk-ek-wand-vorzeichen',
    course: EK,
    name: 'Negativer Wärmestrom',
    wrongFormula: T`\frac{Q}{t} < 0`,
    why: {
      detailed: T`Der Wärmestrom durch die Wand ist ein Betrag: Wärme fließt immer von der warmen zur kalten Seite. Ist es innen kälter, fließt sie eben von außen nach innen; die Zahl bleibt positiv. Für $\Delta T$ nimmt man darum den Unterschied ohne Vorzeichen.`,
      short: 'Wärme fließt von warm nach kalt; der Strom ist positiv.',
    },
  },
  {
    id: 'wk-ek-wand-zeit-einheit',
    course: EK,
    name: 'Zeit nicht in Sekunden',
    wrongFormula: T`Q = \frac{Q}{t} \cdot 15\ \text{bei}\ t = 15\,\mathrm{min}`,
    why: {
      detailed: T`Ein Watt ist ein Joule **je Sekunde**. Mit dem Wärmestrom in Watt muss die Zeit darum in Sekunden stehen: $1\,\mathrm{min} = 60\,\mathrm{s}$, $1\,\mathrm{h} = 3600\,\mathrm{s}$.`,
      short: T`$\mathrm{W} = \mathrm{J/s}$: Zeit in Sekunden.`,
    },
  },
  {
    id: 'wk-ek-wand-kilo',
    course: EK,
    name: 'Joule und Kilojoule verwechselt',
    wrongFormula: T`1\,\mathrm{kJ} = 1\,\mathrm{J}`,
    why: {
      detailed: T`Die Formel liefert Joule, wenn alles in Grundeinheiten steht (Watt, Sekunden). $1\,\mathrm{kJ} = 1000\,\mathrm{J}$ und $1\,\mathrm{MJ} = 1\,000\,000\,\mathrm{J}$: Beim Umrechnen fehlt hier ein Faktor 1000.`,
      short: T`$1\,\mathrm{kJ} = 1000\,\mathrm{J}$.`,
    },
  },
  {
    id: 'wk-ek-wand-kehrwert',
    course: EK,
    name: 'Falsch nach der Dicke umgestellt',
    wrongFormula: T`\Delta x = \frac{Q/t}{\lambda \cdot A \cdot \Delta T}`,
    why: {
      detailed: T`Aus $\frac{Q}{t} = \lambda \cdot A \cdot \frac{\Delta T}{\Delta x}$: mit $\Delta x$ malnehmen, dann durch $\frac{Q}{t}$ teilen. Probe mit dem Sinn: Geht **weniger** Wärme durch, ist die Wand dicker; $\frac{Q}{t}$ gehört also in den Nenner.`,
      short: T`$\Delta x = \frac{\lambda \cdot A \cdot \Delta T}{Q/t}$.`,
    },
  },
  {
    id: 'wk-ek-wand-verhaeltnis',
    course: EK,
    name: 'Verhältnis der Wärmeleitfähigkeiten umgedreht',
    wrongFormula: T`\Delta x_2 = \Delta x_1 \cdot \frac{\lambda_1}{\lambda_2}`,
    why: {
      detailed: T`Gleich viel Wärme heißt: $\frac{\lambda}{\Delta x}$ ist bei beiden Wänden gleich. Leitet der zweite Werkstoff **besser** (größeres $\lambda$), muss seine Wand **dicker** sein. Mit umgedrehtem Bruch käme eine dünnere heraus.`,
      short: 'Leitet besser, muss dicker sein: der Bruch steht andersherum.',
    },
  },
  {
    id: 'wk-ek-wand-gleich',
    course: EK,
    name: 'Dicke einfach behalten',
    wrongFormula: T`\Delta x_2 = \Delta x_1`,
    why: {
      detailed: T`Zwei Werkstoffe leiten Wärme verschieden gut. Gleich dicke Wände lassen darum verschieden viel durch. Damit $\lambda \cdot \frac{\Delta T}{\Delta x}$ gleich bleibt, muss sich die Dicke im Verhältnis der $\lambda$ ändern.`,
      short: T`Die Dicke ändert sich im Verhältnis der $\lambda$.`,
    },
  },
  {
    id: 'wk-ek-wand-differenz',
    course: EK,
    name: 'Wärmeleitfähigkeiten abgezogen statt geteilt',
    wrongFormula: T`\frac{\Delta x_2}{\Delta x_1} = \lambda_2 - \lambda_1`,
    why: {
      detailed: T`„Wievielmal“ fragt nach einem Verhältnis, also nach einem Bruch. Der Unterschied $\lambda_2 - \lambda_1$ hätte noch die Einheit $\mathrm{W/(m\,K)}$; ein Verhältnis ist eine reine Zahl.`,
      short: '„Wievielmal“ heißt teilen, nicht abziehen.',
    },
  },
  // ---------------------------------------------------------------- Wiedemann-Franz
  {
    id: 'wk-ek-wf-einheit',
    course: EK,
    name: T`$\Omega\,\mathrm{mm^2/m}$ und $\Omega\,\mathrm{m}$ verwechselt`,
    wrongFormula: T`\kappa = \frac{1}{0{,}0168}\,\mathrm{S/m}`,
    why: {
      detailed: T`Die Tabelle nennt $\rho_\text{el}$ in $\Omega\,\mathrm{mm^2/m}$. Für $\kappa$ in Siemens je Meter (und für die Lorenz-Zahl) braucht man $\Omega\,\mathrm{m}$: $1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}$, denn $1\,\mathrm{mm^2} = 10^{-6}\,\mathrm{m^2}$. Umgekehrt ist $1\,\Omega\,\mathrm{m} = 10^{6}\,\Omega\,\mathrm{mm^2/m}$.`,
      short: T`$1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}$.`,
    },
  },
  {
    id: 'wk-ek-wf-kehrwert',
    course: EK,
    name: 'Leitfähigkeit und spezifischen Widerstand verwechselt',
    wrongFormula: T`\kappa = \rho_\text{el}`,
    why: {
      detailed: T`Die elektrische Leitfähigkeit ist der Kehrwert des spezifischen Widerstands: $\kappa = \frac{1}{\rho_\text{el}}$. Ein Metall mit kleinem Widerstand leitet gut, hat also ein großes $\kappa$. In $\lambda = L \cdot \kappa \cdot T$ steht $\kappa$, nicht $\rho_\text{el}$.`,
      short: T`$\kappa = \frac{1}{\rho_\text{el}}$: kleiner Widerstand, große Leitfähigkeit.`,
    },
  },
  {
    id: 'wk-ek-wf-celsius',
    course: EK,
    name: 'Temperatur in Grad Celsius eingesetzt',
    wrongFormula: T`\lambda = L \cdot \kappa \cdot 20`,
    why: {
      detailed: T`In $\lambda = L \cdot \kappa \cdot T$ steht die absolute Temperatur in Kelvin: $T = \vartheta + 273{,}15$. Hier zählt die Temperatur selbst, nicht ein Unterschied, darum muss umgerechnet werden. Die Lorenz-Zahl hat $\mathrm{K}$ in der Einheit.`,
      short: T`$T$ in Kelvin: $T = \vartheta + 273{,}15$.`,
    },
  },
  {
    id: 'wk-ek-wf-geteilt',
    course: EK,
    name: 'Durch die Temperatur geteilt',
    wrongFormula: T`\lambda = \frac{L \cdot \kappa}{T}`,
    why: {
      detailed: T`Wiedemann-Franz: $\frac{\lambda}{\kappa} = L \cdot T$. Das Verhältnis von Wärme- zu elektrischer Leitfähigkeit **wächst** mit der Temperatur. Nach $\lambda$ umgestellt wird mit $T$ malgenommen: $\lambda = L \cdot \kappa \cdot T$.`,
      short: T`$\lambda = L \cdot \kappa \cdot T$: mit $T$ malnehmen.`,
    },
  },
  {
    id: 'wk-ek-wf-umgestellt',
    course: EK,
    name: 'Falsch nach der Leitfähigkeit umgestellt',
    wrongFormula: T`\kappa = \lambda \cdot L \cdot T`,
    why: {
      detailed: T`Aus $\lambda = L \cdot \kappa \cdot T$ wird $\kappa$ frei, indem man durch $L \cdot T$ **teilt**: $\kappa = \frac{\lambda}{L \cdot T}$. Probe: Ein Metall, das Wärme gut leitet, leitet auch Strom gut; großes $\lambda$ gibt großes $\kappa$.`,
      short: T`$\kappa = \frac{\lambda}{L \cdot T}$.`,
    },
  },
]
