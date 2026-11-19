import type { Explanation } from '../explain/texts.ts'

// Typische Fehler der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1, gebrochen-rationale Funktionen; Katalog in
// docs/PLAN-M13.md unter „Lücken, Pole und Nullstellen: so gebaut“, seit 6a-2 auch „Vorzeichenschema: so gebaut“). Vorsilbe „unt-“. Der Text nennt den Fehler und die Regel,
// verrät aber nicht das Ergebnis des Schritts.

export type CurveErrorRule = {
  readonly id: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
  // Karte, auf der der Fehler steht
  readonly card: string
}

const r = String.raw

export const CURVE_CARD = {
  zerlegen: 'unt-zerlegen',
  definition: 'unt-definitionsbereich',
  kuerzen: 'unt-kuerzen',
  luecken: 'unt-luecken',
  ordnung: 'unt-ordnung',
  wert: 'unt-hebbar-wert',
  nullstellen: 'unt-nullstellen',
  vorzeichen: 'unt-vorzeichen',
} as const

export const CURVE_ERROR_RULES: readonly CurveErrorRule[] = [
  // ---------------------------------------------------------------- Zerlegen
  {
    id: 'unt-root-sign',
    name: 'Nullstelle eines Faktors mit falschem Vorzeichen',
    wrongFormula: r`(x + 2) = 0 \;\Rightarrow\; x = 2`,
    why: {
      detailed: r`Ein Faktor $(x - a)$ wird $0$ für $x = a$, ein Faktor $(x + a)$ für $x = -a$: Das Vorzeichen in der Klammer ist das **Gegenteil** der Nullstelle. Prüfe durch Einsetzen, ob die Klammer wirklich $0$ wird.`,
      short: r`$(x + a) = 0$ bei $x = -a$: Vorzeichen umdrehen.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  {
    id: 'unt-vieta-pair',
    name: 'Zwei Zahlen mit dem richtigen Produkt, aber der falschen Summe',
    wrongFormula: r`x^{2} - x - 6 = (x - 6)(x + 1)`,
    why: {
      detailed: r`Bei $x^2 + p\,x + q = (x + a)(x + b)$ müssen **beide** Bedingungen gelten: $a \cdot b = q$ **und** $a + b = p$. Hier stimmt nur das Produkt. Multipliziere zur Probe aus: Das Glied mit $x$ muss wieder herauskommen.`,
      short: r`Produkt $= q$ und Summe $= p$, beides prüfen.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  {
    id: 'unt-binom-confused',
    name: 'Binomische Formeln verwechselt',
    wrongFormula: r`x^{2} - 9 = (x - 3)^{2}`,
    why: {
      detailed: r`$a^2 - b^2 = (a - b)(a + b)$ (dritte binomische Formel, **ohne** Glied mit $x$), aber $(a - b)^2 = a^2 - 2ab + b^2$ (**mit** Glied $-2ab$). Schau, ob in der Summe ein Glied mit $x$ steht.`,
      short: r`$a^2 - b^2 = (a - b)(a + b)$, $(a - b)^2 = a^2 - 2ab + b^2$.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  {
    id: 'unt-sum-of-squares',
    name: 'Eine Summe von Quadraten zerlegt',
    wrongFormula: r`x^{2} + 4 = (x - 2)(x + 2)`,
    why: {
      detailed: r`$x^2 + q$ mit $q > 0$ ist immer positiv, hat also **keine** Nullstelle und lässt sich nicht in Linearfaktoren zerlegen. Die dritte binomische Formel gilt nur für eine **Differenz** $a^2 - b^2$.`,
      short: r`$x^2 + q > 0$ für $q > 0$: keine Nullstelle.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  {
    id: 'unt-x-lost',
    name: 'Beim Ausklammern das $x$ verloren',
    wrongFormula: r`x^{3} - 4x = (x - 2)(x + 2)`,
    why: {
      detailed: r`Wer $x$ ausklammert, schreibt es **vor** die Klammer, es bleibt ein Faktor: $x \cdot (\ldots)$. Mit ihm gehört $x = 0$ zu den Nullstellen. Prüfe den Grad: Links und rechts muss die höchste Potenz gleich sein.`,
      short: r`Ausgeklammertes $x$ bleibt als Faktor stehen.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  {
    id: 'unt-lead-lost',
    name: 'Die Zahl vor der höchsten Potenz verloren',
    wrongFormula: r`2x^{2} - 8 = (x - 2)(x + 2)`,
    why: {
      detailed: r`Steht vor der höchsten Potenz eine Zahl (auch ein Minus), wird sie zuerst **ausgeklammert** und bleibt vor den Klammern stehen. Multipliziere zur Probe aus: Es muss wieder genau dasselbe Polynom herauskommen.`,
      short: r`Zahl vor $x^n$ ausklammern und stehen lassen.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  {
    id: 'unt-guess-sign',
    name: 'Nullstelle geraten, aber den Faktor mit falschem Vorzeichen abgespalten',
    wrongFormula: r`N(1) = 0 \;\Rightarrow\; N(x) = (x + 1) \cdot \ldots`,
    why: {
      detailed: r`Ist $x = a$ eine Nullstelle, dann ist $(x - a)$ ein Faktor (Polynomdivision durch $x - a$). Bei $a = 1$ also $(x - 1)$, nicht $(x + 1)$. Die Polynomdivision durch den falschen Faktor geht nicht ohne Rest auf.`,
      short: r`Nullstelle $a$ gibt den Faktor $(x - a)$.`,
    },
    card: CURVE_CARD.zerlegen,
  },
  // ---------------------------------------------------------------- Definitionsbereich
  {
    id: 'unt-dom-cancelled',
    name: 'Definitionsbereich erst nach dem Kürzen bestimmt',
    wrongFormula: r`f(x) = \frac{x - 1}{(x - 1)(x + 2)} \;\Rightarrow\; D_f = \mathbb{R} \setminus \left\{-2\right\}`,
    why: {
      detailed: r`Den Definitionsbereich liest du am **ungekürzten** Bruch ab: Jede Stelle, an der der Nenner $0$ ist, fehlt in $D_f$, auch wenn sich der Faktor später wegkürzt. Das Kürzen ist nur für $x$ aus $D_f$ erlaubt.`,
      short: r`$D_f$ vor dem Kürzen bestimmen.`,
    },
    card: CURVE_CARD.definition,
  },
  {
    id: 'unt-dom-numerator',
    name: 'Die Nullstellen des Zählers ausgeschlossen statt die des Nenners',
    wrongFormula: r`f(x) = \frac{x - 3}{x + 1} \;\Rightarrow\; D_f = \mathbb{R} \setminus \left\{3\right\}`,
    why: {
      detailed: r`Verboten ist nur das Teilen durch $0$. Darum fehlen in $D_f$ die Stellen, an denen der **Nenner** $0$ ist. Ist der Zähler $0$, ist der Bruch einfach $0$; das ist erlaubt.`,
      short: r`Nur der Nenner darf nicht $0$ werden.`,
    },
    card: CURVE_CARD.definition,
  },
  {
    id: 'unt-dom-one-root',
    name: 'Bei $x^2 = a^2$ nur eine Lösung genommen',
    wrongFormula: r`x^{2} - 4 = 0 \;\Rightarrow\; x = 2`,
    why: {
      detailed: r`$x^2 = a^2$ hat **zwei** Lösungen, $x = a$ und $x = -a$: Auch die negative Zahl ergibt im Quadrat $a^2$. Zerlege zur Sicherheit: $x^2 - a^2 = (x - a)(x + a)$, jeder Faktor gibt eine Nullstelle.`,
      short: r`$x^2 = a^2$: $x = \pm a$.`,
    },
    card: CURVE_CARD.definition,
  },
  // ---------------------------------------------------------------- Kürzen
  {
    id: 'unt-cancel-power',
    name: 'Einen Faktor ganz weggekürzt, obwohl er oben und unten verschieden oft steht',
    wrongFormula: r`\frac{x - 1}{(x - 1)^{2}(x + 3)} = \frac{1}{x + 3}`,
    why: {
      detailed: r`Ein Faktor kürzt sich nur so oft weg, wie er **oben und unten** steht: $\frac{(x - 1)^m}{(x - 1)^n}$ lässt $(x - 1)^{n - m}$ unten bzw. $(x - 1)^{m - n}$ oben übrig. Zähle die Hochzahlen oben und unten.`,
      short: r`Nur so oft kürzen, wie der Faktor oben und unten steht.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  {
    id: 'unt-cancel-side',
    name: 'Den Rest nach dem Kürzen auf die falsche Seite geschrieben',
    wrongFormula: r`\frac{(x - 1)^{2}}{(x - 1)^{3}} = x - 1`,
    why: {
      detailed: r`Steht ein Faktor unten öfter als oben, bleibt der Rest **unten**: $\frac{u^m}{u^n} = \frac{1}{u^{n - m}}$ für $n > m$. Nach oben kommt der Rest nur, wenn der Faktor oben öfter steht.`,
      short: r`Der Rest bleibt auf der Seite mit der größeren Hochzahl.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  {
    id: 'unt-cancel-minus',
    name: '$(a - x)$ gegen $(x - a)$ gekürzt und das Minus vergessen',
    wrongFormula: r`\frac{2 - x}{(x - 2)(x + 1)} = \frac{1}{x + 1}`,
    why: {
      detailed: r`$(a - x)$ und $(x - a)$ sind nicht gleich, sondern Gegenzahlen: $a - x = -(x - a)$. Klammere das Minus zuerst aus, dann kürze; das Minus bleibt stehen.`,
      short: r`$a - x = -(x - a)$: Das Minus bleibt.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  {
    id: 'unt-cancel-zero',
    name: 'Beim Kürzen eine $0$ statt einer $1$ stehen lassen',
    wrongFormula: r`\frac{x - 1}{(x - 1)(x + 3)} = \frac{0}{x + 3}`,
    why: {
      detailed: r`Kürzen heißt Zähler und Nenner durch denselben Faktor **teilen**, nicht ihn abziehen. Kürzt sich oben alles weg, bleibt eine $1$ stehen: $\frac{u}{u \cdot v} = \frac{1}{v}$.`,
      short: r`Was sich ganz wegkürzt, hinterlässt eine $1$.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  {
    id: 'unt-cancel-lead',
    name: 'Die Zahl vor den Klammern beim Kürzen verloren',
    wrongFormula: r`\frac{2(x - 1)(x + 4)}{(x - 1)(x + 1)} = \frac{x + 4}{x + 1}`,
    why: {
      detailed: r`Beim Kürzen fallen nur die Faktoren weg, die **oben und unten** stehen. Eine Zahl, die nur im Zähler (oder nur im Nenner) steht, bleibt stehen; kürzen lässt sie sich nur gegen eine Zahl auf der anderen Seite.`,
      short: r`Eine Zahl nur oben oder nur unten bleibt stehen.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  {
    id: 'unt-cancel-sign',
    name: '$(x + a)$ gegen $(x - a)$ gekürzt',
    wrongFormula: r`\frac{(x + 2)(x - 1)}{(x - 2)(x + 3)} = \frac{x - 1}{x + 3}`,
    why: {
      detailed: r`Kürzen darf man nur **gleiche** Faktoren. $(x + a)$ und $(x - a)$ sehen ähnlich aus, haben aber verschiedene Nullstellen ($-a$ und $a$) und sind verschiedene Zahlen. Nur $(a - x)$ und $(x - a)$ unterscheiden sich bloß um ein Minus.`,
      short: r`Nur gleiche Faktoren kürzen: $(x + a) \ne (x - a)$.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  {
    id: 'unt-cancel-sum',
    name: 'Aus einer Summe gekürzt',
    wrongFormula: r`\frac{x + 2}{x - 3} = \frac{2}{-3}`,
    why: {
      detailed: r`Kürzen darf man nur **Faktoren**, die Zähler und Nenner als Ganzes malnehmen, nie einzelne Summanden. In $x + 2$ ist $x$ ein Summand, kein Faktor.`,
      short: r`Nur Faktoren kürzen, keine Summanden.`,
    },
    card: CURVE_CARD.kuerzen,
  },
  // ---------------------------------------------------------------- Art der Lücke
  {
    id: 'unt-removable-as-pole',
    name: 'Eine hebbare Lücke für einen Pol gehalten',
    wrongFormula: r`\frac{(x - 1)(x + 2)}{(x - 1)(x - 3)}:\ x = 1 \text{ ist ein Pol}`,
    why: {
      detailed: r`Nicht jede Nullstelle des Nenners ist ein Pol. Kürze zuerst: Verschwindet der Faktor ganz aus dem Nenner, bleibt $f$ an dieser Stelle endlich, die Lücke ist **hebbar**. Ein Pol bleibt nur, wenn der Faktor nach dem Kürzen noch im Nenner steht.`,
      short: r`Erst kürzen: Faktor weg aus dem Nenner heißt hebbar.`,
    },
    card: CURVE_CARD.luecken,
  },
  {
    id: 'unt-pole-as-removable',
    name: 'Einen Pol für eine hebbare Lücke gehalten',
    wrongFormula: r`\frac{x - 1}{(x - 1)^{2}}:\ x = 1 \text{ ist hebbar}`,
    why: {
      detailed: r`Dass der Faktor auch im Zähler steht, reicht nicht. Hebbar ist die Lücke nur, wenn er sich **ganz** aus dem Nenner wegkürzt, also oben mindestens so oft steht wie unten. Bleibt unten ein Rest, ist es ein Pol.`,
      short: r`Hebbar nur, wenn der Faktor unten ganz verschwindet.`,
    },
    card: CURVE_CARD.luecken,
  },
  // ---------------------------------------------------------------- Ordnung
  {
    id: 'unt-order-exponent',
    name: 'Die Hochzahl des Faktors übersehen',
    wrongFormula: r`\frac{3}{(x + 1)^{2}}:\ \text{Pol 1. Ordnung bei } x = -1`,
    why: {
      detailed: r`Die **Ordnung** einer Nullstelle oder eines Pols ist die Hochzahl ihres Linearfaktors im (gekürzten) Zähler bzw. Nenner: $(x - a)^2$ gibt Ordnung 2. Zerlege vollständig und zähle, wie oft der Faktor dasteht.`,
      short: r`Ordnung = Hochzahl des Faktors $(x - a)$.`,
    },
    card: CURVE_CARD.ordnung,
  },
  {
    id: 'unt-order-degree',
    name: 'Die Ordnung mit dem Grad des Nenners verwechselt',
    wrongFormula: r`\frac{x}{x^{2} - 1}:\ \text{Pol 2. Ordnung bei } x = 1`,
    why: {
      detailed: r`Die Ordnung gehört zu **einer Stelle**: Sie sagt, wie oft der Faktor $(x - a)$ im Nenner steht. Der Grad des ganzen Nenners zählt alle Faktoren zusammen. Zerlege den Nenner und schau nur auf den Faktor dieser Stelle.`,
      short: r`Ordnung zählt nur den Faktor dieser Stelle.`,
    },
    card: CURVE_CARD.ordnung,
  },
  {
    id: 'unt-order-before-cancel',
    name: 'Die Ordnung vor dem Kürzen gezählt',
    wrongFormula: r`\frac{x - 2}{(x - 2)^{3}}:\ \text{Pol 3. Ordnung bei } x = 2`,
    why: {
      detailed: r`Steht der Faktor auch im Zähler, kürze zuerst. Die Ordnung des Pols ist die Hochzahl, die **nach dem Kürzen** im Nenner übrig bleibt.`,
      short: r`Ordnung erst nach dem Kürzen zählen.`,
    },
    card: CURVE_CARD.ordnung,
  },
  // ---------------------------------------------------------------- Wert an der hebbaren Lücke
  {
    id: 'unt-value-one',
    name: r`$\frac{0}{0} = 1$ gesetzt`,
    wrongFormula: r`\lim_{x \to 1} \frac{(x - 1)(x + 2)}{(x - 1)(x - 3)} = 1`,
    why: {
      detailed: r`$\frac{0}{0}$ ist keine Zahl, sondern eine **unbestimmte Form**: Der Grenzwert kann alles sein. Kürze den gemeinsamen Faktor und setze die Stelle dann in die gekürzte Form ein.`,
      short: r`$\frac{0}{0}$ ist unbestimmt: erst kürzen, dann einsetzen.`,
    },
    card: CURVE_CARD.wert,
  },
  {
    id: 'unt-value-zero',
    name: 'Weil der Zähler $0$ wird, den Wert $0$ genommen',
    wrongFormula: r`\lim_{x \to 1} \frac{(x - 1)(x + 2)}{(x - 1)(x - 3)} = 0`,
    why: {
      detailed: r`Der Zähler ist zwar $0$, aber der Nenner auch: $\frac{0}{0}$ ist unbestimmt. Der Wert ergibt sich erst, wenn du den gemeinsamen Faktor kürzt und die Stelle in die gekürzte Form einsetzt.`,
      short: r`Zähler und Nenner sind $0$: kürzen, dann einsetzen.`,
    },
    card: CURVE_CARD.wert,
  },
  {
    id: 'unt-value-none',
    name: 'An einer hebbaren Lücke „kein Grenzwert“ gesagt',
    wrongFormula: r`\lim_{x \to 1} \frac{(x - 1)(x + 2)}{(x - 1)(x - 3)} \text{ existiert nicht}`,
    why: {
      detailed: r`$f$ ist an der Lücke nicht **definiert**, aber $f(x)$ hat beim Annähern trotzdem einen Grenzwert: An einer hebbaren Lücke ist er endlich, er ist der Wert der gekürzten Form. Nur an einem Pol wächst $f$ über alle Grenzen.`,
      short: r`Hebbare Lücke: Grenzwert = Wert der gekürzten Form.`,
    },
    card: CURVE_CARD.wert,
  },
  {
    id: 'unt-value-numerator',
    name: 'Nur in den Zähler der gekürzten Form eingesetzt',
    wrongFormula: r`\lim_{x \to 1} \frac{x + 2}{x - 3} = 3`,
    why: {
      detailed: r`Nach dem Kürzen setzt du die Stelle in den **ganzen** Bruch ein, Zähler **und** Nenner, und teilst dann. Der Nenner der gekürzten Form ist an einer hebbaren Lücke nicht $0$.`,
      short: r`In Zähler und Nenner einsetzen, dann teilen.`,
    },
    card: CURVE_CARD.wert,
  },
  // ---------------------------------------------------------------- Nullstellen
  {
    id: 'unt-gap-as-zero',
    name: 'Eine Definitionslücke für eine Nullstelle gehalten',
    wrongFormula: r`\frac{x - 2}{(x - 2)(x + 1)}:\ \text{Nullstelle } x = 2`,
    why: {
      detailed: r`Eine Nullstelle muss zu $D_f$ gehören. An einer Stelle, an der der **Nenner** $0$ ist, ist $f$ nicht definiert, dort gibt es keine Nullstelle, auch wenn der Zähler $0$ wird (auch nicht nach dem Kürzen). Nimm nur Nullstellen des Zählers, die nicht in der Liste der Lücken stehen.`,
      short: r`Nullstellen nur aus $D_f$.`,
    },
    card: CURVE_CARD.nullstellen,
  },
  {
    id: 'unt-den-as-zero',
    name: 'Die Nullstellen des Nenners als Nullstellen von $f$ genommen',
    wrongFormula: r`\frac{x - 3}{x + 1}:\ \text{Nullstelle } x = -1`,
    why: {
      detailed: r`Ein Bruch ist $0$, wenn sein **Zähler** $0$ ist (und der Nenner nicht). Wo der Nenner $0$ wird, ist $f$ gar nicht definiert: Dort liegt eine Lücke oder ein Pol.`,
      short: r`Nullstellen kommen aus dem Zähler.`,
    },
    card: CURVE_CARD.nullstellen,
  },
  // ---------------------------------------------------------------- Vorzeichenschema (Schritt 6a-2)
  {
    id: 'unt-sign-lead',
    name: 'Ganz rechts mit dem falschen Vorzeichen begonnen',
    wrongFormula: r`f(x) = \frac{2 - x}{x + 1}:\ \text{rechts } \oplus`,
    why: {
      detailed: r`Ganz rechts, für große $x$, bestimmen nur die **höchsten Potenzen** das Vorzeichen: der Leitterm des Zählers durch den Leitterm des Nenners, mit den Zahlen davor. Ein Faktor $(a - x)$ hat den Leitterm $-x$, ein Minus vor dem Bruch oder vor der höchsten Potenz zählt mit. Erst wenn der Anfang rechts stimmt, geht es nach links weiter.`,
      short: r`Rechts: Vorzeichen von Leitterm oben durch Leitterm unten.`,
    },
    card: CURVE_CARD.vorzeichen,
  },
  {
    id: 'unt-sign-even-change',
    name: 'Auch an einer Stelle gerader Ordnung das Vorzeichen gewechselt',
    wrongFormula: r`f(x) = \frac{(x - 1)^{2}}{x + 2}:\ \text{VZW bei } x = 1`,
    why: {
      detailed: r`Ein Faktor $(x - a)^k$ wechselt bei $x = a$ sein Vorzeichen nur, wenn $k$ **ungerade** ist; $(x - a)^2$ ist links und rechts von $a$ positiv. Darum wechselt $f$ nur an Stellen ungerader Ordnung (VZW), an Stellen gerader Ordnung nicht (kein VZW), bei Nullstellen und bei Polen.`,
      short: r`VZW nur bei ungerader Ordnung.`,
    },
    card: CURVE_CARD.vorzeichen,
  },
  {
    id: 'unt-sign-pole-forgotten',
    name: 'Einen Pol im Vorzeichenschema vergessen',
    wrongFormula: r`f(x) = \frac{x - 1}{x + 2}:\ \text{nur die Stelle } x = 1`,
    why: {
      detailed: r`Ins Vorzeichenschema gehören **alle** Stellen, an denen sich das Vorzeichen ändern kann: die Nullstellen des Zählers **und** die des Nenners. Auch an einem Pol wechselt $f$ das Vorzeichen, wenn seine Ordnung ungerade ist, und dort ist $f$ nicht definiert.`,
      short: r`Nullstellen und Pole eintragen.`,
    },
    card: CURVE_CARD.vorzeichen,
  },
]

const BY_ID = new Map(CURVE_ERROR_RULES.map((rule) => [rule.id, rule]))

export function curveErrorRule(id: string): CurveErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
