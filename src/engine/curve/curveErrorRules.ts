import type { Explanation } from '../explain/texts.ts'

// Typische Fehler der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1, gebrochen-rationale Funktionen; Katalog in
// docs/PLAN-M13.md unter „Lücken, Pole und Nullstellen: so gebaut“, seit 6a-2 auch „Vorzeichenschema: so gebaut“, seit 6b-1
// „Asymptoten: so gebaut“, seit 6b-2 „Klausuraufgabe gebrochen-rationale Funktion: so gebaut“ mit dem Schnittpunkt mit der y-Achse, seit 6b-3
// „Skizze wählen und Herauszoomen: so gebaut“, seit 7a „Tangenten: so gebaut“ mit Vorsilbe „unt-tan-“, seit 7b „Weitere Tangenten: so gebaut“, seit 8a-1 „Kurvendiskussion: so gebaut“, seit 8a-2 „Randverhalten: so gebaut“, seit 8b-1 „Krümmung und Wendepunkte: so gebaut“, seit 8b-2a „Wertemenge und globale Extrema: so gebaut“, seit 8b-2b „Skizze wählen bei e und ln: so gebaut“). Vorsilbe „unt-“. Der Text nennt den Fehler und die Regel,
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
  // M13 Schritt 6b-1
  asymptoten: 'unt-asymptoten',
  division: 'unt-polynomdivision',
  annaeherung: 'unt-annaeherung',
  // M13 Schritt 6b-2
  achse: 'unt-achsenabschnitt',
  // M13 Schritt 6b-3
  skizze: 'unt-skizze',
  // M13 Schritt 7a
  tangente: 'unt-tangente',
  waagrecht: 'unt-waagrecht',
  tanAbleiten: 'unt-tan-ableiten',
  // M13 Schritt 7b
  tanDurch: 'unt-tan-durch',
  tanParallel: 'unt-tan-parallel',
  // Nachtrag Tangenten (17.12.2026)
  tanParameter: 'unt-tan-parameter',
  // M13 Schritt 8a-1
  diskBereich: 'unt-disk-bereich',
  diskAbleiten: 'unt-disk-ableiten',
  diskMonotonie: 'unt-disk-monotonie',
  // M13 Schritt 8a-2
  diskRand: 'unt-disk-rand',
  // M13 Schritt 8b-1
  diskKruemmung: 'unt-disk-kruemmung',
  // M13 Schritt 8b-2a
  diskWertemenge: 'unt-disk-wertemenge',
  // M13 Schritt 8b-2b
  diskSkizze: 'unt-disk-skizze',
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
  // ---------------------------------------------------------------- Asymptoten (Schritt 6b-1)
  {
    id: 'unt-asy-degree',
    name: 'Zählergrad und Nennergrad falsch verglichen',
    wrongFormula: r`f(x) = \frac{3x}{x^{2} + 1}:\ y = 3`,
    why: {
      detailed: r`Für $x \to \pm\infty$ entscheidet zuerst der **Grad**: Ist der Zählergrad kleiner als der Nennergrad, geht $f(x) \to 0$; nur bei **gleichem** Grad ist die Asymptote der Quotient der Leitkoeffizienten; ist der Zählergrad um $1$ größer, ist sie eine schräge Gerade aus der Polynomdivision. Zähle die höchsten Potenzen oben und unten, bevor du teilst.`,
      short: r`Erst die Grade vergleichen, dann die Art der Asymptote wählen.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-swapped',
    name: 'Großen und kleinen Grad vertauscht',
    wrongFormula: r`f(x) = \frac{x}{x^{2} - 1}:\ \lvert f(x)\rvert \to \infty`,
    why: {
      detailed: r`Wächst der **Nenner** schneller (größerer Grad unten), wird der Bruch für große $\lvert x\rvert$ immer kleiner: $f(x) \to 0$. Nur wenn der **Zähler** den größeren Grad hat, wächst $\lvert f(x)\rvert$ über alle Grenzen. Setze zur Probe eine große Zahl wie $x = 1000$ ein.`,
      short: r`Größerer Grad unten: $f(x) \to 0$; größerer Grad oben: $\lvert f(x)\rvert \to \infty$.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-inverted',
    name: 'Leitkoeffizienten falsch herum geteilt',
    wrongFormula: r`f(x) = \frac{3x^{2} + 1}{2x^{2} - 5}:\ y = \frac{2}{3}`,
    why: {
      detailed: r`Bei gleichem Grad ist $f(x) \approx \frac{a\,x^{n}}{b\,x^{n}} = \frac{a}{b}$: die Zahl vor der höchsten Potenz **oben** durch die Zahl vor der höchsten Potenz **unten**, wie der Bruch selbst. Nicht umgekehrt.`,
      short: r`Asymptote $y = \frac{a}{b}$: Leitkoeffizient oben durch Leitkoeffizient unten.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-lead-sign',
    name: 'Das Minus vor der höchsten Potenz übersehen',
    wrongFormula: r`f(x) = \frac{2x}{3 - x}:\ y = 2`,
    why: {
      detailed: r`Der Leitkoeffizient ist die Zahl vor der höchsten Potenz **mit ihrem Vorzeichen**. In $(3 - x)$ ist das $-1$, ein Minus vor dem Bruch oder vor der Klammer zählt mit. Schreibe die höchsten Potenzen oben und unten mit Vorzeichen heraus und kürze erst dann.`,
      short: r`Leitkoeffizienten mit Vorzeichen: $(a - x)$ hat $-1$.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-first-coef',
    name: 'Die vorderen Zahlen statt der Leitkoeffizienten geteilt',
    wrongFormula: r`f(x) = \frac{4 - 2x^{2}}{x^{2} - 1}:\ y = 4`,
    why: {
      detailed: r`Wichtig ist die Zahl vor der **höchsten Potenz**, nicht die Zahl, die zuerst dasteht. Steht ein Polynom aufsteigend da wie $4 - 2x^{2}$, ist sein Leitkoeffizient $-2$. Ordne Zähler und Nenner im Kopf nach fallenden Potenzen, bevor du die Leitkoeffizienten abliest.`,
      short: r`Leitkoeffizient = Zahl vor der höchsten Potenz, egal wo sie steht.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-lead-only',
    name: 'Bei der schrägen Asymptote nur die höchsten Potenzen geteilt',
    wrongFormula: r`f(x) = \frac{2x^{2} - 3x}{x + 1}:\ y = 2x`,
    why: {
      detailed: r`Der Quotient der höchsten Potenzen gibt nur die **Steigung** der schrägen Asymptote. Wo die Gerade liegt (ihr Achsenabschnitt), sagt erst die vollständige **Polynomdivision** $f(x) = m\,x + b + \frac{R(x)}{N(x)}$: Die Asymptote ist $y = m\,x + b$, ohne den Rest. Bei einer Geraden mit der richtigen Steigung, aber ohne $b$, geht der Abstand zur Kurve für $x \to \pm\infty$ gegen $\lvert b\rvert$ statt gegen $0$: Sie ist keine Asymptote.`,
      short: r`Schräge Asymptote aus der ganzen Polynomdivision, nicht nur aus den Leittermen.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-with-rest',
    name: 'Den Rest der Polynomdivision zur Asymptote gezählt',
    wrongFormula: r`f(x) = x + 1 + \frac{2}{x - 1}:\ y = x + 1 + \frac{2}{x - 1}`,
    why: {
      detailed: r`Nach der Polynomdivision ist $f(x) = h(x) + \frac{R(x)}{N(x)}$, und der Rest hat einen kleineren Grad als der Nenner. Darum geht $\frac{R(x)}{N(x)} \to 0$ für $x \to \pm\infty$, und $f$ nähert sich dem Polynom $h$. Die Asymptote ist nur $y = h(x)$; mit dem Rest wäre es die Funktion selbst.`,
      short: r`Asymptote $y = h(x)$, der Rest geht gegen $0$.`,
    },
    card: CURVE_CARD.asymptoten,
  },
  {
    id: 'unt-asy-vertical-zeros',
    name: 'Senkrechte Asymptoten an den Nullstellen des Zählers gesucht',
    wrongFormula: r`f(x) = \frac{x - 2}{x + 1}:\ x = 2`,
    why: {
      detailed: r`Eine senkrechte Asymptote liegt dort, wo der **Nenner** $0$ wird und sich der Faktor nicht wegkürzt (Pol): Dort wächst $\lvert f(x)\rvert$ über alle Grenzen. Wo der Zähler $0$ wird, ist $f(x) = 0$, eine Nullstelle.`,
      short: r`Senkrechte Asymptoten an den Polen (Nenner $0$).`,
    },
    card: CURVE_CARD.asymptoten,
  },
  // ---------------------------------------------------------------- Polynomdivision (Schritt 6b-1)
  {
    id: 'unt-div-sign',
    name: 'Beim Abziehen ein Vorzeichen falsch',
    wrongFormula: r`(x^{2} + 3x) - (x^{2} - 2x) = x`,
    why: {
      detailed: r`Beim Abziehen gilt das Minus vor der Klammer für **jedes** Glied des Produkts: $-(x^{2} - 2x) = -x^{2} + 2x$. Schreibe das Produkt in Klammern unter den Rest und ändere bei allen Gliedern das Vorzeichen, bevor du zusammenfasst.`,
      short: r`Minus vor der Klammer: jedes Vorzeichen umdrehen.`,
    },
    card: CURVE_CARD.division,
  },
  {
    id: 'unt-div-lead',
    name: 'Nur mit der höchsten Potenz des Nenners zurückmultipliziert',
    wrongFormula: r`(x^{2} + 3x) : (x - 2):\ x \cdot (x - 2) = x^{2}`,
    why: {
      detailed: r`Nach jedem Teilen multiplizierst du das neue Glied mit dem **ganzen** Nenner und ziehst das Ergebnis ab. Nur so bleibt die Gleichung $Z(x) = h(x) \cdot N(x) + R(x)$ richtig. Probe am Ende: $h \cdot N + R$ ausmultiplizieren muss den Zähler ergeben.`,
      short: r`Mit dem ganzen Nenner zurückmultiplizieren.`,
    },
    card: CURVE_CARD.division,
  },
  {
    id: 'unt-div-rest-sign',
    name: 'Das Minus vor dem Rest verloren',
    wrongFormula: r`x + 1 + \frac{-3}{x - 1} = x + 1 + \frac{3}{x - 1}`,
    why: {
      detailed: r`Der Rest kommt mit seinem Vorzeichen in den Bruch: $f(x) = h(x) + \frac{R(x)}{N(x)}$. Ist der Rest negativ, steht vor dem Bruch ein Minus. Gerade das Vorzeichen des Rests entscheidet später, ob die Kurve über oder unter der Asymptote liegt.`,
      short: r`Rest mit Vorzeichen übernehmen.`,
    },
    card: CURVE_CARD.division,
  },
  // ---------------------------------------------------------------- Annäherung (Schritt 6b-1)
  {
    id: 'unt-asy-side',
    name: 'Annäherung auf der falschen Seite der Asymptote',
    wrongFormula: r`f(x) = x + \frac{2}{x}:\ x \to +\infty \text{ von unten}`,
    why: {
      detailed: r`Der Abstand zur Asymptote ist der Rest $f(x) - h(x) = \frac{R(x)}{N(x)}$. Ist er positiv, liegt die Kurve **über** der Asymptote (Annäherung von oben), ist er negativ, darunter. Für große $\lvert x\rvert$ hat der Rest das Vorzeichen von Leitterm oben durch Leitterm unten; prüfe die Zahlen davor mit ihrem Vorzeichen.`,
      short: r`Rest positiv: von oben; Rest negativ: von unten.`,
    },
    card: CURVE_CARD.annaeherung,
  },
  {
    id: 'unt-asy-side-left',
    name: r`Für $x \to -\infty$ das Vorzeichen von $x$ nicht beachtet`,
    wrongFormula: r`\frac{2}{x}:\ x \to -\infty \text{ von oben}`,
    why: {
      detailed: r`Links ist $x$ negativ. Verhält sich der Rest wie $\frac{c}{x^{k}}$, wechselt sein Vorzeichen von rechts nach links nur bei **ungeradem** $k$: $\frac{2}{x}$ ist für $x \to -\infty$ negativ, $\frac{2}{x^{2}}$ bleibt positiv. Rechne die Seite links eigens aus, statt sie von rechts zu übernehmen oder einfach umzudrehen.`,
      short: r`Links: $x^{k}$ ist negativ bei ungeradem $k$, positiv bei geradem.`,
    },
    card: CURVE_CARD.annaeherung,
  },
  {
    id: 'unt-asy-side-from-f',
    name: 'Das Vorzeichen von $f$ statt des Rests genommen',
    wrongFormula: r`f(x) = x + 1 - \frac{1}{x}:\ x \to +\infty \text{ von oben, weil } f(x) > 0`,
    why: {
      detailed: r`Ob $f(x)$ positiv ist, sagt nur, ob die Kurve über der **$x$-Achse** liegt. Für die Seite der Asymptote zählt der **Abstand** zu ihr, also der Rest $f(x) - h(x) = \frac{R(x)}{N(x)}$ aus der Polynomdivision. Nur bei der Asymptote $y = 0$ ist das dasselbe.`,
      short: r`Seite der Asymptote aus dem Rest, nicht aus $f$.`,
    },
    card: CURVE_CARD.annaeherung,
  },
  // ---------------------------------------------------------------- Schnittpunkt mit der y-Achse (Schritt 6b-2)
  {
    id: 'unt-yint-lead',
    name: 'Den Quotienten der Leitkoeffizienten statt $f(0)$ genommen',
    wrongFormula: r`f(x) = \frac{2x^{2} - 8}{x^{2} + x - 2}:\ f(0) = 2`,
    why: {
      detailed: r`Auf der $y$-Achse ist $x = 0$. Setze $0$ in Zähler und Nenner ein: Alle Glieder mit $x$ fallen weg, es bleiben die **Zahlen ohne $x$**. Der Quotient der höchsten Potenzen sagt dagegen, was für $x \to \pm\infty$ passiert (waagrechte Asymptote), nicht bei $x = 0$.`,
      short: r`$y$-Achse: $x = 0$ einsetzen, nicht die höchsten Potenzen teilen.`,
    },
    card: CURVE_CARD.achse,
  },
  {
    id: 'unt-yint-sign',
    name: 'Beim Einsetzen von $x = 0$ ein Minuszeichen verloren',
    wrongFormula: r`f(x) = \frac{(x - 2)(x + 3)}{x + 1}:\ f(0) = 6`,
    why: {
      detailed: r`Setze $x = 0$ in **jeden** Faktor ein: $(0 - a) = -a$. Zähle dann die Minuszeichen in Zähler und Nenner (auch das vor dem Bruch): Ist ihre Anzahl ungerade, ist $f(0)$ negativ.`,
      short: r`$(0 - a) = -a$: Minuszeichen mitzählen.`,
    },
    card: CURVE_CARD.achse,
  },
  {
    id: 'unt-yint-numerator',
    name: 'Bei $x = 0$ nur den Zähler ausgerechnet',
    wrongFormula: r`f(x) = \frac{x^{2} - 4}{x^{2} + 2}:\ f(0) = -4`,
    why: {
      detailed: r`$f(0)$ ist der **ganze Bruch** an der Stelle $0$: Zähler **und** Nenner einsetzen, dann teilen. Wird der Nenner bei $x = 0$ selbst $0$, ist $f$ dort gar nicht definiert, und es gibt keinen Schnittpunkt mit der $y$-Achse.`,
      short: r`Zähler und Nenner einsetzen, dann teilen.`,
    },
    card: CURVE_CARD.achse,
  },
  {
    id: 'unt-yint-gap',
    name: 'Einen Schnittpunkt mit der $y$-Achse an einer Lücke angegeben',
    wrongFormula: r`f(x) = \frac{x(x - 1)}{x(x + 2)}:\ S_y\left(0 \mid -\frac{1}{2}\right)`,
    why: {
      detailed: r`Einen Schnittpunkt mit der $y$-Achse gibt es nur, wenn $0 \in D_f$ ist. Ist $x = 0$ eine hebbare Lücke, fehlt der Kurve genau dort ein Punkt: Sie hat ein **Loch** auf der $y$-Achse, keinen Schnittpunkt. Der Wert der gekürzten Form ist nur die Höhe dieses Lochs.`,
      short: r`Nur mit $0 \in D_f$ gibt es einen Schnittpunkt.`,
    },
    card: CURVE_CARD.achse,
  },
  // ---------------------------------------------------------------- Skizze (M13 Schritt 6b-3)
  {
    id: 'unt-sketch-sign',
    name: 'Die Kurve überall auf der falschen Seite der $x$-Achse',
    wrongFormula: r`\frac{x - 2}{x + 1}:\ \text{rechts unter der Achse}`,
    why: {
      detailed: r`Ganz rechts hat $f$ das Vorzeichen des **Leitterms** (höchste Potenz oben durch höchste Potenz unten, mit den Zahlen davor). In dieser Skizze liegt die Kurve in **jedem** Feld auf der anderen Seite der $x$-Achse, die Asymptote ist mit gespiegelt. Prüfe das Feld ganz rechts mit dem Leitterm oder durch Einsetzen einer großen Zahl.`,
      short: r`Ganz rechts: Vorzeichen des Leitterms.`,
    },
    card: CURVE_CARD.skizze,
  },
  {
    id: 'unt-sketch-zero-order',
    name: 'An den Nullstellen Berühren und Durchgehen verwechselt',
    wrongFormula: r`\frac{(x - 1)^{2}(x + 2)}{x^{2} + 1}:\ \text{bei } x = 1 \text{ durch}`,
    why: {
      detailed: r`An einer Nullstelle **ungerader** Ordnung (einfach, dreifach) wechselt $f$ das Vorzeichen: Die Kurve geht **durch** die $x$-Achse. Bei **gerader** Ordnung (doppelt) bleibt das Vorzeichen gleich: Die Kurve **berührt** die Achse nur und kehrt um. In dieser Skizze stimmt das an zwei Nullstellen nicht, und dazwischen liegt die Kurve auf der falschen Seite der Achse.`,
      short: r`Gerade Ordnung: berühren; ungerade: durchgehen.`,
    },
    card: CURVE_CARD.skizze,
  },
  {
    id: 'unt-sketch-pole-order',
    name: 'An den Polen die Richtung der Äste verwechselt',
    wrongFormula: r`\frac{x}{(x - 1)(x + 1)}:\ \text{bei } x = 1 \text{ beide oben}`,
    why: {
      detailed: r`An einem Pol **ungerader** Ordnung wechselt $f$ das Vorzeichen: Ein Ast geht nach oben weg, der andere nach unten. Bei **gerader** Ordnung gehen **beide** Äste in dieselbe Richtung. In dieser Skizze stimmt das an zwei Polen nicht, und dazwischen liegt die Kurve auf der falschen Seite der $x$-Achse.`,
      short: r`Gerade Ordnung: beide Äste gleich; ungerade: entgegengesetzt.`,
    },
    card: CURVE_CARD.skizze,
  },
  {
    id: 'unt-sketch-field',
    name: 'Zwischen Nullstelle und Pol auf der falschen Seite der $x$-Achse',
    wrongFormula: r`\frac{(x - 2)^{2}}{x + 1}:\ \text{zwischen } {-1} \text{ und } 2 \text{ unten}`,
    why: {
      detailed: r`Zwischen zwei Nachbarstellen hat $f$ ein festes Vorzeichen; welches, sagt das **Vorzeichenschema**. In dieser Skizze liegt die Kurve in einem Feld auf der falschen Seite der $x$-Achse. Dann stimmt an beiden Rändern die Art nicht: An der Nullstelle berührt sie, wo sie durchgehen müsste (oder umgekehrt), am Pol gehen die Äste in die falsche Richtung. Das Vorzeichen wechselt nur an Stellen **ungerader** Ordnung.`,
      short: r`Vorzeichen je Feld aus dem Schema; Wechsel nur bei ungerader Ordnung.`,
    },
    card: CURVE_CARD.skizze,
  },
  // ---------------------------------------------------------------- Tangenten: Ableitung (M13 Schritt 7a)
  {
    id: 'unt-tan-d-power-exp',
    name: 'Potenzregel: Hochzahl nicht verringert',
    wrongFormula: r`(x^{3})' = 3x^{3}`,
    why: {
      detailed: r`Bei $(x^{n})' = n\,x^{n - 1}$ kommt die Hochzahl als Faktor nach vorn **und** wird um $1$ kleiner. Hier ist sie stehen geblieben. Prüfe: Die Ableitung eines Polynoms hat einen Grad weniger als $f$.`,
      short: r`$(x^{n})' = n\,x^{n - 1}$: Hochzahl um $1$ kleiner.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-power-factor',
    name: 'Potenzregel: Hochzahl nicht als Faktor vorgezogen',
    wrongFormula: r`(2x^{3})' = 2x^{2}`,
    why: {
      detailed: r`Bei $(x^{n})' = n\,x^{n - 1}$ wird die Hochzahl kleiner **und** kommt als Faktor vor das $x$. Hier fehlt der Faktor $n$. Die Zahl, die schon davor steht, wird damit malgenommen.`,
      short: r`$(c\,x^{n})' = c \cdot n\,x^{n - 1}$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-const',
    name: 'Zahl ohne $x$ beim Ableiten stehen gelassen',
    wrongFormula: r`(x^{2} + 5)' = 2x + 5`,
    why: {
      detailed: r`Eine Zahl ohne $x$ ändert sich nicht, ihre Ableitung ist $0$. Sie verschiebt den Graphen nur nach oben oder unten, die Steigung bleibt gleich. Darum fällt sie beim Ableiten weg.`,
      short: r`Die Ableitung einer Zahl ist $0$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-product-half',
    name: 'Produktregel: nur einer der zwei Summanden',
    wrongFormula: r`\left(x^{2}\,e^{x}\right)' = 2x\,e^{x}`,
    why: {
      detailed: r`Die Produktregel hat **zwei** Summanden: $(u \cdot v)' = u' \cdot v + u \cdot v'$. Erst wird der eine Faktor abgeleitet und der andere bleibt stehen, dann umgekehrt. Hier fehlt einer der beiden Summanden.`,
      short: r`$(u \cdot v)' = u'v + uv'$: zwei Summanden.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-product-times',
    name: 'Produktregel: Ableitungen der Faktoren malgenommen',
    wrongFormula: r`\left(x^{2}\,e^{-x}\right)' = 2x \cdot \left(-e^{-x}\right)`,
    why: {
      detailed: r`Die Ableitung eines Produkts ist **nicht** das Produkt der Ableitungen. Richtig ist $(u \cdot v)' = u' \cdot v + u \cdot v'$: je einmal ein Faktor abgeleitet, der andere bleibt stehen, dann addieren.`,
      short: r`$(u \cdot v)' \ne u' \cdot v'$, sondern $u'v + uv'$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-chain',
    name: 'Innere Ableitung von $e^{kx}$ vergessen',
    wrongFormula: r`\left(e^{-x}\right)' = e^{-x}`,
    why: {
      detailed: r`Nach der Kettenregel ist $\left(e^{kx}\right)' = k\,e^{kx}$: Die innere Funktion $kx$ hat die Ableitung $k$, mit der malgenommen wird. Nur bei $e^{x}$ ist dieser Faktor $1$. Bei $e^{-x}$ kommt ein Minus dazu, bei $e^{2x}$ eine $2$.`,
      short: r`$\left(e^{kx}\right)' = k\,e^{kx}$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-exp-power',
    name: 'e-Funktion wie eine Potenz abgeleitet',
    wrongFormula: r`\left(e^{2x}\right)' = 2x\,e^{2x - 1}`,
    why: {
      detailed: r`Die Potenzregel gilt nur, wenn $x$ in der **Basis** steht, wie bei $x^{3}$. Bei $e^{kx}$ steht $x$ in der **Hochzahl**: Die e-Funktion bleibt beim Ableiten erhalten, dazu kommt die innere Ableitung: $\left(e^{kx}\right)' = k\,e^{kx}$.`,
      short: r`$\left(e^{kx}\right)' = k\,e^{kx}$, keine Potenzregel.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-quot-sign',
    name: 'Quotientenregel: Reihenfolge im Zähler vertauscht',
    wrongFormula: r`\left(\frac{u}{v}\right)' = \frac{u \cdot v' - u' \cdot v}{v^{2}}`,
    why: {
      detailed: r`Im Zähler der Quotientenregel steht **zuerst** die Ableitung des Zählers: $\frac{u' \cdot v - u \cdot v'}{v^{2}}$. Vertauscht man die beiden Glieder, hat die ganze Ableitung das falsche Vorzeichen, und Hoch- und Tiefpunkte tauschen später die Rollen.`,
      short: r`$\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$, $u'$ zuerst.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-quot-square',
    name: 'Quotientenregel: Nenner nicht quadriert',
    wrongFormula: r`\left(\frac{u}{v}\right)' = \frac{u' \cdot v - u \cdot v'}{v}`,
    why: {
      detailed: r`Bei der Quotientenregel steht im Nenner das **Quadrat** des alten Nenners: $v^{2}$. Lass es als Klammer hoch $2$ stehen, dann lässt sich später leicht kürzen.`,
      short: r`Im Nenner steht $v^{2}$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-quot-separate',
    name: 'Zähler und Nenner einzeln abgeleitet',
    wrongFormula: r`\left(\frac{x^{2} + 1}{x - 2}\right)' = \frac{2x}{1}`,
    why: {
      detailed: r`Einen Bruch leitet man nicht ab, indem man oben und unten einzeln ableitet. Steht $x$ im Nenner, braucht man die Quotientenregel: $\left(\frac{u}{v}\right)' = \frac{u' \cdot v - u \cdot v'}{v^{2}}$.`,
      short: r`Quotientenregel, nicht $\frac{u'}{v'}$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  {
    id: 'unt-tan-d-trig-sign',
    name: r`Ableitung von $\sin$ oder $\cos$ mit falschem Vorzeichen`,
    wrongFormula: r`(\cos x)' = \sin x`,
    why: {
      detailed: r`Es gilt $(\sin x)' = \cos x$, aber $(\cos x)' = -\sin x$, mit **Minus**. Merkhilfe: $\sin$, $\cos$, $-\sin$, $-\cos$, $\sin$ … ist die Reihe der Ableitungen.`,
      short: r`$(\cos x)' = -\sin x$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  // ---------------------------------------------------------------- Tangente an einer Stelle (M13 Schritt 7a)
  {
    id: 'unt-tan-swap',
    name: 'Funktionswert und Steigung vertauscht',
    wrongFormula: r`t(x) = f(x_0)\,(x - x_0) + f'(x_0)`,
    why: {
      detailed: r`Der Berührpunkt hat die Höhe $f(x_0)$, die Tangente hat die Steigung $m = f'(x_0)$: Die Höhe kommt aus $f$, die Steigung aus der **Ableitung**. Hier sind die beiden vertauscht. Tangente: $t(x) = f'(x_0)\,(x - x_0) + f(x_0)$.`,
      short: r`Höhe $f(x_0)$, Steigung $f'(x_0)$.`,
    },
    card: CURVE_CARD.tangente,
  },
  {
    id: 'unt-tan-y-minus',
    name: 'Mit dem falschen Vorzeichen der Stelle eingesetzt',
    wrongFormula: r`x_0 = 2:\ f(-2) \text{ statt } f(2)`,
    why: {
      detailed: r`Setze die Stelle genau so ein, wie sie dasteht, und setze sie in Klammern, wenn sie negativ ist: $(-2)^{2} = 4$, aber $(-2)^{3} = -8$. Hier ist mit dem Gegenteil der Stelle gerechnet.`,
      short: r`Stelle mit Vorzeichen in Klammern einsetzen.`,
    },
    card: CURVE_CARD.tangente,
  },
  {
    id: 'unt-tan-e0',
    name: '$e^{0}$ falsch ausgerechnet',
    wrongFormula: r`e^{0} = 0`,
    why: {
      detailed: r`Jede Zahl hoch $0$ ist $1$, also auch $e^{0} = 1$ (nicht $0$ und nicht $e$). An der Stelle $x_0 = 0$ wird jedes $e^{kx}$ zu $1$.`,
      short: r`$e^{0} = 1$.`,
    },
    card: CURVE_CARD.tangente,
  },
  {
    id: 'unt-tan-power-times',
    name: 'Potenz als Produkt ausgerechnet',
    wrongFormula: r`2^{3} = 2 \cdot 3`,
    why: {
      detailed: r`$x^{n}$ heißt $n$-mal $x$ **malnehmen**: $2^{3} = 2 \cdot 2 \cdot 2$, nicht $2 \cdot 3$. Rechne jede Potenz einzeln aus, bevor du mit der Zahl davor malnimmst.`,
      short: r`$2^{3} = 2 \cdot 2 \cdot 2$.`,
    },
    card: CURVE_CARD.tangente,
  },
  {
    id: 'unt-tan-eq-sign',
    name: 'In der Tangentengleichung $(x + x_0)$ statt $(x - x_0)$',
    wrongFormula: r`x_0 = 2:\ t(x) = m\,(x + 2) + f(2)`,
    why: {
      detailed: r`Die Tangente geht durch den Berührpunkt $B\left(x_0 \mid f(x_0)\right)$: $t(x) = m\,(x - x_0) + f(x_0)$. Mit $x = x_0$ wird die Klammer $0$ und $t(x_0) = f(x_0)$. Mit $(x + x_0)$ geht die Gerade nicht durch $B$. Probe: Setze $x_0$ in deine Tangente ein.`,
      short: r`$t(x) = m\,(x - x_0) + f(x_0)$, Probe bei $x_0$.`,
    },
    card: CURVE_CARD.tangente,
  },
  {
    id: 'unt-tan-eq-intercept',
    name: 'Funktionswert als Achsenabschnitt genommen',
    wrongFormula: r`t(x) = m\,x + f(x_0)`,
    why: {
      detailed: r`In $t(x) = m\,x + b$ ist $b$ die Höhe bei $x = 0$, nicht beim Berührpunkt. Die Höhe $f(x_0)$ gehört zur Stelle $x_0$: $t(x) = m\,(x - x_0) + f(x_0)$, also $b = f(x_0) - m \cdot x_0$. Nur bei $x_0 = 0$ ist $b = f(x_0)$.`,
      short: r`$b = f(x_0) - m \cdot x_0$.`,
    },
    card: CURVE_CARD.tangente,
  },
  {
    id: 'unt-tan-eq-normal',
    name: 'Normale statt Tangente',
    wrongFormula: r`t(x) = -\frac{1}{m}\,(x - x_0) + f(x_0)`,
    why: {
      detailed: r`Mit der Steigung $-\frac{1}{m}$ steht die Gerade **senkrecht** auf der Tangente, das ist die Normale. Die Tangente hat dieselbe Steigung wie der Graph: $m = f'(x_0)$.`,
      short: r`Tangente: Steigung $f'(x_0)$; Normale: $-\frac{1}{f'(x_0)}$.`,
    },
    card: CURVE_CARD.tangente,
  },
  // ---------------------------------------------------------------- Waagrechte Tangenten (M13 Schritt 7a)
  {
    id: 'unt-tan-lin-divide',
    name: 'Beim Auflösen nicht durch die Zahl vor $x$ geteilt',
    wrongFormula: r`4x - 8 = 0 \;\Rightarrow\; x = 8`,
    why: {
      detailed: r`Bei $c\,x + b = 0$ bringst du erst $b$ auf die andere Seite und teilst dann durch die Zahl $c$ vor dem $x$: $x = -\frac{b}{c}$. Hier fehlt das Teilen. Probe: Setze deine Stelle in $f'$ ein, es muss $0$ herauskommen.`,
      short: r`$c\,x + b = 0 \;\Rightarrow\; x = -\frac{b}{c}$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-den-root',
    name: 'Nullstelle des Nenners als Stelle mit $f\'(x) = 0$',
    wrongFormula: r`f'(x) = \frac{x^{2} - 4x}{(x - 2)^{2}}:\ x = 2`,
    why: {
      detailed: r`Ein Bruch ist $0$, wenn sein **Zähler** $0$ ist. Wo der Nenner $0$ wird, ist der Bruch gar nicht definiert (oft liegt dort ein Pol von $f$, bei $\ln x$ gehört die Stelle nicht zu $D_f$), dort gibt es keine Tangente. Die Nullstellen des Nenners gehören nie dazu.`,
      short: r`Nur der Zähler von $f'$ wird $0$ gesetzt.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-root-missing',
    name: 'Eine Lösung der Gleichung vergessen',
    wrongFormula: r`x^{2} - 2x - 3 = 0:\ x = 3`,
    why: {
      detailed: r`Zerlege ganz in Faktoren (etwa $f'(x)$ bei $f'(x) = 0$): Jeder Linearfaktor gibt eine eigene Lösung. Eine quadratische Gleichung hat meist **zwei** Lösungen: In $x = -\frac{p}{2} \pm \sqrt{\left(\frac{p}{2}\right)^{2} - q}$ gehören beide Vorzeichen vor der Wurzel dazu, ebenso bei $(x - r)^{2} = s^{2}$ beide Wurzeln $\pm s$. Prüfe am Grad: Eine Gleichung vom Grad $n$ hat bis zu $n$ Lösungen.`,
      short: r`Alle Faktoren, bei der $pq$-Formel und beim Wurzelziehen $\pm$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-exp-zero',
    name: '$e^{kx} = 0$ als Lösung genommen',
    wrongFormula: r`(x - 1)\,e^{x} = 0:\ x = 1 \text{ oder } x = 0`,
    why: {
      detailed: r`$e^{kx}$ ist **immer positiv**, nie $0$. Ein Produkt mit $e^{kx}$ ist also nur $0$, wenn der andere Faktor $0$ ist. $x = 0$ ergibt $e^{0} = 1$, nicht $0$.`,
      short: r`$e^{kx} > 0$, nie $0$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-ln-one',
    name: r`$\ln 1 = 1$ gerechnet`,
    wrongFormula: r`e^{2x} = 1 \;\Rightarrow\; 2x = 1`,
    why: {
      detailed: r`$\ln c$ ist die Hochzahl, mit der $e$ die Zahl $c$ ergibt: $e^{\ln c} = c$. Darum ist $\ln e = 1$; für $\ln 1$ frag dich, welche Hochzahl aus $e$ die Zahl $1$ macht.`,
      short: r`$\ln 1$: Welche Hochzahl macht aus $e$ die $1$?`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-exp-none',
    name: '„$e^{kx}$ wird nie $1$“ statt „nie $0$“',
    wrongFormula: r`e^{2x} - 1 = 0:\ \text{keine Lösung}`,
    why: {
      detailed: r`$e^{kx}$ wird nie $0$, nimmt aber jede positive Zahl an, auch die $1$. Bringe die Zahl auf die andere Seite und logarithmiere beide Seiten: $e^{u} = c \;\Leftrightarrow\; u = \ln c$ für $c > 0$.`,
      short: r`$e^{kx} = c$ hat für $c > 0$ eine Lösung.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-period',
    name: 'Nur eine Lösung der Tangens-Gleichung',
    wrongFormula: r`\tan x = 1:\ x = \frac{\pi}{4}`,
    why: {
      detailed: r`Der Tangens ist **periodisch** mit der Periode $\pi$: Mit $x$ ist auch $x + \pi$, $x + 2\pi$, … eine Lösung, ebenso $x - \pi$. Eine Funktion wie $e^{x}\sin x$ hat darum unendlich viele waagrechte Tangenten: $x_n = x_0 + n\pi$ mit $n \in \mathbb{Z}$.`,
      short: r`$\tan$ hat die Periode $\pi$: $+\,n\pi$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-period-2pi',
    name: r`Tangens mit der Periode $2\pi$`,
    wrongFormula: r`\tan x = 1:\ x = \frac{\pi}{4} + 2n\pi`,
    why: {
      detailed: r`Sinus und Kosinus haben die Periode $2\pi$, der Tangens aber $\pi$: $\tan(x + \pi) = \frac{-\sin x}{-\cos x} = \tan x$. Mit $+\,2n\pi$ fehlt jede zweite Lösung.`,
      short: r`$\tan$: Periode $\pi$, nicht $2\pi$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-tan-sign',
    name: 'Beim Umformen zum Tangens das Vorzeichen verloren',
    wrongFormula: r`\sin x + 2\cos x = 0 \;\Rightarrow\; \tan x = 2`,
    why: {
      detailed: r`Bringe ein Glied auf die andere Seite, bevor du teilst: Aus $\sin x + 2\cos x = 0$ wird $\sin x = -2\cos x$, geteilt durch $\cos x$: $\tan x = -2$. Das Vorzeichen wechselt beim Herüberbringen.`,
      short: r`Erst herüberbringen (Vorzeichen!), dann durch $\cos x$ teilen.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-art-swapped',
    name: 'Hochpunkt und Tiefpunkt vertauscht',
    wrongFormula: r`f' \colon + \to -:\ \text{Tiefpunkt}`,
    why: {
      detailed: r`Wechselt $f'$ von $+$ nach $-$, steigt $f$ erst und fällt dann: ein **Hochpunkt**. Von $-$ nach $+$: erst fallen, dann steigen, ein **Tiefpunkt**. Prüfe das Vorzeichen von $f'$ an je einer Stelle links und rechts.`,
      short: r`$+ \to -$: Hochpunkt, $- \to +$: Tiefpunkt.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-art-saddle',
    name: 'Sattelpunkt für ein Extremum gehalten',
    wrongFormula: r`f'(x) = 4x^{2}(x - 3):\ x = 0 \text{ Extremum}`,
    why: {
      detailed: r`$f'(x_0) = 0$ heißt nur: Die Tangente ist waagrecht. Ein Extremum gibt es erst, wenn $f'$ dort das **Vorzeichen wechselt**. An einer doppelten Nullstelle von $f'$ (Faktor zum Quadrat) wechselt es nicht: Der Graph steigt (oder fällt) weiter, das ist ein **Sattelpunkt**.`,
      short: r`Doppelte Nullstelle von $f'$: kein Vorzeichenwechsel, Sattelpunkt.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-art-none',
    name: 'Extremum übersehen',
    wrongFormula: r`f' \colon - \to +:\ \text{kein Extremum}`,
    why: {
      detailed: r`Wechselt $f'$ an der Stelle das Vorzeichen, ändert $f$ dort die Richtung: Es gibt ein Extremum. Kein Extremum (Sattelpunkt) ist es nur, wenn das Vorzeichen von $f'$ links und rechts **gleich** ist, etwa an einer doppelten Nullstelle von $f'$.`,
      short: r`Vorzeichenwechsel von $f'$: Extremum.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-art-f2',
    name: 'Aus $f\'\'(x_0) = 0$ auf „kein Extremum“ geschlossen',
    wrongFormula: r`f(x) = x^{4}:\ f''(0) = 0 \;\Rightarrow\; \text{kein Extremum}`,
    why: {
      detailed: r`Der Test mit $f''$ entscheidet nur, wenn $f''(x_0) \ne 0$ ist. Bei $f''(x_0) = 0$ sagt er **nichts**: Es kann ein Extremum sein oder ein Sattelpunkt. Dann hilft das Vorzeichen von $f'$ links und rechts der Stelle. Bei einer dreifachen Nullstelle von $f'$ wechselt es.`,
      short: r`$f''(x_0) = 0$: Vorzeichenwechsel von $f'$ prüfen.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-art-same',
    name: 'Alle Stellen derselben Art',
    wrongFormula: r`x_n = \frac{\pi}{4} + n\pi:\ \text{alles Hochpunkte}`,
    why: {
      detailed: r`Zwischen zwei Hochpunkten muss der Graph fallen und wieder steigen, also liegt dazwischen ein Tiefpunkt. Bei $x_n = x_0 + n\pi$ wechseln sich Hoch- und Tiefpunkte ab: Die Art wiederholt sich erst nach $2\pi$.`,
      short: r`Hoch- und Tiefpunkte wechseln sich ab.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-h-vertical',
    name: 'Senkrechte Gerade $x = x_0$ statt waagrechter Tangente',
    wrongFormula: r`\text{waagrechte Tangente bei } x_0 = 1:\ x = 1`,
    why: {
      detailed: r`Eine Gleichung $x = 1$ beschreibt eine **senkrechte** Gerade. Eine waagrechte Gerade hat überall dieselbe Höhe: $y = c$. Die Höhe ist der Funktionswert an der Stelle: $y = f(x_0)$.`,
      short: r`Waagrecht: $y = f(x_0)$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  {
    id: 'unt-tan-h-zero',
    name: 'Steigung $0$ mit der Höhe $0$ verwechselt',
    wrongFormula: r`f'(x_0) = 0 \;\Rightarrow\; t(x) = 0`,
    why: {
      detailed: r`$f'(x_0) = 0$ ist die **Steigung** der Tangente, nicht ihre Höhe. Die Tangente $t(x) = 0 \cdot (x - x_0) + f(x_0)$ liegt auf der Höhe $f(x_0)$. Nur wenn auch $f(x_0) = 0$ ist, ist sie die $x$-Achse.`,
      short: r`Höhe der Tangente: $f(x_0)$.`,
    },
    card: CURVE_CARD.waagrecht,
  },
  // ---------------------------------------------------------------- Tangente durch einen Punkt, Parameter, Punktprobe (M13 Schritt 7b)
  {
    id: 'unt-tan-point-p',
    name: 'Den Punkt $P$ für den Berührpunkt gehalten',
    wrongFormula: r`P(1 \mid -3):\ t(x) = f'(1)\,(x - 1) + f(1)`,
    why: {
      detailed: r`$P$ liegt **nicht** auf dem Graphen, also berührt keine Tangente den Graphen in $P$. Die Tangente an der Stelle $x_P$ geht durch $\left(x_P \mid f(x_P)\right)$, nicht durch $P$. Gesucht ist die unbekannte Berührstelle $x_0$: Schreibe die Tangente an der Stelle $x_0$ auf und setze $P$ ein, $y_P = f'(x_0)\,(x_P - x_0) + f(x_0)$.`,
      short: r`Berührstelle $x_0$ unbekannt, $P$ einsetzen.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-point-graph',
    name: 'Punkt in $f$ statt in die Tangente eingesetzt',
    wrongFormula: r`Q(3 \mid 5):\ f(3) = 5`,
    why: {
      detailed: r`Ob ein Punkt auf der **Tangente** liegt, prüfst du mit der Tangente: $t(x_Q) = y_Q$. Mit $f(x_Q) = y_Q$ prüfst du, ob er auf dem **Graphen** liegt; das ist eine andere Frage, denn die Tangente verlässt den Graphen neben dem Berührpunkt. Setze den Punkt in $t(x) = f'(x_0)\,(x - x_0) + f(x_0)$ ein.`,
      short: r`Auf der Tangente: $t(x_Q) = y_Q$, nicht $f(x_Q) = y_Q$.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-no-prime',
    name: 'Tangentenformel ohne Ableitungsstrich',
    wrongFormula: r`t(x) = f(x_0)\,(x - x_0) + f(x_0)`,
    why: {
      detailed: r`Vor der Klammer steht die **Steigung** der Tangente, und die ist $f'(x_0)$, nicht $f(x_0)$. Der Strich macht den Unterschied: $t(x) = f'(x_0)\,(x - x_0) + f(x_0)$. Nur der zweite Summand ist die Höhe $f(x_0)$.`,
      short: r`$t(x) = f'(x_0)\,(x - x_0) + f(x_0)$: vorn mit Strich.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-param-solve',
    name: 'Beim Auflösen nach $a$ das Vorzeichen nicht gewechselt',
    wrongFormula: r`5 = 3a + 2 \;\Rightarrow\; 3a = 5 + 2`,
    why: {
      detailed: r`Bringst du eine Zahl auf die andere Seite, ändert sie ihr Vorzeichen: Aus $y = H\,a + G$ wird $H\,a = y - G$, dann durch $H$ teilen: $a = \frac{y - G}{H}$. Probe: Setze dein $a$ wieder ein.`,
      short: r`$y = H\,a + G \;\Rightarrow\; a = \frac{y - G}{H}$.`,
    },
    card: CURVE_CARD.tanParameter,
  },
  {
    id: 'unt-tan-param-lost',
    name: 'Den Parameter beim Ableiten verloren',
    wrongFormula: r`\left(a\,x^{2}\right)' = 2x`,
    why: {
      detailed: r`Der Parameter $a$ ist eine feste Zahl. Steht er als Faktor vor einem Glied mit $x$, bleibt er beim Ableiten stehen wie jede andere Zahl: $\left(a\,x^{n}\right)' = a \cdot n\,x^{n - 1}$. Wegfallen darf er nur, wenn er allein steht (ohne $x$).`,
      short: r`$\left(a\,x^{n}\right)' = a \cdot n\,x^{n - 1}$.`,
    },
    card: CURVE_CARD.tanAbleiten,
  },
  // ---------------------------------------------------------------- Nachtrag Tangenten (aus der GitHub-Fassung von M13 Schritt 7b, 17.12.2026)
  {
    id: 'unt-tan-p-order',
    name: 'Beim Einsetzen von $P$ die Klammer vertauscht',
    wrongFormula: r`y_P = f'(x_0)\,(x_0 - x_P) + f(x_0)`,
    why: {
      detailed: r`Die Tangente an der Berührstelle $x_0$ ist $t(x) = f'(x_0)\,(x - x_0) + f(x_0)$: In der Klammer steht **$x$ minus Berührstelle**. Setzt du $P$ ein, wird $x$ zu $x_P$: $(x_P - x_0)$. Vertauscht ändert die Klammer ihr Vorzeichen, die Gerade geht dann nicht mehr durch $P$.`,
      short: r`$t(x_P) = f'(x_0)\,(x_P - x_0) + f(x_0)$.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-p-xy',
    name: 'Koordinaten von $P$ vertauscht',
    wrongFormula: r`P(2 \mid 5):\ 2 = f'(x_0)\,(5 - x_0) + f(x_0)`,
    why: {
      detailed: r`In $P(x_P \mid y_P)$ steht zuerst die $x$-Koordinate, dann die $y$-Koordinate. $x_P$ kommt für $x$ in die Tangente, $y_P$ ist das, was herauskommen soll: $y_P = t(x_P)$.`,
      short: r`$P(x_P \mid y_P)$: erst $x$, dann $y$.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-p-one',
    name: 'Nur eine Tangente durch $P$ angegeben',
    wrongFormula: r`x_0 = -1 \text{ und } x_0 = 3:\ \text{nur } t(x) \text{ an der Stelle } 3`,
    why: {
      detailed: r`Die Gleichung für die Berührstelle hat oft **mehrere Lösungen**: Von einem Punkt außerhalb gehen meist zwei Tangenten an den Graphen. Jede Lösung $x_0$ gehört zu einer eigenen Tangente; gefragt sind alle.`,
      short: r`Jede Lösung $x_0$ gibt eine Tangente.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-p-slope',
    name: 'Steigung an der Stelle von $P$ genommen',
    wrongFormula: r`t(x) = f'(x_P)\,(x - x_P) + y_P`,
    why: {
      detailed: r`$f'(x_P)$ ist die Steigung des Graphen bei $x_P$, aber dort berührt keine der gesuchten Tangenten: $P$ liegt nicht auf dem Graphen. Die Steigung einer Tangente ist $f'(x_0)$ an **ihrer Berührstelle** $x_0$. Erst $x_0$ bestimmen, dann $t(x) = f'(x_0)\,(x - x_0) + f(x_0)$.`,
      short: r`Steigung $f'(x_0)$ an der Berührstelle, nicht bei $x_P$.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-q-only-b',
    name: 'Gedacht, nur der Berührpunkt liege auf der Tangente',
    wrongFormula: r`Q \ne B \;\Rightarrow\; Q \text{ nicht auf } t`,
    why: {
      detailed: r`Die Tangente ist eine ganze **Gerade**, nicht nur der Berührpunkt. Auf ihr liegen unendlich viele Punkte; $B$ ist nur der, den sie mit dem Graphen gemeinsam hat. Ob $Q$ dazugehört, entscheidet die Punktprobe $t(x_Q) = y_Q$.`,
      short: r`Auf der Tangente liegen unendlich viele Punkte.`,
    },
    card: CURVE_CARD.tanDurch,
  },
  {
    id: 'unt-tan-a-wrt',
    name: 'Nach $a$ statt nach $x$ abgeleitet',
    wrongFormula: r`f(x) = a\,x^{2} + 1 \;\Rightarrow\; f'(x) = x^{2}`,
    why: {
      detailed: r`Die Steigung des Graphen ist die Ableitung nach **$x$**. Der Parameter $a$ ist dabei eine feste Zahl wie $2$ oder $-3$. Abgeleitet wird also so, als stünde dort eine Zahl: $(a\,x^{2})' = 2a\,x$.`,
      short: r`Nach $x$ ableiten, $a$ ist eine Zahl.`,
    },
    card: CURVE_CARD.tanParameter,
  },
  // ---------------------------------------------------------------- Parallele Tangenten (M13 Schritt 7b)
  {
    id: 'unt-tan-parallel-fg',
    name: r`$f(x) = g(x)$ statt $f'(x) = g'(x)$`,
    wrongFormula: r`\text{parallele Tangenten: } f(x) = g(x)`,
    why: {
      detailed: r`Mit $f(x) = g(x)$ findest du die Stellen, an denen sich die Graphen **schneiden**. Parallel sind Tangenten, wenn sie dieselbe **Steigung** haben, und die Steigung ist die Ableitung: Löse $f'(x) = g'(x)$ (bei einer Geraden: $f'(x) =$ ihre Steigung).`,
      short: r`Parallel: gleiche Steigung, $f'(x) = g'(x)$.`,
    },
    card: CURVE_CARD.tanParallel,
  },
  {
    id: 'unt-tan-parallel-height',
    name: 'Beide Tangenten mit derselben Höhe',
    wrongFormula: r`t_g(x) = m\,(x - x_1) + f(x_1)`,
    why: {
      detailed: r`Parallele Tangenten haben dieselbe Steigung, aber jede berührt **ihren eigenen** Graphen: $t_f$ geht durch $\left(x_1 \mid f(x_1)\right)$, $t_g$ durch $\left(x_1 \mid g(x_1)\right)$. Mit derselben Höhe wären beide dieselbe Gerade. Auch die Gerade $g$ selbst ist keine Tangente an $f$.`,
      short: r`Gleiche Steigung, eigene Höhe: $f(x_1)$ bzw. $g(x_1)$.`,
    },
    card: CURVE_CARD.tanParallel,
  },
  {
    id: 'unt-tan-par-zero',
    name: 'Parallele Tangenten mit waagrechten verwechselt',
    wrongFormula: r`f'(x) - g'(x) = 0 \;\Rightarrow\; m = 0`,
    why: {
      detailed: r`$f'(x) - g'(x) = 0$ heißt nur, dass beide Steigungen **gleich** sind, nicht dass sie $0$ sind. Die gemeinsame Steigung bekommst du, wenn du die Stelle in $f'$ (oder $g'$) einsetzt. Waagrecht wären die Tangenten nur, wenn dabei $0$ herauskäme.`,
      short: r`Gleiche Steigung: $m = f'(x_1) = g'(x_1)$.`,
    },
    card: CURVE_CARD.tanParallel,
  },
  {
    id: 'unt-tan-par-only-f',
    name: r`$f'(x) = 0$ gelöst statt $f'(x) = g'(x)$`,
    wrongFormula: r`\text{parallele Tangenten: } f'(x) = 0`,
    why: {
      detailed: r`Gesucht sind Stellen, an denen beide Graphen **dieselbe** Steigung haben: $f'(x) = g'(x)$. $f'(x) = 0$ sucht dagegen waagrechte Tangenten an $f$ und lässt $g$ ganz weg.`,
      short: r`Parallel: $f'(x) = g'(x)$.`,
    },
    card: CURVE_CARD.tanParallel,
  },
  {
    id: 'unt-tan-par-missing',
    name: r`Eine Lösung von $f'(x) = g'(x)$ vergessen`,
    wrongFormula: r`f'(x) - g'(x) = 3(x + 1)(x - 2) = 0 \;\Rightarrow\; \text{nur } x = 2`,
    why: {
      detailed: r`Bring alles auf eine Seite und zerlege $f'(x) - g'(x)$ ganz in Faktoren: Jeder Faktor, der $0$ werden kann, gibt eine eigene Stelle mit parallelen Tangenten. Bei $(x - r)^{2} = s^{2}$ gehören beide Wurzeln $\pm s$ dazu. Prüfe am Grad, wie viele Lösungen es höchstens geben kann.`,
      short: r`Jeder Faktor von $f' - g'$ gibt eine Stelle.`,
    },
    card: CURVE_CARD.tanParallel,
  },
  {
    id: 'unt-tan-par-divide',
    name: r`Beim Auflösen von $f'(x) = g'(x)$ nicht durch die Zahl vor $x$ geteilt`,
    wrongFormula: r`4x - 8 = 0 \;\Rightarrow\; x = 8`,
    why: {
      detailed: r`Bei $c\,x + b = 0$ bringst du erst $b$ auf die andere Seite und teilst dann durch die Zahl $c$ vor dem $x$: $x = -\frac{b}{c}$. Hier fehlt das Teilen. Probe: Setze deine Stelle in $f'$ und in $g'$ ein, beide müssen dasselbe ergeben.`,
      short: r`$c\,x + b = 0 \;\Rightarrow\; x = -\frac{b}{c}$.`,
    },
    card: CURVE_CARD.tanParallel,
  },
  // ---------------------------------------------------------------- Kurvendiskussion mit e und ln (M13 Schritt 8a-1)
  {
    id: 'unt-disk-dom-ln-zero',
    name: r`Für $\ln x$ nur $x \ne 0$ statt $x > 0$ gefordert`,
    wrongFormula: r`\frac{\ln x}{x}:\ D_f = \mathbb{R} \setminus \left\{0\right\}`,
    why: {
      detailed: r`$\ln x$ gibt es nur für **positive** Zahlen: $\ln x$ ist die Hochzahl, mit der $e$ die Zahl $x$ ergibt, und $e$ hoch etwas ist immer positiv. Negative Zahlen fallen also genauso weg wie die $0$.`,
      short: r`$\ln x$ nur für $x > 0$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-dom-ln-closed',
    name: 'Die $0$ mit in $D_f$ genommen',
    wrongFormula: r`x\ln x:\ D_f = \left[0, \infty\right[`,
    why: {
      detailed: r`Auch wenn ein anderer Teil wie $x$ oder $\sqrt{x}$ bei $0$ ginge: $\ln 0$ gibt es nicht, denn $e$ hoch etwas wird nie $0$. Darum ist das Intervall links offen.`,
      short: r`$\ln 0$ gibt es nicht: links offen.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-dom-ln-positive',
    name: r`$\ln x > 0$ statt $x > 0$ gefordert`,
    wrongFormula: r`\ln x:\ D_f = \left]1, \infty\right[`,
    why: {
      detailed: r`Die Bedingung gilt für die Zahl **im** Logarithmus: $x > 0$. Der Wert $\ln x$ selbst darf negativ sein, zum Beispiel ist $\ln \frac{1}{e} = -1$. Nur wenn $\ln x$ im Nenner steht, muss zusätzlich $\ln x \ne 0$ sein.`,
      short: r`Bedingung $x > 0$; $\ln x$ selbst darf negativ sein.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-dom-ln-den',
    name: r`Nenner $\ln x$: die Stelle mit $\ln x = 0$ vergessen`,
    wrongFormula: r`\frac{x}{\ln x}:\ D_f = \left]0, \infty\right[`,
    why: {
      detailed: r`Steht $\ln x$ im **Nenner**, darf es nicht $0$ werden. Frag dich, für welches $x$ der Logarithmus $0$ ist (welche Zahl ergibt $e^{0}$?). Diese Stelle fehlt zusätzlich zu allen $x \le 0$.`,
      short: r`Nenner $\ln x \ne 0$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-dom-exp-like-ln',
    name: 'e-Funktion nur für $x > 0$ genommen',
    wrongFormula: r`(x + 2)\,e^{-x}:\ D_f = \left]0, \infty\right[`,
    why: {
      detailed: r`Die Bedingung $x > 0$ gehört zu $\ln x$, nicht zu $e^{x}$. $e$ hoch eine Zahl lässt sich für **jede** Zahl ausrechnen, auch für negative: $e^{-3} = \frac{1}{e^{3}}$. Ausgeschlossen ist nur, wo ein Nenner $0$ wird.`,
      short: r`$e^{x}$ geht für jede Zahl $x$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-dom-exp-zero',
    name: r`$x = 0$ wegen $e^{-x} = \frac{1}{e^{x}}$ ausgeschlossen`,
    wrongFormula: r`x\,e^{-x} = \frac{x}{e^{x}}:\ D_f = \mathbb{R} \setminus \left\{0\right\}`,
    why: {
      detailed: r`Auch als Bruch geschrieben ist der Nenner $e^{x}$ nie $0$, an der Stelle $0$ ist er $e^{0} = 1$. Ausgeschlossen werden nur Stellen, an denen ein Nenner wirklich $0$ wird.`,
      short: r`$e^{x} \ne 0$, auch bei $x = 0$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-dom-zero',
    name: 'Eine Nullstelle aus $D_f$ genommen',
    wrongFormula: r`(x - 2)\,e^{x}:\ D_f = \mathbb{R} \setminus \left\{2\right\}`,
    why: {
      detailed: r`Wo $f$ den Wert $0$ hat, ist $f$ definiert: Das ist eine **Nullstelle**, keine Lücke. Ausgeschlossen sind nur Stellen, an denen sich $f$ nicht ausrechnen lässt (Nenner $0$, Logarithmus einer Zahl $\le 0$).`,
      short: r`Nullstellen gehören zu $D_f$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-no-zero',
    name: r`Wegen $e^{kx} \ne 0$ alle Nullstellen verworfen`,
    wrongFormula: r`(x - 2)\,e^{x} = 0:\ \text{keine Lösung}`,
    why: {
      detailed: r`$e^{kx}$ ist nie $0$, der **andere** Faktor kann es aber sein. Ein Produkt ist $0$, wenn einer seiner Faktoren $0$ ist: Setze den Faktor vor $e^{kx}$ gleich $0$.`,
      short: r`Den Faktor vor $e^{kx}$ gleich $0$ setzen.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-zero-outside',
    name: 'Eine Stelle außerhalb von $D_f$ mitgenommen',
    wrongFormula: r`x\,(\ln x - 1) = 0:\ x = 0 \text{ oder } x = e`,
    why: {
      detailed: r`Der Faktor $x$ (ebenso $\sqrt{x}$ oder $x^{2}$) wäre bei $x = 0$ null, aber dort ist $\ln x$ gar nicht definiert. Nullstellen und Stellen mit $f'(x) = 0$ müssen in $D_f$ liegen.`,
      short: r`Nur Stellen aus $D_f$ zählen.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-ln-solve',
    name: r`$\ln x = c$ mit $x = c$ gelöst`,
    wrongFormula: r`\ln x = 2 \;\Rightarrow\; x = 2`,
    why: {
      detailed: r`$\ln x = c$ heißt: $e$ hoch $c$ ergibt $x$. Wende auf beide Seiten die e-Funktion an, dann steht $x$ allein da. Prüfe mit $\ln\left(e^{c}\right) = c$.`,
      short: r`$\ln x = c \;\Leftrightarrow\; x = e^{c}$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-ln-sign',
    name: r`Beim Auflösen nach $\ln x$ das Vorzeichen verloren`,
    wrongFormula: r`\ln x + 1 = 0 \;\Rightarrow\; x = e`,
    why: {
      detailed: r`Bringe die Zahl zuerst auf die andere Seite, dabei wechselt sie das Vorzeichen: Aus $\ln x + c = 0$ wird $\ln x = -c$. Erst dann wendest du die e-Funktion an. Prüfe durch Einsetzen: $\ln\left(e^{m}\right) = m$.`,
      short: r`$\ln x + c = 0 \;\Leftrightarrow\; \ln x = -c$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-exp-exponent',
    name: 'Nullstellen der Hochzahl genommen',
    wrongFormula: r`e^{x^{2} - 4x} = 0:\ x = 0 \text{ oder } x = 4`,
    why: {
      detailed: r`Ist die Hochzahl $0$, so ist $e^{0} = 1$, nicht $0$. $e$ hoch eine Zahl ist **immer** positiv, egal was in der Hochzahl steht. Bei einem Produkt mit $e^{\ldots}$ zählt nur der andere Faktor.`,
      short: r`$e^{u} > 0$ für jedes $u$.`,
    },
    card: CURVE_CARD.diskBereich,
  },
  {
    id: 'unt-disk-d-inner',
    name: 'Innere Ableitung vergessen',
    wrongFormula: r`\left(e^{x^{2} - 4x}\right)' = e^{x^{2} - 4x}`,
    why: {
      detailed: r`Kettenregel: äußere Ableitung **mal** innere Ableitung. Bei $e^{u(x)}$ bleibt die e-Funktion stehen und wird mit $u'(x)$ malgenommen. Bei $(\ln x)^{2}$ kommt nach $2\ln x$ noch $\frac{1}{x}$ dazu, bei $\left(e^{x} + 1\right)^{2}$ nach $2\left(e^{x} + 1\right)$ noch $e^{x}$.`,
      short: r`Kettenregel: äußere mal innere Ableitung.`,
    },
    card: CURVE_CARD.diskAbleiten,
  },
  {
    id: 'unt-disk-d-sqrt',
    name: r`$(\sqrt{x})' = \frac{1}{\sqrt{x}}$ gerechnet`,
    wrongFormula: r`(\sqrt{x})' = \frac{1}{\sqrt{x}}`,
    why: {
      detailed: r`$\sqrt{x} = x^{\frac{1}{2}}$. Nach der Potenzregel kommt die Hochzahl $\frac{1}{2}$ als Faktor nach vorn: $\frac{1}{2}x^{-\frac{1}{2}}$. Dieser Faktor fehlt hier.`,
      short: r`$(\sqrt{x})' = \frac{1}{2\sqrt{x}}$.`,
    },
    card: CURVE_CARD.diskAbleiten,
  },
  {
    id: 'unt-disk-ln-square',
    name: r`$(\ln x)^{2}$ mit $\ln\left(x^{2}\right)$ verwechselt`,
    wrongFormula: r`\left((\ln x)^{2}\right)' = \frac{2}{x}`,
    why: {
      detailed: r`Das Gesetz $\ln\left(x^{2}\right) = 2\ln x$ gilt nur, wenn das Quadrat **im** Logarithmus steht. $(\ln x)^{2} = \ln x \cdot \ln x$ ist etwas anderes und wird mit der Kettenregel abgeleitet.`,
      short: r`$(\ln x)^{2} \ne \ln\left(x^{2}\right)$.`,
    },
    card: CURVE_CARD.diskAbleiten,
  },
  {
    id: 'unt-disk-f-instead',
    name: r`$f(x) = 0$ statt $f'(x) = 0$ gelöst`,
    wrongFormula: r`f(x) = (x - 2)\,e^{x}:\ f'(x) = 0 \text{ bei } x = 2`,
    why: {
      detailed: r`Extrema und waagrechte Tangenten liegen dort, wo die **Ableitung** $0$ ist. Die Nullstellen von $f$ sind etwas anderes: Dort schneidet der Graph die $x$-Achse.`,
      short: r`Extrema: $f'(x) = 0$, nicht $f(x) = 0$.`,
    },
    card: CURVE_CARD.diskMonotonie,
  },
  {
    id: 'unt-disk-mono-swapped',
    name: 'Steigend und fallend vertauscht',
    wrongFormula: r`f' > 0:\ \text{fallend}`,
    why: {
      detailed: r`$f' > 0$ heißt: Die Tangenten steigen, also steigt auch $f$. $f' < 0$: $f$ fällt. Prüfe das Vorzeichen von $f'$ an einer Zahl in jedem Stück.`,
      short: r`$f' > 0$: steigend, $f' < 0$: fallend.`,
    },
    card: CURVE_CARD.diskMonotonie,
  },
  {
    id: 'unt-disk-mono-domain',
    name: 'Monotonie über den Rand von $D_f$ hinaus',
    wrongFormula: r`\frac{\ln x}{x}:\ \text{steigend auf } \left]-\infty, e\right]`,
    why: {
      detailed: r`Monotonie gibt es nur dort, wo $f$ definiert ist. Bei $\ln$ beginnt $D_f$ bei $0$. Eine Lücke im Definitionsbereich trennt zwei Stücke, auch wenn $f$ links und rechts davon in dieselbe Richtung läuft.`,
      short: r`Intervalle nur in $D_f$; Lücken trennen.`,
    },
    card: CURVE_CARD.diskMonotonie,
  },
  {
    id: 'unt-disk-mono-saddle',
    name: 'Am Sattelpunkt die Richtung gewechselt',
    wrongFormula: r`f'(x) = (x + 1)^{2}e^{x}:\ \text{fallend auf } \left]-\infty, -1\right]`,
    why: {
      detailed: r`An einer doppelten Nullstelle von $f'$ wechselt $f'$ das Vorzeichen **nicht**: $f$ läuft davor und danach in dieselbe Richtung. Die Stelle teilt das Intervall nicht.`,
      short: r`Ohne Vorzeichenwechsel keine neue Richtung.`,
    },
    card: CURVE_CARD.diskMonotonie,
  },
  {
    id: 'unt-disk-height-derivative',
    name: r`Höhe aus $f'$ statt aus $f$`,
    wrongFormula: r`f'(-1) = 0:\ H\left(-1 \mid 0\right)`,
    why: {
      detailed: r`$f'(x_0) = 0$ sagt nur, dass die Tangente waagrecht liegt. Die **Höhe** des Hoch- oder Tiefpunkts ist $f(x_0)$: Setze $x_0$ in $f$ ein, nicht in $f'$.`,
      short: r`Höhe: $f(x_0)$.`,
    },
    card: CURVE_CARD.diskMonotonie,
  },
  {
    id: 'unt-disk-height-exp',
    name: 'Vorzeichen der Hochzahl verdreht',
    wrongFormula: r`f(x) = (x + 2)\,e^{-x}:\ f(-1) = e^{-1}`,
    why: {
      detailed: r`Setze $x_0$ mit Klammer in die Hochzahl ein: Bei $e^{-x}$ und $x_0 = -1$ ist die Hochzahl $-(-1)$, also positiv. Bei $x_0 = e^{m}$ helfen $\ln\left(e^{m}\right) = m$ und $\frac{1}{e^{m}} = e^{-m}$.`,
      short: r`$x_0$ mit Klammer einsetzen.`,
    },
    card: CURVE_CARD.diskMonotonie,
  },
  // ---------------------------------------------------------------- Randverhalten mit e und ln (M13 Schritt 8a-2)
  {
    id: 'unt-disk-lim-sign',
    name: 'Vorzeichen am Rand falsch',
    wrongFormula: r`\lim_{x \to -\infty} (x + 1)\,e^{-x} = \infty`,
    why: {
      detailed: r`Setze zur Probe eine große Zahl mit dem richtigen Vorzeichen ein, z. B. $x = -1000$: Dann ist $x + 1$ **negativ**. Ein Quadrat ist dagegen nie negativ, auch $(\ln x)^{2}$ nicht. Ein Minus vor der höchsten Potenz oder vor dem ganzen Term dreht $+\infty$ und $-\infty$ um.`,
      short: r`Probe mit einer großen Zahl mit dem richtigen Vorzeichen.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-exp-dir',
    name: 'Richtung der e-Funktion verwechselt',
    wrongFormula: r`\lim_{x \to \infty} e^{-x} = \infty`,
    why: {
      detailed: r`Schau zuerst, wohin die **Hochzahl** geht: $e^{u}$ wächst für $u \to \infty$ über alle Grenzen und geht für $u \to -\infty$ gegen $0$. Bei $e^{-x}$ ist die Hochzahl $-x$: Sie geht für $x \to \infty$ gegen $-\infty$ und für $x \to -\infty$ gegen $\infty$.`,
      short: r`Erst die Hochzahl, dann $e^{\ldots}$.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-exp-negative',
    name: r`$e^{-\infty}$ als $-\infty$ gerechnet`,
    wrongFormula: r`\lim_{x \to \infty} e^{-x^{2}} = -\infty`,
    why: {
      detailed: r`$e$ hoch eine Zahl ist **immer positiv**. Geht die Hochzahl gegen $-\infty$, wird $e^{\ldots}$ winzig, bleibt aber positiv: $e^{-1000}$ ist eine Zahl knapp über $0$.`,
      short: r`$e^{u} > 0$; für $u \to -\infty$ wird $e^{u}$ winzig.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-growth',
    name: 'Wachstum falsch verglichen',
    wrongFormula: r`\lim_{x \to 0^{+}} x \ln x = -\infty`,
    why: {
      detailed: r`Bei $0 \cdot \infty$ und $\frac{\infty}{\infty}$ entscheidet, welcher Teil schneller wächst: Die e-Funktion wächst schneller als jede Potenz von $x$, und jede Potenz $x^{\alpha}$ mit $\alpha > 0$ schneller als $\ln x$. Von zwei e-Funktionen wächst die mit der größeren Zahl vor $x$ in der Hochzahl schneller: $e^{2x} = e^{x} \cdot e^{x}$ wächst schneller als $e^{x}$. Der stärkere Teil setzt sich durch, auch wenn er gegen $0$ geht.`,
      short: r`$e^{x}$ vor $x^{n}$ vor $\ln x$.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-ln-zero',
    name: r`$\ln x$ für $x \to 0^{+}$ als $0$ oder $+\infty$ gerechnet`,
    wrongFormula: r`\lim_{x \to 0^{+}} \ln x = 0`,
    why: {
      detailed: r`Den Wert $0$ hat der Logarithmus bei $x = 1$ ($\ln 1 = 0$). Geht $x$ von rechts gegen $0$, wird $\ln x$ beliebig stark **negativ**: $\ln 0{,}001 \approx -6{,}9$, $\ln 0{,}000001 \approx -13{,}8$. Also $\ln x \to -\infty$ für $x \to 0^{+}$.`,
      short: r`$\ln x \to -\infty$ für $x \to 0^{+}$.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-c-over-zero',
    name: r`Nenner gegen $0$, Bruch als $0$ gerechnet`,
    wrongFormula: r`\lim_{x \to 1} \frac{x}{\ln x} = 0`,
    why: {
      detailed: r`Geht der Nenner gegen $0$, der Zähler aber **nicht**, wird der Bruch betragsmäßig riesig: $\frac{1}{0{,}001} = 1000$. Der Grenzwert ist dann $+\infty$ oder $-\infty$, je nach den Vorzeichen von Zähler und Nenner.`,
      short: r`Nenner gegen $0$, Zähler nicht: Der Bruch wird unendlich groß.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-edge-pole',
    name: r`Rand von $D_f$ für einen Pol gehalten`,
    wrongFormula: r`0 \notin D_f \;\Rightarrow\; \lim_{x \to 0^{+}} x \ln x = \infty`,
    why: {
      detailed: r`Dass $0$ nicht zu $D_f$ gehört, heißt noch nicht, dass $f$ dort unendlich wird. Rechne den Grenzwert aus: Bei $x \ln x$ zieht $x$ gegen $0$ und $\ln x$ gegen $-\infty$, und es entscheidet, welcher Teil sich durchsetzt.`,
      short: r`Nicht in $D_f$ heißt nicht Pol: den Grenzwert ausrechnen.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-recip-inf',
    name: 'Bruch mit riesigem Nenner als unendlich gerechnet',
    wrongFormula: r`\lim_{x \to 0^{+}} \frac{x}{\ln x} = -\infty`,
    why: {
      detailed: r`Wird der Nenner betragsmäßig riesig und der Zähler bleibt klein, wird der Bruch **winzig**: $\frac{0{,}001}{-6{,}9} \approx -0{,}00014$. Unendlich wird ein Bruch, wenn sein Nenner gegen $0$ geht, nicht wenn er wächst.`,
      short: r`Riesiger Nenner, kleiner Zähler: Der Bruch wird winzig.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-gap-side',
    name: r`Vorzeichen von $\ln x$ neben $x = 1$ verwechselt`,
    wrongFormula: r`\lim_{x \to 1^{-}} \frac{x}{\ln x} = \infty`,
    why: {
      detailed: r`Setze eine Zahl knapp neben $1$ ein: $\ln 0{,}99 \approx -0{,}01$ ist **negativ**, $\ln 1{,}01 \approx 0{,}01$ positiv. Links von $1$ ist $\ln x < 0$, rechts $\ln x > 0$. Zusammen mit dem Vorzeichen des Zählers entscheidet das über $+\infty$ oder $-\infty$.`,
      short: r`Links von $1$: $\ln x < 0$, rechts: $\ln x > 0$.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-quot-one',
    name: r`$\frac{\infty}{\infty}$ als $1$ gerechnet`,
    wrongFormula: r`\lim_{x \to \infty} \frac{e^{x}}{\left(e^{x} + 1\right)^{2}} = 1`,
    why: {
      detailed: r`$\frac{\infty}{\infty}$ ist unbestimmt: Zähler und Nenner wachsen beide, und es kommt darauf an, wer schneller wächst. Teile Zähler und Nenner durch das, was im Nenner am schnellsten wächst, oder nimm L'Hospital.`,
      short: r`$\frac{\infty}{\infty}$ ist unbestimmt, nicht $1$.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-zero-times',
    name: r`$0 \cdot \infty$ als $0$ gerechnet`,
    wrongFormula: r`\lim_{x \to \infty} \frac{1}{x^{2}} \cdot e^{x} = 0 \cdot \infty = 0`,
    why: {
      detailed: r`$0 \cdot \infty$ ist unbestimmt: Ein Faktor zieht gegen $0$, der andere über alle Grenzen. Herauskommen kann $0$, eine andere Zahl oder unendlich. „$0$ mal etwas ist $0$“ gilt nur für Zahlen, nicht für etwas, das über alle Grenzen wächst. Begründe, welcher Teil schneller wächst, oder schreibe das Produkt als Bruch und nimm L'Hospital.`,
      short: r`$0 \cdot \infty$ ist unbestimmt: begründen, wer sich durchsetzt.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-one-part',
    name: 'Nur Zähler oder nur Nenner angesehen',
    wrongFormula: r`\text{Nenner wächst} \;\Rightarrow\; \lim_{x \to \infty} \frac{x}{\ln x} = 0`,
    why: {
      detailed: r`Ein Bruch geht nicht schon deshalb gegen $0$, weil sein Nenner wächst, und nicht deshalb gegen $\infty$, weil sein Zähler wächst. Wachsen beide, steht $\frac{\infty}{\infty}$ da, und es kommt darauf an, wer schneller wächst.`,
      short: r`Wachsen Zähler und Nenner, entscheidet, wer schneller wächst.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-ln-bounded',
    name: r`$\ln x$ für beschränkt gehalten`,
    wrongFormula: r`\ln x \to c \text{ für } x \to \infty`,
    why: {
      detailed: r`$\ln x$ wächst sehr langsam, aber **über alle Grenzen**: $\ln x = 100$ für $x = e^{100}$. Darum ist zum Beispiel $\frac{\ln x}{x}$ vom Typ $\frac{\infty}{\infty}$, und dass die Potenz schneller wächst, ist die eigentliche Begründung.`,
      short: r`$\ln x \to \infty$, nur langsam.`,
    },
    card: CURVE_CARD.diskRand,
  },
  {
    id: 'unt-disk-lim-hospital-product',
    name: "L'Hospital direkt auf ein Produkt",
    wrongFormula: r`\lim x \cdot e^{-x} = \lim 1 \cdot \left(-e^{-x}\right)`,
    why: {
      detailed: r`L'Hospital gilt nur für einen **Bruch** vom Typ $\frac{0}{0}$ oder $\frac{\infty}{\infty}$. Schreibe das Produkt erst als Bruch, z. B. $x \cdot e^{-x} = \frac{x}{e^{x}}$, und leite dann Zähler und Nenner ab. Die Faktoren einzeln abzuleiten ist keine Regel, auch wenn manchmal zufällig das Richtige herauskommt.`,
      short: r`Erst als Bruch schreiben, dann L'Hospital.`,
    },
    card: CURVE_CARD.diskRand,
  },
  // ---------------------------------------------------------------- Krümmung und Wendepunkte (M13 Schritt 8b-1)
  {
    id: 'unt-disk-curv-swapped',
    name: 'Links- und rechtsgekrümmt vertauscht',
    wrongFormula: r`f'' > 0:\ \text{rechtsgekrümmt}`,
    why: {
      detailed: r`$f'' > 0$ heißt: Die Steigung $f'$ nimmt zu, und der Graph macht eine **Linkskurve**, wenn man ihn von links nach rechts entlangfährt: linksgekrümmt wie $x^{2}$. $f'' < 0$ heißt rechtsgekrümmt wie $-x^{2}$. Prüfe das Vorzeichen von $f''$ an einer Zahl in jedem Stück.`,
      short: r`$f'' > 0$: linksgekrümmt, $f'' < 0$: rechtsgekrümmt.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-fprime',
    name: r`$f'$ statt $f''$ benutzt`,
    wrongFormula: r`f'(x_0) = 0 \;\Rightarrow\; \text{Wendepunkt bei } x_0`,
    why: {
      detailed: r`Hoch- und Tiefpunkte kommen aus $f'$, Krümmung und Wendepunkte aus $f''$: Die Krümmung richtet sich nach dem Vorzeichen von $f''$, und Wendestellen sind die Stellen, an denen $f''$ das Vorzeichen wechselt. Die Stellen mit $f'(x) = 0$ sagen darüber nichts.`,
      short: r`Krümmung und Wendepunkte: $f''$.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-domain',
    name: 'Krümmung über den Rand von $D_f$ hinaus',
    wrongFormula: r`\frac{\ln x}{x}:\ \text{rechtsgekrümmt auf } \left]-\infty, e\sqrt{e}\right]`,
    why: {
      detailed: r`Krümmung gibt es nur dort, wo $f$ definiert ist. Bei $\ln$ beginnt $D_f$ bei $0$: Das erste Intervall beginnt offen bei $0$, nicht bei $-\infty$.`,
      short: r`Intervalle nur in $D_f$.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-gap',
    name: r`Vorzeichen von $(\ln x)^{3}$ übersehen`,
    wrongFormula: r`\frac{x}{\ln x}:\ \text{linksgekrümmt auf } \left]0, 1\right[`,
    why: {
      detailed: r`Im Nenner von $f''$ steht $(\ln x)^{3}$, und das ist für $0 < x < 1$ **negativ**. Links der Lücke bei $x = 1$ dreht es das Vorzeichen von $f''$ um. Prüfe das Vorzeichen in jedem Stück mit einer Zahl, auch links von $1$, etwa mit $x = \frac{1}{e}$.`,
      short: r`$(\ln x)^{3} < 0$ für $0 < x < 1$.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-infl-height',
    name: r`Höhe aus $f''$ statt aus $f$`,
    wrongFormula: r`f''(e) = 0:\ W\left(e \mid 0\right)`,
    why: {
      detailed: r`$f''(x_0) = 0$ sagt nur, wo die Krümmung wechseln kann. Die **Höhe** des Wendepunkts ist $f(x_0)$: Setze $x_0$ in $f$ ein, nicht in $f''$.`,
      short: r`Höhe: $f(x_0)$.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-pm',
    name: r`Nur eine Lösung: $\pm$ vergessen`,
    wrongFormula: r`x^{2} = \frac{1}{2} \;\Rightarrow\; x = \frac{\sqrt{2}}{2}`,
    why: {
      detailed: r`Eine Gleichung $x^{2} = a$ mit $a > 0$ hat **zwei** Lösungen, $x = \pm\sqrt{a}$. Das gilt auch nach dem Ersetzen $u = e^{kx}$: Jede positive Lösung für $u$ gibt eine Stelle $x = \frac{1}{k}\ln u$, auch ein $u$ zwischen $0$ und $1$ (dann ist $\ln u$ negativ).`,
      short: r`$x^{2} = a$: $x = \pm\sqrt{a}$.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-square',
    name: 'Ein Quadrat für negativ gehalten',
    wrongFormula: r`2x^{2} + 1 = 0 \;\Rightarrow\; x = \pm\frac{\sqrt{2}}{2}`,
    why: {
      detailed: r`Ein Quadrat ist nie negativ. Steht nach dem Umstellen $u^{2} = c$ mit einer negativen Zahl $c$ da, darf man nicht einfach die Wurzel aus $-c$ ziehen: Das Minus darf beim Wurzelziehen nicht verschwinden.`,
      short: r`Ein Quadrat ist nie negativ.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-den',
    name: r`Nullstelle des Nenners als Stelle mit $f''(x) = 0$`,
    wrongFormula: r`f''(x) = \frac{2\ln x - 3}{x^{3}}:\ x = 0`,
    why: {
      detailed: r`Ein Bruch ist $0$, wenn sein **Zähler** $0$ ist. Wo der Nenner $0$ wird, ist $f''$ gar nicht definiert; bei $\ln x$ gehört $x = 0$ außerdem nicht zu $D_f$. Die Nullstellen des Nenners gehören nie zu den Stellen mit $f''(x) = 0$.`,
      short: r`Nur der Zähler von $f''$ wird $0$ gesetzt.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  {
    id: 'unt-disk-curv-subst',
    name: 'Rücksubstitution vergessen',
    wrongFormula: r`u = e^{x} = 2 + \sqrt{3} \;\Rightarrow\; x = 2 + \sqrt{3}`,
    why: {
      detailed: r`Mit $u = e^{kx}$ bekommt man zuerst die Werte für $u$. Gesucht ist aber $x$: Aus $e^{kx} = u$ folgt $kx = \ln u$, also $x = \frac{1}{k}\ln u$.`,
      short: r`Aus $e^{kx} = u$ folgt $x = \frac{1}{k}\ln u$.`,
    },
    card: CURVE_CARD.diskKruemmung,
  },
  // ---------------------------------------------------------------- Wertemenge und globale Extrema (M13 Schritt 8b-2a)
  {
    id: 'unt-disk-range-edges',
    name: 'Extrema nicht mit den Grenzwerten an den Rändern verglichen',
    wrongFormula: r`f(x) = x^{2}e^{x}:\ W_f = \left[0, \frac{4}{e^{2}}\right]`,
    why: {
      detailed: r`Hoch- und Tiefpunkte sind zunächst nur **lokale** Extrema: In ihrer Nähe ist kein Wert größer bzw. kleiner. Weiter weg kann $f$ aber größer oder kleiner werden. Vergleiche ihre Höhen deshalb mit den Grenzwerten an allen Rändern von $D_f$: Geht $f$ an einem Rand gegen $\infty$ oder unter die Höhe eines Tiefpunkts, ist dieser Punkt nicht global, und die Wertemenge reicht dort weiter.`,
      short: r`Extrema mit den Grenzwerten an den Rändern vergleichen.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  {
    id: 'unt-disk-range-one-edge',
    name: 'Nur einen Rand angesehen',
    wrongFormula: r`f(x) = (x + 1)\,e^{-x}:\ W_f = \left]0, 1\right]`,
    why: {
      detailed: r`Wertemenge und globale Extrema hängen von **allen** Rändern ab. Bei $D_f = \mathbb{R}$ sind es zwei, $x \to -\infty$ und $x \to \infty$; bei $\ln$ sind es $x \to 0^{+}$ und $x \to \infty$, bei einer Lücke dazu beide Seiten der Lücke. Bestimme an jedem Rand den Grenzwert und vergleiche alle mit den Hoch- und Tiefpunkten.`,
      short: r`Grenzwerte an allen Rändern vergleichen.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  {
    id: 'unt-disk-range-limit',
    name: 'Grenzwert als angenommenen Wert gezählt',
    wrongFormula: r`f(x) = e^{-x^{2}}:\ W_f = \left[0, 1\right]`,
    why: {
      detailed: r`Einen Grenzwert am Rand nähert $f$ nur an: $e^{-x^{2}}$ kommt der $0$ beliebig nahe, ist aber nie $0$. So ein Wert gehört nicht zur Wertemenge (die Klammer dort zeigt nach außen) und ist kein globales Extremum. Er gehört nur dann dazu, wenn $f$ ihn an einer anderen Stelle wirklich annimmt, etwa in einem Tiefpunkt.`,
      short: r`Grenzwerte werden nicht angenommen: Klammer nach außen.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  {
    id: 'unt-disk-range-open',
    name: 'Wert im Hoch- oder Tiefpunkt nicht dazugenommen',
    wrongFormula: r`f(x) = e^{-x^{2}}:\ W_f = \left]0, 1\right[`,
    why: {
      detailed: r`Den Wert im Hoch- oder Tiefpunkt **nimmt** $f$ an: $f(x_0)$ ist ein Funktionswert. Er gehört zur Wertemenge, die Klammer an dieser Grenze zeigt nach innen, auch wenn ein Grenzwert an einem Rand gleich groß ist. Nach außen zeigt sie nur an Grenzwerten, die $f$ nirgends annimmt, und bei $\pm\infty$.`,
      short: r`Werte in Hoch- und Tiefpunkten gehören dazu: Klammer nach innen.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  {
    id: 'unt-disk-range-domain',
    name: 'Definitionsbereich statt Wertemenge',
    wrongFormula: r`f(x) = \frac{\ln x}{x}:\ W_f = \left]0, \infty\right[`,
    why: {
      detailed: r`Der Definitionsbereich $D_f$ sagt, welche $x$ man einsetzen darf. Die Wertemenge $W_f$ sagt, welche Werte $f(x)$ dabei herauskommen: Für sie zählen die $y$-Werte, also die Höhen der Hoch- und Tiefpunkte und die Grenzwerte an den Rändern.`,
      short: r`$W_f$: die Werte $f(x)$, nicht die $x$.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  {
    id: 'unt-disk-global-none',
    name: 'Hoch- und Tiefpunkte nie für global gehalten',
    wrongFormula: r`f(x) = e^{-x^{2}}:\ \text{keine globalen Extrema}`,
    why: {
      detailed: r`Ein Hochpunkt kann auch globales Maximum sein: dann, wenn $f$ nirgends größer wird. Globale Extrema müssen nicht am Rand liegen. Prüfe es mit den Grenzwerten an den Rändern: Liegt keiner über der Höhe des Hochpunkts (und kein anderer Hochpunkt höher), ist er global; für Tiefpunkte genauso nach unten.`,
      short: r`Global, wenn kein Grenzwert darüber bzw. darunter liegt.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  {
    id: 'unt-disk-global-swapped',
    name: 'Maximum und Minimum verwechselt',
    wrongFormula: r`f(x) = x\,e^{x}:\ \text{globales Maximum } f(-1) = -\frac{1}{e}`,
    why: {
      detailed: r`Das globale Maximum ist der **größte** Wert von $f$, das globale Minimum der kleinste. Ein Tiefpunkt kann darum nur globales Minimum sein, ein Hochpunkt nur globales Maximum. In der Wertemenge steht die Höhe eines Tiefpunkts am unteren Ende, die eines Hochpunkts am oberen.`,
      short: r`Maximum: größter Wert, Minimum: kleinster.`,
    },
    card: CURVE_CARD.diskWertemenge,
  },
  // ---------------------------------------------------------------- Skizze mit e und ln (M13 Schritt 8b-2b); falsche Grenzwerte
  // an einem Rand tragen die Fehler des Randverhaltens (unt-disk-lim-…)
  {
    id: 'unt-disk-sketch-sign',
    name: 'Die Kurve überall auf der falschen Seite der $x$-Achse',
    wrongFormula: r`f(x) = (x - 1)\,e^{x}:\ \text{links von } 1 \text{ über der Achse}`,
    why: {
      detailed: r`In dieser Skizze ist die ganze Kurve an der $x$-Achse gespiegelt: Hoch- und Tiefpunkte sind vertauscht, die Ränder auch. $e$ hoch etwas ist immer positiv, $\ln x$ ist für $x < 1$ negativ und für $x > 1$ positiv; das Vorzeichen von $f$ kommt aus den anderen Faktoren. Prüfe es an einer Stelle aus $D_f$, an der $f$ nicht $0$ ist, am einfachsten an einem Hoch- oder Tiefpunkt: Seine Höhe kennst du.`,
      short: r`Vorzeichen an einem Hoch- oder Tiefpunkt prüfen.`,
    },
    card: CURVE_CARD.diskSkizze,
  },
  {
    id: 'unt-disk-sketch-order',
    name: 'An einer Nullstelle Berühren und Durchgehen verwechselt',
    wrongFormula: r`f(x) = (x - 2)^{2}\,e^{x}:\ \text{bei } x = 2 \text{ durch die Achse}`,
    why: {
      detailed: r`An einer **einfachen** Nullstelle wechselt $f$ das Vorzeichen: Die Kurve geht **durch** die $x$-Achse. An einer **doppelten** bleibt das Vorzeichen gleich: Die Kurve **berührt** die Achse nur, dort liegt ein Hoch- oder Tiefpunkt. In dieser Skizze stimmt das an einer Nullstelle nicht, und dahinter liegt die Kurve auf der falschen Seite der Achse.`,
      short: r`Einfach: durchgehen; doppelt: berühren.`,
    },
    card: CURVE_CARD.diskSkizze,
  },
]

const BY_ID = new Map(CURVE_ERROR_RULES.map((rule) => [rule.id, rule]))

export function curveErrorRule(id: string): CurveErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
