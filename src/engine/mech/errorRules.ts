import type { Explanation } from '../explain/texts.ts'

// Typische Fehler der Technischen Mechanik (M11, Liste in docs/PLAN-M11.md, „Typische Fehler“). Vorsilbe „tm-“. Der Text
// nennt den Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts. Längen in m, Kräfte in kN.

export type MechErrorRule = {
  readonly id: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

const T = String.raw

export const MECH_ERROR_RULES: readonly MechErrorRule[] = [
  // ---------------------------------------------------------------- Gleichung wählen
  {
    id: 'tm-zwei-unbekannte',
    name: 'Gleichung mit zwei Unbekannten gewählt',
    wrongFormula: T`\sum F_y = 0\colon\ F_{Ay} + F_B - 8 = 0`,
    why: {
      detailed: T`In dieser Gleichung stehen **zwei** Unbekannte. Allein liefert sie keine davon. Nimm eine Momentengleichung um den Punkt, durch den die **anderen** Unbekannten gehen: Ihre Hebelarme sind null, und übrig bleibt nur die gesuchte Kraft.`,
      short: 'Zwei Unbekannte in einer Gleichung.',
    },
  },
  {
    id: 'tm-faellt-heraus',
    name: 'Momentenpunkt auf der gesuchten Kraft',
    wrongFormula: T`\sum M^{(B)} = 0\ \text{für}\ F_B`,
    why: {
      detailed: T`Die gesuchte Kraft greift **in diesem Punkt** an. Ihr Hebelarm ist null, sie fällt aus der Momentengleichung heraus. Der Momentenpunkt gehört dorthin, wo die **anderen** Unbekannten angreifen.`,
      short: 'Um ihren eigenen Angriffspunkt fällt die Kraft heraus.',
    },
  },
  {
    id: 'tm-kommt-nicht-vor',
    name: 'Gleichung, in der die gesuchte Größe nicht vorkommt',
    wrongFormula: T`\sum F_x = 0\ \text{für}\ F_B`,
    why: {
      detailed: T`Die gesuchte Größe kommt in dieser Gleichung gar nicht vor: Eine senkrechte Kraft hat keinen waagrechten Anteil, und ein Moment steht in keiner Kraftgleichung. Momente stehen nur in Momentengleichungen.`,
      short: 'Die gesuchte Größe steht nicht in dieser Gleichung.',
    },
  },
  // ---------------------------------------------------------------- Momentengleichung
  {
    id: 'tm-drehsinn',
    name: 'Drehsinn vergessen',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 2\cdot 4 + 6 = 0`,
    why: {
      detailed: T`Jedes Moment bekommt sein Vorzeichen aus dem **Drehsinn** um den Momentenpunkt: gegen den Uhrzeigersinn positiv, im Uhrzeigersinn negativ. Eine Kraft nach unten **rechts** vom Punkt dreht im Uhrzeigersinn, **links** davon gegen ihn. Ein Einzelmoment zählt mit seinem eigenen Drehsinn.`,
      short: 'Vorzeichen aus dem Drehsinn: gegen den Uhrzeigersinn positiv.',
    },
  },
  {
    id: 'tm-hebelarm',
    name: 'Hebelarm vom falschen Punkt gemessen',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 4\cdot 4 = 0\ \text{(Abstand zu B)}`,
    why: {
      detailed: T`Der Hebelarm ist der **senkrechte Abstand** der Wirkungslinie zum **Momentenpunkt**, hier also der Abstand zu dem Punkt, um den du rechnest, nicht zum anderen Lager oder die ganze Balkenlänge. Lies ihn an der Maßkette ab.`,
      short: 'Hebelarm zum Momentenpunkt messen.',
    },
  },
  {
    id: 'tm-ohne-hebelarm',
    name: 'Kraft ohne Hebelarm ins Moment genommen',
    wrongFormula: T`\sum M^{(A)}\colon\ M_A - 6 = 0\ \text{statt}\ M_A - 4\cdot 6 = 0`,
    why: {
      detailed: T`Eine Kraft ist noch kein Moment. Ihr Moment um den Momentenpunkt ist Kraft **mal Hebelarm**, dem senkrechten Abstand ihrer Wirkungslinie zum Punkt. Die Einheit hilft: In einer Momentengleichung steht jedes Glied in kN·m, eine Kraft allein hat kN.`,
      short: 'Moment ist Kraft mal Hebelarm.',
    },
  },
  {
    id: 'tm-nicht-zerlegt',
    name: 'Schräge Kraft nicht zerlegt',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 4\cdot 5 = 0\ \text{statt}\ 4\cdot 4`,
    why: {
      detailed: T`Eine schräge Kraft steht nie mit ihrem ganzen Betrag in einer Gleichung, sondern mit ihren **Anteilen**: In $\sum F_y$ und in der Momentengleichung zählt der senkrechte Anteil, in $\sum F_x$ der waagrechte. Der waagrechte Anteil liegt auf der Balkenachse und hat um jeden Punkt der Achse den Hebelarm null. Zerlege die Kraft zuerst mit dem Steigungsdreieck (waagrechte Seite $h$, senkrechte Seite $v$): $F_x = F\frac{h}{\sqrt{h^2+v^2}}$, $F_y = F\frac{v}{\sqrt{h^2+v^2}}$.`,
      short: 'Erst zerlegen: In die Gleichung kommt der passende Anteil.',
    },
  },
  {
    id: 'tm-moment-mal-abstand',
    name: 'Einzelmoment mit einem Abstand malgenommen',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 5\cdot 6 = 0`,
    why: {
      detailed: T`Ein Einzelmoment ist schon ein Moment (ein Kräftepaar). Es zählt um **jeden** Punkt gleich, nur mit seinem Drehsinn, ohne Hebelarm. Wo es am Balken sitzt, ist für die Lagerkräfte egal.`,
      short: 'Ein Einzelmoment hat keinen Hebelarm.',
    },
  },
  {
    id: 'tm-einspannung-ohne-moment',
    name: 'Einspannmoment vergessen',
    wrongFormula: T`\sum M^{(A)}\colon\ -2\cdot 4 = 0`,
    why: {
      detailed: T`Eine Einspannung hält den Balken nicht nur fest, sie verhindert auch das Drehen: Sie überträgt zwei Kräfte **und ein Moment**, das Einspannmoment (Wertigkeit 3). Ohne das Einspannmoment könnte die Momentengleichung gar nicht aufgehen.`,
      short: 'Die Einspannung überträgt auch ein Moment.',
    },
  },
  // ---------------------------------------------------------------- Auflösen
  {
    id: 'tm-aufloesen',
    name: 'Vorzeichen beim Auflösen',
    wrongFormula: T`6\,F_B - 30 = 0\ \Rightarrow\ F_B = -5`,
    why: {
      detailed: T`Bringe die bekannten Glieder mit **umgekehrtem Vorzeichen** auf die andere Seite und teile dann durch die Zahl vor der Unbekannten (mit ihrem Vorzeichen). Ein Vorzeichenfehler dreht die Kraft um. Prüfe mit einer zweiten Gleichung.`,
      short: 'Beim Rüberbringen das Vorzeichen wechseln.',
    },
  },
  {
    id: 'tm-nicht-geteilt',
    name: 'Nicht durch den Hebelarm geteilt',
    wrongFormula: T`6\,F_B = 30\ \Rightarrow\ F_B = 30`,
    why: {
      detailed: T`Vor der Unbekannten steht ihr Hebelarm. Erst wenn du durch ihn teilst, steht die Kraft allein da. Die Einheit hilft: Links steht ein Moment in kN·m, die Kraft hat die Einheit kN.`,
      short: 'Durch den Hebelarm teilen.',
    },
  },
  // ---------------------------------------------------------------- Kräftegleichungen
  {
    id: 'tm-fy-vorzeichen',
    name: 'Bekannte Lagerkraft mit falschem Vorzeichen eingesetzt',
    wrongFormula: T`\sum F_y\colon\ F_{Ay} - F_B - 8 = 0`,
    why: {
      detailed: T`Alle Lagerkräfte sind in **positiver** Achsrichtung angenommen. In der Summe stehen sie darum mit Plus, und eingesetzt wird ihr Ergebnis **mit** Vorzeichen. Lasten nach unten zählen negativ.`,
      short: 'Lagerkräfte mit Plus ansetzen, Ergebnis mit Vorzeichen einsetzen.',
    },
  },
  {
    id: 'tm-last-vergessen',
    name: 'Eine Last in der Summe vergessen',
    wrongFormula: T`\sum F_y\colon\ F_{Ay} + 5 - 4 = 0\ \text{(eine Last fehlt)}`,
    why: {
      detailed: T`In die Kraftsumme gehört **jede** Kraft, die auf das freigeschnittene Teil wirkt: alle Lasten (eine Streckenlast mit ihrer Ersatzkraft, eine schräge Kraft mit ihrem Anteil in dieser Richtung) und alle Lagerkräfte. Geh das Bild von links nach rechts durch.`,
      short: 'Jede Kraft am Teil gehört in die Summe.',
    },
  },
  {
    id: 'tm-fx-vergessen',
    name: 'Waagrechten Anteil vergessen',
    wrongFormula: T`F_{Ax} = 0\ \text{trotz schräger Kraft}`,
    why: {
      detailed: T`Eine schräge Kraft hat einen **waagrechten** Anteil. Den muss das Lager aufnehmen, das waagrechte Kräfte überträgt: das Festlager oder die Einspannung (ein Loslager überträgt nur eine Kraft senkrecht zur Gleitfläche). Darum ist die waagrechte Lagerkraft dann nicht null.`,
      short: 'Den waagrechten Anteil nimmt das Festlager bzw. die Einspannung auf.',
    },
  },
  {
    id: 'tm-komponenten-vertauscht',
    name: 'Waagrechten und senkrechten Anteil vertauscht',
    wrongFormula: T`F_x = 4\,\mathrm{kN},\ F_y = 3\,\mathrm{kN}\ \text{bei}\ h = 3,\ v = 4,\ F = 5\,\mathrm{kN}`,
    why: {
      detailed: T`Im Steigungsdreieck gehört die **waagrechte** Seite zum waagrechten Anteil und die **senkrechte** Seite zum senkrechten. Mit Winkeln heißt derselbe Fehler „sin und cos vertauscht“: Er passiert, wenn der Winkel zu einer anderen Achse gemessen ist, als man denkt.`,
      short: 'Waagrechte Seite gehört zum waagrechten Anteil.',
    },
  },
  // ---------------------------------------------------------------- Streckenlast
  {
    id: 'tm-strecke-q0',
    name: 'Streckenlast $q_0$ als Kraft genommen',
    wrongFormula: T`F_q = q_0 = 2\,\mathrm{kN}`,
    why: {
      detailed: T`$q_0$ ist eine Kraft **je Meter** (kN/m). Die Ersatzkraft ist die **Fläche** unter der Last: beim Rechteck $q_0\,l$, beim Dreieck $\frac{1}{2}\,q_0\,l$, mit der belasteten Länge $l$.`,
      short: 'Ersatzkraft = Fläche unter der Last.',
    },
  },
  {
    id: 'tm-strecke-ort',
    name: 'Ersatzkraft am Rand der Streckenlast angesetzt',
    wrongFormula: T`F_q\ \text{am Anfang der Last statt in der Mitte}`,
    why: {
      detailed: T`Die Ersatzkraft greift im **Schwerpunkt** der Lastfläche an: beim Rechteck in der Mitte der belasteten Länge, beim Dreieck ein Drittel der Länge vom hohen Ende entfernt.`,
      short: 'Angriff im Schwerpunkt der Lastfläche.',
    },
  },
  {
    id: 'tm-dreieck-voll',
    name: 'Dreieckslast wie ein Rechteck gerechnet',
    wrongFormula: T`F_q = q_0\,l\ \text{statt}\ \tfrac{1}{2}\,q_0\,l`,
    why: {
      detailed: T`Unter einer Dreieckslast liegt ein **Dreieck**: Seine Fläche ist nur halb so groß wie die des Rechtecks mit derselben Höhe $q_0$. Ersatzkraft $\frac{1}{2}\,q_0\,l$.`,
      short: 'Dreieck: halbe Fläche.',
    },
  },
  {
    id: 'tm-dreieck-mitte',
    name: 'Dreieckslast in der Mitte angesetzt',
    wrongFormula: T`x_q = \tfrac{l}{2}\ \text{beim Dreieck}`,
    why: {
      detailed: T`Beim Dreieck liegt der Schwerpunkt nicht in der Mitte, sondern näher am **hohen** Ende: ein Drittel der Länge vom hohen Ende, zwei Drittel vom spitzen Ende.`,
      short: 'Dreieck: ein Drittel vom hohen Ende.',
    },
  },
  {
    id: 'tm-dreieck-seite',
    name: 'Drittel vom falschen Ende gemessen',
    wrongFormula: T`x_q\ \text{ein Drittel vom spitzen Ende}`,
    why: {
      detailed: T`Der Schwerpunkt liegt dort, wo **mehr** Last ist: ein Drittel der Länge vom **hohen** Ende, also zwei Drittel vom spitzen Ende entfernt.`,
      short: 'Ein Drittel vom hohen, nicht vom spitzen Ende.',
    },
  },
  // ---------------------------------------------------------------- Probe
  {
    id: 'tm-probe-gleiche',
    name: 'Probe mit einer schon benutzten Gleichung',
    wrongFormula: T`\text{Probe mit}\ \sum M^{(A)} = 0`,
    why: {
      detailed: T`Eine Gleichung, aus der du schon ein Ergebnis gerechnet hast, geht mit diesem Ergebnis immer auf. Eine echte Probe braucht eine **neue** Gleichung, zum Beispiel eine Momentengleichung um einen anderen Punkt.`,
      short: 'Probe mit einer neuen Gleichung.',
    },
  },
]

const BY_ID = new Map(MECH_ERROR_RULES.map((r) => [r.id, r]))

export function mechErrorRule(id: string): MechErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
