import type { Explanation } from '../explain/texts.ts'

// Typische Fehler bei Grenzwerten (M13 Schritt 3a, Katalog in docs/PLAN-M13.md). Vorsilbe „lim-“. Der Text nennt den
// Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts. Fehler beim Ableiten von Zähler und Nenner kommen
// aus „Ableiten“ (derive/errorRules.ts) mit deren Texten.

export type LimitErrorRule = {
  readonly id: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

export const LIMIT_ERROR_RULES: readonly LimitErrorRule[] = [
  // ---------------------------------------------------------------- Einsetzen und Art bestimmen
  {
    id: 'lim-zero-zero-one',
    name: '$\\frac{0}{0}$ als 1 gerechnet',
    wrongFormula: String.raw`\lim_{x \to 0} \frac{\sin(2x)}{x} = \frac{0}{0} = 1`,
    why: {
      detailed: String.raw`$\frac{0}{0}$ ist **keine Zahl**, sondern eine unbestimmte Form: Zähler und Nenner gehen beide gegen 0, und es kommt darauf an, **wie schnell**. Der Grenzwert kann jede Zahl sein. Du musst erst umformen (kürzen, erweitern) oder L'Hospital anwenden.`,
      short: String.raw`$\frac{0}{0}$ ist unbestimmt, nicht 1.`,
    },
  },
  {
    id: 'lim-zero-num',
    name: 'Bei $\\frac{0}{0}$ den Grenzwert 0 genommen, weil der Zähler 0 wird',
    wrongFormula: String.raw`\lim_{x \to 0} \frac{e^{x} - 1}{x} = 0`,
    why: {
      detailed: String.raw`Der Zähler wird 0, aber der Nenner **auch**. Dann ist der Grenzwert nicht automatisch 0: Es kommt darauf an, wer schneller gegen 0 geht. $\frac{0}{0}$ ist unbestimmt; erst umformen oder L'Hospital.`,
      short: String.raw`Auch der Nenner wird 0: unbestimmt.`,
    },
  },
  {
    id: 'lim-zero-den',
    name: 'Bei $\\frac{0}{0}$ gesagt, der Grenzwert existiert nicht',
    wrongFormula: String.raw`\lim_{x \to 2} \frac{x^2 - 4}{x - 2}\ \text{existiert nicht}`,
    why: {
      detailed: String.raw`Ein Nenner gegen 0 heißt nur dann „Pol“, wenn der Zähler **nicht** auch gegen 0 geht ($\frac{c}{0}$ mit $c \ne 0$). Bei $\frac{0}{0}$ ist die Form unbestimmt; nach dem Umformen kommt oft eine ganz normale Zahl heraus.`,
      short: String.raw`$\frac{0}{0}$ ist unbestimmt, nicht $\frac{c}{0}$.`,
    },
  },
  {
    id: 'lim-not-indeterminate',
    name: 'Eine Zahl für unbestimmt gehalten',
    wrongFormula: String.raw`\frac{3}{5}\ \text{unbestimmt}`,
    why: {
      detailed: String.raw`Unbestimmt sind nur Formen wie $\frac{0}{0}$, $\frac{\infty}{\infty}$, $0 \cdot \infty$, $\infty - \infty$ und $1^\infty$. Kommt beim Einsetzen eine Zahl heraus (Nenner nicht 0), **ist** sie schon der Grenzwert, wenn der Term an der Stelle stetig ist.`,
      short: String.raw`Nenner nicht 0: Einsetzen liefert schon den Grenzwert.`,
    },
  },
  {
    id: 'lim-no-indeterminate',
    name: "L'Hospital ohne unbestimmte Form",
    wrongFormula: String.raw`\lim_{x \to 1} \frac{x^2 + 1}{x + 1} = \lim_{x \to 1} \frac{2x}{1}`,
    why: {
      detailed: String.raw`L'Hospital gilt **nur** bei $\frac{0}{0}$ oder $\frac{\infty}{\infty}$. Steht nach dem Einsetzen schon eine Zahl da (Nenner nicht 0), ist das der Grenzwert. Leitest du trotzdem ab, kommt fast immer etwas Falsches heraus. Darum vor **jedem** L'Hospital einsetzen und die Form prüfen.`,
      short: String.raw`L'Hospital nur bei $\frac{0}{0}$ oder $\frac{\infty}{\infty}$.`,
    },
  },
  // ---------------------------------------------------------------- L'Hospital
  {
    id: 'lim-quotient-rule',
    name: 'Quotientenregel statt Zähler und Nenner getrennt abgeleitet',
    wrongFormula: String.raw`\lim \frac{f}{g} = \lim \left(\frac{f}{g}\right)' = \lim \frac{f'g - fg'}{g^2}`,
    why: {
      detailed: String.raw`Bei L'Hospital leitest du **Zähler und Nenner getrennt** ab: $\lim \frac{f}{g} = \lim \frac{f'}{g'}$. Die Quotientenregel gehört zur Ableitung des ganzen Bruchs; die ist hier nicht gefragt.`,
      short: String.raw`Getrennt ableiten: $\frac{f'}{g'}$, nicht $\left(\frac{f}{g}\right)'$.`,
    },
  },
  {
    id: 'lim-only-numerator',
    name: 'Nur den Zähler abgeleitet',
    wrongFormula: String.raw`\lim_{x \to 0} \frac{\sin(3x)}{x} = \lim_{x \to 0} \frac{3\cos(3x)}{x}`,
    why: {
      detailed: String.raw`L'Hospital: **beide** ableiten, den Zähler und den Nenner, jeden für sich: $\lim \frac{f}{g} = \lim \frac{f'}{g'}$.`,
      short: String.raw`Auch den Nenner ableiten.`,
    },
  },
  {
    id: 'lim-flip',
    name: 'Zähler und Nenner beim Ausrechnen vertauscht',
    wrongFormula: String.raw`\frac{f'(a)}{g'(a)} = \frac{2}{6} \;\to\; 3`,
    why: {
      detailed: String.raw`Der Wert des Zählers bleibt oben, der des Nenners unten: $\lim \frac{f}{g} = \frac{f'(a)}{g'(a)}$. Hier ist der Bruch umgedreht.`,
      short: String.raw`Zählerwert oben, Nennerwert unten.`,
    },
  },
  {
    id: 'lim-value-sign',
    name: 'Vorzeichen beim Einsetzen falsch',
    wrongFormula: String.raw`\left.\frac{\cos x}{x - 1}\right|_{x = 0} = \frac{1}{1}`,
    why: {
      detailed: String.raw`Beim Einsetzen ist ein Vorzeichen verloren gegangen. Setze die Stelle **mit Klammern** ein, z. B. $(-2)^2 = 4$, aber $-2^2 = -4$, und rechne Zähler und Nenner einzeln aus, bevor du teilst.`,
      short: String.raw`Mit Klammern einsetzen, Vorzeichen prüfen.`,
    },
  },
  {
    id: 'lim-special-value',
    name: 'Wert eines besonderen Winkels falsch',
    wrongFormula: String.raw`\cos 0 = 0,\; \sin 0 = 1`,
    why: {
      detailed: String.raw`Merke die Werte am Einheitskreis: $\sin 0 = 0$, $\cos 0 = 1$, $\sin \frac{\pi}{2} = 1$, $\cos \frac{\pi}{2} = 0$, $\sin \pi = 0$, $\cos \pi = -1$. Hier ist beim Einsetzen ein Wert vertauscht.`,
      short: String.raw`$\sin 0 = 0$, $\cos 0 = 1$.`,
    },
  },
  {
    id: 'lim-exp-zero',
    name: '$e^0$ als 0 gerechnet',
    wrongFormula: String.raw`e^{0} = 0`,
    why: {
      detailed: String.raw`Jede Zahl (außer 0) hoch 0 ist 1, also $e^0 = 1$. Die e-Funktion ist nie 0.`,
      short: String.raw`$e^0 = 1$.`,
    },
  },
  {
    id: 'lim-ln-one',
    name: '$\\ln 1$ als 1 gerechnet',
    wrongFormula: String.raw`\ln 1 = 1`,
    why: {
      detailed: String.raw`$\ln 1 = 0$, denn $e^0 = 1$. Den Wert 1 hat der Logarithmus bei $e$: $\ln e = 1$.`,
      short: String.raw`$\ln 1 = 0$.`,
    },
  },
  // ---------------------------------------------------------------- Kürzen und erweitern
  {
    id: 'lim-factor-sign',
    name: 'Linearfaktor mit falschem Vorzeichen',
    wrongFormula: String.raw`x^2 - 5x + 6 = (x + 2)(x + 3)`,
    why: {
      detailed: String.raw`Hat ein Polynom die Nullstelle $a$, steckt der Faktor $(x - a)$ darin, mit **Minus**: $x = a$ macht genau $x - a$ zu 0. Zur Probe ausmultiplizieren.`,
      short: String.raw`Nullstelle $a$ gibt den Faktor $(x - a)$.`,
    },
  },
  {
    id: 'lim-cancel-sum',
    name: 'Aus einer Summe gekürzt',
    wrongFormula: String.raw`\frac{x^2 - 4}{x - 2} = \frac{x^2 - 2}{x}`,
    why: {
      detailed: String.raw`Kürzen darfst du nur **Faktoren**, die Zähler und Nenner als Ganzes malnehmen, nie einzelne Summanden. Zerlege erst beide in Faktoren, dann kürze den gemeinsamen Faktor.`,
      short: String.raw`Nur Faktoren kürzen, keine Summanden.`,
    },
  },
  {
    id: 'lim-conj-square',
    name: 'Beim Erweitern mit dem Gegenstück nicht quadriert',
    wrongFormula: String.raw`(\sqrt{x + 5} - 3)(\sqrt{x + 5} + 3) = x + 5 - 3`,
    why: {
      detailed: String.raw`Das Gegenstück macht aus der Differenz die dritte binomische Formel: $(\sqrt{u} - c)(\sqrt{u} + c) = u - c^2$. Die Zahl wird also **quadriert**, die Wurzel fällt weg.`,
      short: String.raw`$(\sqrt{u} - c)(\sqrt{u} + c) = u - c^2$.`,
    },
  },
  {
    id: 'lim-conj-same',
    name: 'Mit demselben Term statt mit dem Gegenstück erweitert',
    wrongFormula: String.raw`(\sqrt{x + 5} - 3)^2 = x + 5 - 6\sqrt{x + 5} + 9`,
    why: {
      detailed: String.raw`Erweitern mit **demselben** Term quadriert ihn nur; die Wurzel bleibt stehen. Erweitere mit dem Gegenstück (anderes Vorzeichen in der Mitte), dann greift die dritte binomische Formel und die Wurzel fällt weg.`,
      short: String.raw`Mit dem Gegenstück erweitern (Vorzeichen in der Mitte tauschen).`,
    },
  },
  // ---------------------------------------------------------------- Einseitige Grenzwerte
  {
    id: 'lim-side-sign',
    name: 'Vorzeichen des Nenners auf einer Seite falsch',
    wrongFormula: String.raw`x \to 2^-\colon\; x - 2 > 0`,
    why: {
      detailed: String.raw`Setze eine Zahl knapp neben der Stelle ein: links von $a$ ist $x < a$, also $x - a$ **negativ**; rechts ist $x - a$ positiv. Ein Quadrat wie $(x - a)^2$ ist auf beiden Seiten positiv.`,
      short: String.raw`Links von $a$: $x - a < 0$; rechts: $x - a > 0$.`,
    },
  },
  {
    id: 'lim-c-over-zero',
    name: '$\\frac{c}{0}$ als 0 gerechnet',
    wrongFormula: String.raw`\lim_{x \to 1} \frac{3}{x - 1} = 0`,
    why: {
      detailed: String.raw`Geht der Nenner gegen 0 und der Zähler gegen eine Zahl $c \ne 0$, wird der Bruch **betragsmäßig riesig**: $\frac{3}{0{,}001} = 3000$. Der Grenzwert ist $+\infty$ oder $-\infty$, je nach Vorzeichen, oder existiert nicht.`,
      short: String.raw`$\frac{c}{0}$ mit $c \ne 0$ wird unendlich groß, nicht 0.`,
    },
  },
  {
    id: 'lim-sides-differ',
    name: 'Grenzwert genannt, obwohl die Seiten verschieden sind',
    wrongFormula: String.raw`\lim_{x \to 1^-} = -\infty,\; \lim_{x \to 1^+} = +\infty \;\Rightarrow\; \lim_{x \to 1} = +\infty`,
    why: {
      detailed: String.raw`Der (beidseitige) Grenzwert existiert nur, wenn linker und rechter Grenzwert **gleich** sind. Sind sie verschieden, existiert er nicht; man gibt dann beide Seiten einzeln an.`,
      short: String.raw`Verschiedene Seiten: Der Grenzwert existiert nicht.`,
    },
  },
  {
    id: 'lim-exp-minus-infinity',
    name: '$e^{-\\infty}$ als $-\\infty$ oder 1 gerechnet',
    wrongFormula: String.raw`\lim_{x \to 0^-} e^{\frac{1}{x}} = -\infty`,
    why: {
      detailed: String.raw`Geht der Exponent gegen $-\infty$, wird $e^{\text{Exponent}}$ winzig, bleibt aber positiv: $e^{-\infty} \to 0$. Gegen $+\infty$ wächst sie über alle Grenzen.`,
      short: String.raw`$e^{\ldots} \to 0$, wenn der Exponent gegen $-\infty$ geht.`,
    },
  },
  {
    id: 'lim-arctan-side',
    name: 'Grenzwert des Arkustangens falsch',
    wrongFormula: String.raw`\lim_{t \to -\infty} \arctan t = \frac{\pi}{2}`,
    why: {
      detailed: String.raw`Der Arkustangens hat zwei waagrechte Asymptoten: $\arctan t \to \frac{\pi}{2}$ für $t \to +\infty$ und $\arctan t \to -\frac{\pi}{2}$ für $t \to -\infty$. Er wird nie unendlich.`,
      short: String.raw`$\arctan t \to \pm\frac{\pi}{2}$ für $t \to \pm\infty$.`,
    },
  },
  // ---------------------------------------------------------------- Produkte, Differenzen, Potenzen
  {
    id: 'lim-zero-times-inf',
    name: '$0 \\cdot \\infty$ als 0 gerechnet',
    wrongFormula: String.raw`\lim_{x \to \infty} x \sin\frac{2}{x} = \infty \cdot 0 = 0`,
    why: {
      detailed: String.raw`$0 \cdot \infty$ ist unbestimmt: Ein Faktor zieht gegen 0, der andere über alle Grenzen. Schreibe das Produkt als Bruch, $f \cdot g = \frac{f}{1/g}$, damit $\frac{0}{0}$ oder $\frac{\infty}{\infty}$ dasteht, dann L'Hospital.`,
      short: String.raw`$0 \cdot \infty$ ist unbestimmt: erst als Bruch schreiben.`,
    },
  },
  {
    id: 'lim-hospital-product',
    name: "L'Hospital direkt auf ein Produkt",
    wrongFormula: String.raw`\lim x \ln x = \lim 1 \cdot \frac{1}{x}`,
    why: {
      detailed: String.raw`L'Hospital gilt nur für einen **Bruch** mit $\frac{0}{0}$ oder $\frac{\infty}{\infty}$. Ein Produkt musst du erst in einen Bruch umschreiben; die Faktoren einzeln abzuleiten ist keine Regel.`,
      short: String.raw`Erst als Bruch schreiben, dann L'Hospital.`,
    },
  },
  {
    id: 'lim-bad-fraction',
    name: 'Ungeschickt als Bruch geschrieben',
    wrongFormula: String.raw`x \ln x = \frac{x}{\frac{1}{\ln x}}`,
    why: {
      detailed: String.raw`Beim Umschreiben von $f \cdot g$ in einen Bruch wählst du so, dass das Ableiten **einfacher** wird. Ein $\ln x$ (oder ein Term, der beim Ableiten einfacher wird) bleibt oben; in den Nenner kommt der Kehrwert des anderen Faktors, z. B. $x \ln x = \frac{\ln x}{\frac{1}{x}}$. Mit $\frac{1}{\ln x}$ im Nenner wird jede Ableitung länger.`,
      short: String.raw`Den Faktor, der beim Ableiten einfacher wird (z. B. $\ln x$), oben lassen.`,
    },
  },
  {
    id: 'lim-inf-minus-inf',
    name: '$\\infty - \\infty$ als 0 gerechnet',
    wrongFormula: String.raw`\lim_{x \to 0^+} \left(\frac{1}{x} - \frac{1}{e^{x} - 1}\right) = \infty - \infty = 0`,
    why: {
      detailed: String.raw`$\infty - \infty$ ist unbestimmt: Beide Glieder wachsen, aber unterschiedlich schnell. Bringe die Brüche auf einen Nenner; dann steht meist $\frac{0}{0}$ da.`,
      short: String.raw`$\infty - \infty$ ist unbestimmt: auf einen Nenner bringen.`,
    },
  },
  {
    id: 'lim-common-denominator',
    name: 'Brüche falsch auf einen Nenner gebracht',
    wrongFormula: String.raw`\frac{1}{u} - \frac{1}{v} = \frac{1}{u - v}`,
    why: {
      detailed: String.raw`Auf einen Nenner: $\frac{1}{u} - \frac{1}{v} = \frac{v - u}{u \cdot v}$. Der Hauptnenner ist das Produkt der Nenner; im Zähler steht jeder Zähler mal dem **anderen** Nenner, mit dem Minus vor dem zweiten.`,
      short: String.raw`$\frac{1}{u} - \frac{1}{v} = \frac{v - u}{uv}$.`,
    },
  },
  {
    id: 'lim-one-power-infinity',
    name: '$1^\\infty$ als 1 gerechnet',
    wrongFormula: String.raw`\lim_{x \to 0} (1 + 2x)^{\frac{1}{x}} = 1^\infty = 1`,
    why: {
      detailed: String.raw`$1^\infty$ ist unbestimmt: Die Basis ist nur **fast** 1, und der Exponent wird riesig. Schreibe $f^g = e^{g \cdot \ln f}$, bestimme den Grenzwert des Exponenten $g \cdot \ln f$ (eine Form $0 \cdot \infty$) und nimm am Ende $e$ hoch diesen Wert.`,
      short: String.raw`$1^\infty$ ist unbestimmt: $f^g = e^{g \ln f}$.`,
    },
  },
  {
    id: 'lim-forgot-exp',
    name: 'Am Ende $e^{\\ldots}$ vergessen',
    wrongFormula: String.raw`\lim (1 + 2x)^{\frac{1}{x}} = \lim \frac{\ln(1 + 2x)}{x} = 2`,
    why: {
      detailed: String.raw`Nach $f^g = e^{g \ln f}$ hast du den Grenzwert des **Exponenten** bestimmt. Der Grenzwert der Potenz ist $e$ hoch diesen Wert; die e-Funktion ist stetig, also darf man den Grenzwert in den Exponenten ziehen.`,
      short: String.raw`Ergebnis ist $e^{\text{Grenzwert des Exponenten}}$.`,
    },
  },
  {
    id: 'lim-exp-swap',
    name: 'Basis und Exponent beim Umschreiben vertauscht',
    wrongFormula: String.raw`f^g = e^{f \cdot \ln g}`,
    why: {
      detailed: String.raw`Aus $f = e^{\ln f}$ folgt $f^g = \left(e^{\ln f}\right)^g = e^{g \cdot \ln f}$: Der Logarithmus kommt an die **Basis** $f$, der Exponent $g$ wird zum Faktor.`,
      short: String.raw`$f^g = e^{g \ln f}$: ln an die Basis.`,
    },
  },
  {
    id: 'lim-exp-exponent-zero',
    name: 'Exponent gegen 0 statt gegen $\\pm\\infty$ angenommen',
    wrongFormula: String.raw`\lim_{x \to 0^+} e^{\frac{1}{x}} = e^0 = 1`,
    why: {
      detailed: String.raw`Der Exponent geht hier nicht gegen 0: Sein Nenner geht gegen 0, also wird der Bruch im Exponenten betragsmäßig **riesig**. Setze eine Zahl knapp neben der Stelle ein und bestimme das Vorzeichen; dann geht $e^{\ldots}$ gegen 0 (Exponent gegen $-\infty$) oder über alle Grenzen (gegen $+\infty$).`,
      short: String.raw`Der Exponent geht gegen $\pm\infty$, nicht gegen 0.`,
    },
  },
  {
    id: 'lim-growth-order',
    name: 'Wachstum falsch verglichen',
    wrongFormula: String.raw`\lim_{x \to \infty} \frac{x^3}{e^x} = \infty`,
    why: {
      detailed: String.raw`Für $x \to \infty$ gilt: Die e-Funktion wächst schneller als jede Potenz, jede Potenz $x^k$ ($k > 0$) schneller als $\ln x$. Was schneller wächst, gewinnt: Steht es im Nenner, geht der Bruch gegen 0, steht es im Zähler, über alle Grenzen. Ein Bruch geht aber nicht schon deshalb gegen 0, weil der Nenner wächst; der Zähler wächst ja auch. Mit L'Hospital sieht man es: Die Potenz wird nach endlich vielen Ableitungen zur Zahl, $e^x$ bleibt.`,
      short: String.raw`$e^x$ vor $x^k$ vor $\ln x$.`,
    },
  },
  {
    id: 'lim-inf-over-inf-one',
    name: '$\\frac{\\infty}{\\infty}$ als 1 gerechnet',
    wrongFormula: String.raw`\lim_{x \to \infty} \frac{\ln x}{x} = \frac{\infty}{\infty} = 1`,
    why: {
      detailed: String.raw`$\frac{\infty}{\infty}$ ist unbestimmt: Es kommt darauf an, wer schneller wächst. L'Hospital ist erlaubt.`,
      short: String.raw`$\frac{\infty}{\infty}$ ist unbestimmt, nicht 1.`,
    },
  },
  // ---------------------------------------------------------------- Parameter
  {
    id: 'lim-param-den',
    name: 'Den Nenner statt des Zählers gleich 0 gesetzt',
    wrongFormula: String.raw`\lim_{x \to 2} \frac{x^2 + ax - 6}{x - 2}\colon\; 2 - 2 = 0`,
    why: {
      detailed: String.raw`Der Nenner wird an der Stelle ohnehin 0. Damit der Grenzwert endlich ist, muss **auch der Zähler** dort 0 werden (sonst $\frac{c}{0}$, also unendlich). Setze also den Zähler an der Stelle gleich 0 und löse nach dem Parameter.`,
      short: String.raw`Zähler an der Stelle gleich 0 setzen.`,
    },
  },
  {
    id: 'lim-param-sign',
    name: 'Beim Auflösen nach dem Parameter ein Vorzeichen falsch',
    wrongFormula: String.raw`4 + 2a - 6 = 0 \;\Rightarrow\; a = -1`,
    why: {
      detailed: String.raw`Die Bedingung (Zähler an der Stelle gleich 0) ist richtig angesetzt, beim Auflösen ist ein Vorzeichen verloren gegangen. Bringe die Zahlen mit Gegenrechnung auf die andere Seite und teile dann durch den Faktor vor dem Parameter.`,
      short: String.raw`Gegenrechnung: Vorzeichen beim Rüberbringen wechseln.`,
    },
  },
]

export function limitErrorRule(id: string): LimitErrorRule {
  const found = LIMIT_ERROR_RULES.find((r) => r.id === id)
  if (!found) throw new Error(`Unbekannte Fehlerregel: ${id}`)
  return found
}
