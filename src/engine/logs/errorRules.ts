import type { Explanation } from '../explain/texts.ts'

// Typische Fehler bei den Logarithmengesetzen (M13 Schritt 5c-3a), Vorsilbe „log-“. Jeder Fehler hat ein Beispiel aus dem
// Katalog (docs/PLAN-M13.md, „Logarithmengesetze: so gebaut“) und eine eigene Erklärung, die das Gesetz zeigt, aber nie das
// Ergebnis des Schritts verrät. step sagt, in welchem Schritt des Rechenwegs der Fehler als falsche Antwort vorkommt
// (solve.ts); die Reihenfolge hier ist die Reihenfolge der falschen Antworten.

export type LogStepKind = 'zerlegen' | 'vorziehen' | 'zahlen' | 'ausmultiplizieren' | 'sammeln' | 'alslog' | 'hineinziehen' | 'zusammenfassen' | 'aufteilen' | 'umkehr'

export type LogErrorRule = {
  readonly id: string
  readonly step: LogStepKind
  // Name des Fehlers (Text mit $…$-Formeln)
  readonly name: string
  // Beispiel aus dem Fehlerkatalog (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

const r = String.raw

export const LOG_ERROR_RULES: readonly LogErrorRule[] = [
  // --- Logarithmus einer Zahl ---
  {
    id: 'log-wert-teilen',
    step: 'zahlen',
    name: 'Logarithmus mit Teilen verwechselt',
    wrongFormula: r`\log_{2} 32 = 16`,
    why: {
      detailed: r`Der Logarithmus fragt nach der **Hochzahl**: $\log_{b} x$ ist die Zahl $k$ mit $b^{k} = x$. Mit $x : b$ hat das nichts zu tun. Schreibe die Zahl als Potenz der Basis und lies die Hochzahl ab.`,
      short: r`$\log_{b} x = k$ heißt $b^{k} = x$: Gesucht ist die Hochzahl, nicht $x : b$.`,
    },
  },
  {
    id: 'log-wert-verzaehlt',
    step: 'zahlen',
    name: 'Einen Faktor zu wenig gezählt',
    wrongFormula: r`\log_{2} 32 = 4`,
    why: {
      detailed: r`Die Potenz $b^{k}$ hat genau $k$ Faktoren $b$. Zähle sie sorgfältig, oder mach die Probe: Rechne $b^{k}$ mit deiner Hochzahl aus und vergleiche mit der Zahl im Logarithmus.`,
      short: r`$b^{k}$ hat $k$ Faktoren $b$. Probe: $b^{k}$ ausrechnen und vergleichen.`,
    },
  },
  {
    id: 'log-wert-minus',
    step: 'zahlen',
    name: 'Minus vergessen: Die Zahl ist kleiner als 1',
    wrongFormula: r`\lg 0{,}01 = 2`,
    why: {
      detailed: r`Ist die Basis größer als $1$, so ist der Logarithmus einer Zahl zwischen $0$ und $1$ **negativ**: $\frac{1}{b^{k}} = b^{-k}$. Ein Bruch wie $\frac{1}{b^{k}}$ oder eine Kommazahl wie $0{,}0\ldots01$ braucht also eine negative Hochzahl.`,
      short: r`Zahlen zwischen $0$ und $1$ haben einen negativen Logarithmus: $\frac{1}{b^{k}} = b^{-k}$.`,
    },
  },
  {
    id: 'log-wert-dezimal',
    step: 'zahlen',
    name: 'Nur die Nullen hinter dem Komma gezählt',
    wrongFormula: r`\lg 0{,}001 = -2`,
    why: {
      detailed: r`Bei $10^{-k}$ steht die $1$ an der $k$-ten Stelle hinter dem Komma, zum Beispiel $10^{-1} = 0{,}1$ an der ersten Stelle. Zähle also die Stelle der $1$, nicht nur die Nullen davor.`,
      short: r`$10^{-k}$: Die $1$ steht an der $k$-ten Stelle hinter dem Komma.`,
    },
  },
  {
    id: 'log-wert-wurzel',
    step: 'zahlen',
    name: 'Wurzelexponent und Hochzahl vertauscht',
    wrongFormula: r`\log_{2}\sqrt{8} = \frac{2}{3}`,
    why: {
      detailed: r`Eine Wurzel ist eine Potenz mit Bruch-Hochzahl, der Wurzelexponent steht im **Nenner**: $\sqrt[n]{b^{m}} = b^{\frac{m}{n}}$. Schreibe also erst die Zahl unter der Wurzel als Potenz der Basis.`,
      short: r`$\sqrt[n]{b^{m}} = b^{\frac{m}{n}}$: Der Wurzelexponent steht im Nenner.`,
    },
  },
  {
    id: 'log-wert-hochzahl',
    step: 'zahlen',
    name: 'Die Hochzahl unter der Wurzel vergessen',
    wrongFormula: r`\log_{5}\sqrt[3]{25} = \frac{1}{3}`,
    why: {
      detailed: r`Unter der Wurzel steht eine Potenz der Basis. Schreibe sie erst als $b^{m}$, dann ist $\sqrt[n]{b^{m}} = b^{\frac{m}{n}}$: Die Hochzahl $m$ gehört in den Zähler.`,
      short: r`$\sqrt[n]{b^{m}} = b^{\frac{m}{n}}$, mit $m$ im Zähler.`,
    },
  },
  {
    id: 'log-wert-kehrwert',
    step: 'zahlen',
    name: 'Kehrwert: Basis und Zahl vertauscht',
    wrongFormula: r`\log_{4} 8 = \frac{2}{3}`,
    why: {
      detailed: r`Schreibe Basis und Zahl als Potenzen derselben Primzahl, $b = p^{a}$ und $x = p^{c}$. Gesucht ist die Hochzahl $k$ mit $b^{k} = p^{a k} = p^{c}$, also $a \cdot k = c$: Die Hochzahl der Zahl steht oben, die der Basis unten.`,
      short: r`$b = p^{a}$, $x = p^{c}$: $b^{k} = x$ heißt $a \cdot k = c$.`,
    },
  },
  {
    id: 'log-wert-hoch1',
    step: 'zahlen',
    name: 'Die Hochzahl vergessen',
    wrongFormula: r`\ln e^{3} = 1`,
    why: {
      detailed: r`$\log_{b} b = 1$ gilt nur für die Basis selbst. Steht eine Potenz der Basis im Logarithmus, fragt er nach ihrer Hochzahl: $\log_{b} b^{k} = k$.`,
      short: r`$\log_{b} b^{k} = k$, nicht $1$.`,
    },
  },
  {
    id: 'log-wert-e',
    step: 'zahlen',
    name: r`$\ln e$ mit $\ln 1$ verwechselt`,
    wrongFormula: r`\ln e = 0`,
    why: {
      detailed: r`$\ln 1 = 0$, weil $e^{0} = 1$. Bei $\ln e$ lautet die Frage: Mit welcher Hochzahl wird $e$ zu $e$?`,
      short: r`$\ln 1 = 0$, aber bei $\ln e$ ist die Hochzahl von $e$ gesucht.`,
    },
  },
  // --- Zerlegen ---
  {
    id: 'log-zer-mal',
    step: 'zerlegen',
    name: 'Logarithmus eines Produkts als Produkt der Logarithmen',
    wrongFormula: r`\ln(x y) = \ln x \cdot \ln y`,
    why: {
      detailed: r`Aus dem Produkt im Logarithmus wird eine **Summe**: $\log(u \cdot v) = \log u + \log v$. Der Grund: Beim Malnehmen von Potenzen werden die Hochzahlen addiert, und der Logarithmus ist die Hochzahl.`,
      short: r`$\log(u \cdot v) = \log u + \log v$: Aus mal wird plus.`,
    },
  },
  {
    id: 'log-zer-bruch',
    step: 'zerlegen',
    name: 'Logarithmus eines Bruchs als Bruch der Logarithmen',
    wrongFormula: r`\ln\frac{x}{y} = \frac{\ln x}{\ln y}`,
    why: {
      detailed: r`Aus dem Bruch im Logarithmus wird eine **Differenz**: $\log\frac{u}{v} = \log u - \log v$. Einen Bruch aus zwei Logarithmen gibt es nur beim Basiswechsel.`,
      short: r`$\log\frac{u}{v} = \log u - \log v$: Aus geteilt wird minus.`,
    },
  },
  {
    id: 'log-zer-plus',
    step: 'zerlegen',
    name: 'Den Nenner mit Plus statt Minus',
    wrongFormula: r`\ln\frac{x}{y} = \ln x + \ln y`,
    why: {
      detailed: r`Was im Nenner steht, wird **abgezogen**: $\log\frac{u}{v} = \log u - \log v$. Mit Plus stünde da der Logarithmus des Produkts $u \cdot v$.`,
      short: r`Der Nenner wird abgezogen: $\log\frac{u}{v} = \log u - \log v$.`,
    },
  },
  {
    id: 'log-zer-nenner',
    step: 'zerlegen',
    name: 'Minus nur beim ersten Faktor im Nenner',
    wrongFormula: r`\ln\frac{x}{y z} = \ln x - \ln y + \ln z`,
    why: {
      detailed: r`Jeder Faktor im Nenner bekommt ein Minus: $\log\frac{u}{v w} = \log u - \log v - \log w$, denn $\log(v w) = \log v + \log w$ wird als Ganzes abgezogen.`,
      short: r`$\log\frac{u}{v w} = \log u - \log v - \log w$.`,
    },
  },
  // --- Hochzahl vorziehen ---
  {
    id: 'log-pot-hoch',
    step: 'vorziehen',
    name: 'Hochzahl oder Wurzel auf den Logarithmus gezogen',
    wrongFormula: r`\ln x^{3} = \left(\ln x\right)^{3}`,
    why: {
      detailed: r`Die Hochzahl kommt als **Faktor** vor den Logarithmus: $\log u^{k} = k \cdot \log u$, ebenso eine Wurzel als Bruch: $\log\sqrt[n]{u} = \frac{1}{n}\log u$. $\left(\log u\right)^{k}$ oder $\sqrt{\log u}$ ist etwas anderes: Da wird der Logarithmus selbst potenziert.`,
      short: r`$\log u^{k} = k \cdot \log u$, nicht $\left(\log u\right)^{k}$.`,
    },
  },
  {
    id: 'log-pot-faktor',
    step: 'vorziehen',
    name: 'Die Hochzahl in den Logarithmus malgenommen',
    wrongFormula: r`\ln x^{3} = \ln(3x)`,
    why: {
      detailed: r`$u^{k}$ heißt $u$ $k$-mal mit sich selbst malgenommen, nicht $k \cdot u$. Die Hochzahl kommt als Faktor **vor** den Logarithmus: $\log u^{k} = k \cdot \log u$.`,
      short: r`$\log u^{k} = k \cdot \log u$: Die Hochzahl kommt vor den Logarithmus.`,
    },
  },
  {
    id: 'log-pot-wurzel',
    step: 'vorziehen',
    name: 'Wurzelexponent als Faktor statt im Nenner',
    wrongFormula: r`\ln\sqrt{x} = 2\ln x`,
    why: {
      detailed: r`Eine Wurzel ist eine Potenz mit Bruch-Hochzahl: $\sqrt[n]{u^{m}} = u^{\frac{m}{n}}$. Vor den Logarithmus kommt also $\frac{m}{n}$, der Wurzelexponent steht im **Nenner**.`,
      short: r`$\log\sqrt[n]{u^{m}} = \frac{m}{n}\log u$: Der Wurzelexponent steht im Nenner.`,
    },
  },
  {
    id: 'log-pot-hochzahl',
    step: 'vorziehen',
    name: 'Die Hochzahl unter der Wurzel vergessen',
    wrongFormula: r`\ln\sqrt[3]{x^{2}} = \frac{1}{3}\ln x`,
    why: {
      detailed: r`Unter der Wurzel steht eine Potenz: $\sqrt[n]{u^{m}} = u^{\frac{m}{n}}$. Vor den Logarithmus kommt $\frac{m}{n}$, mit der Hochzahl $m$ im Zähler.`,
      short: r`$\log\sqrt[n]{u^{m}} = \frac{m}{n}\log u$, mit $m$ im Zähler.`,
    },
  },
  // --- Klammer auflösen ---
  {
    id: 'log-aus-teil',
    step: 'ausmultiplizieren',
    name: 'Nur den ersten Summanden in der Klammer malgenommen',
    wrongFormula: r`\frac{1}{2}\left(\ln x - \ln y\right) = \frac{1}{2}\ln x - \ln y`,
    why: {
      detailed: r`Der Faktor vor der Klammer gilt für **jeden** Summanden in der Klammer: $c\,(a + b) = c\,a + c\,b$.`,
      short: r`$c\,(a + b) = c\,a + c\,b$: jeder Summand.`,
    },
  },
  {
    id: 'log-aus-zahl',
    step: 'ausmultiplizieren',
    name: 'Die Zahl in der Klammer nicht malgenommen',
    wrongFormula: r`\frac{1}{2}\left(3\ln x - 1\right) = \frac{3}{2}\ln x - 1`,
    why: {
      detailed: r`Auch die Zahl in der Klammer wird mit dem Faktor davor malgenommen: $c\,(a \log u + d) = c\,a \log u + c\,d$.`,
      short: r`Auch die Zahl in der Klammer: $c\,(a \log u + d) = c\,a \log u + c\,d$.`,
    },
  },
  {
    id: 'log-aus-minus',
    step: 'ausmultiplizieren',
    name: 'Minus vor der Klammer nur beim ersten Summanden',
    wrongFormula: r`-2\left(\ln x + \ln y\right) = -2\ln x + 2\ln y`,
    why: {
      detailed: r`Ein Minus vor der Klammer dreht **jedes** Vorzeichen in der Klammer um: $-c\,(a + b) = -c\,a - c\,b$.`,
      short: r`$-c\,(a + b) = -c\,a - c\,b$: jedes Vorzeichen dreht sich um.`,
    },
  },
  // --- gleiche Logarithmen zusammenfassen ---
  {
    id: 'log-sam-vorzeichen',
    step: 'sammeln',
    name: 'Beim Zusammenfassen das Minus übersehen',
    wrongFormula: r`3\ln x - 2\ln x = 5\ln x`,
    why: {
      detailed: r`Gleiche Logarithmen fasst man wie gleichartige Terme zusammen, mit ihren Vorzeichen: $a \log u - b \log u = (a - b)\log u$.`,
      short: r`$a \log u - b \log u = (a - b)\log u$.`,
    },
  },
  {
    id: 'log-sam-mal',
    step: 'sammeln',
    name: 'Die Faktoren malgenommen statt addiert',
    wrongFormula: r`3\ln x + 2\ln x = 6\ln x`,
    why: {
      detailed: r`Gleiche Logarithmen werden wie gleichartige Terme addiert: $a \log u + b \log u = (a + b)\log u$, so wie bei $a\,u + b\,u = (a + b)\,u$.`,
      short: r`$a \log u + b \log u = (a + b)\log u$: Faktoren addieren.`,
    },
  },
  {
    id: 'log-sam-bruch',
    step: 'sammeln',
    name: 'Bei den Brüchen vor den Logarithmen Zähler und Nenner addiert',
    wrongFormula: r`\frac{1}{2}\ln x + \frac{1}{3}\ln x = \frac{2}{5}\ln x`,
    why: {
      detailed: r`Brüche addiert man erst, wenn sie denselben Nenner haben: $\frac{a}{b} + \frac{c}{d} = \frac{a \cdot d + c \cdot b}{b \cdot d}$. Zähler und Nenner einzeln zu addieren ergibt einen anderen Wert.`,
      short: r`Erst gleichnamig machen: $\frac{a}{b} + \frac{c}{d} = \frac{a d + c b}{b d}$.`,
    },
  },
  // --- Zahl als Logarithmus ---
  {
    id: 'log-als-zahl',
    step: 'alslog',
    name: 'Die Zahl selbst in den Logarithmus geschrieben',
    wrongFormula: r`2 = \lg 2`,
    why: {
      detailed: r`Eine Zahl $k$ ist der Logarithmus der **Potenz** $b^{k}$: $k = \log_{b} b^{k}$. Bei $\lg$ ist die Basis $b = 10$, bei $\ln$ ist sie $e$.`,
      short: r`$k = \log_{b} b^{k}$: In den Logarithmus kommt die Potenz der Basis.`,
    },
  },
  {
    id: 'log-als-mal',
    step: 'alslog',
    name: 'Basis mal Zahl statt Basis hoch Zahl',
    wrongFormula: r`2 = \lg 20`,
    why: {
      detailed: r`In den Logarithmus kommt die Basis **hoch** die Zahl: $k = \log_{b} b^{k}$. Mit $b \cdot k$ stünde da $\log_{b}(b \cdot k) = 1 + \log_{b} k$.`,
      short: r`$k = \log_{b} b^{k}$, nicht $\log_{b}(b \cdot k)$.`,
    },
  },
  // --- Faktor als Hochzahl ---
  {
    id: 'log-hin-faktor',
    step: 'hineinziehen',
    name: 'Den Faktor in den Logarithmus malgenommen',
    wrongFormula: r`2\ln x = \ln(2x)`,
    why: {
      detailed: r`Ein Faktor vor dem Logarithmus wird zur **Hochzahl**: $k \cdot \log u = \log u^{k}$. Mit $\log(k \cdot u)$ stünde da $\log k + \log u$.`,
      short: r`$k \cdot \log u = \log u^{k}$: Der Faktor wird zur Hochzahl.`,
    },
  },
  {
    id: 'log-hin-hoch',
    step: 'hineinziehen',
    name: 'Den Faktor als Hochzahl auf den Logarithmus gesetzt',
    wrongFormula: r`3\ln x = \left(\ln x\right)^{3}`,
    why: {
      detailed: r`Der Faktor wird zur Hochzahl **im** Logarithmus: $k \cdot \log u = \log u^{k}$. $\left(\log u\right)^{k}$ wäre der ganze Logarithmus $k$-mal mit sich selbst malgenommen.`,
      short: r`$k \cdot \log u = \log u^{k}$: Die Hochzahl gehört zu $u$.`,
    },
  },
  {
    id: 'log-hin-wurzel',
    step: 'hineinziehen',
    name: 'Bruch als Hochzahl: Zähler und Nenner vertauscht',
    wrongFormula: r`\frac{1}{2}\ln x = \ln x^{2}`,
    why: {
      detailed: r`Auch ein Bruch wird zur Hochzahl: $\frac{m}{n}\log u = \log u^{\frac{m}{n}} = \log\sqrt[n]{u^{m}}$. Der Nenner wird zum Wurzelexponenten.`,
      short: r`$\frac{m}{n}\log u = \log\sqrt[n]{u^{m}}$: Der Nenner wird zum Wurzelexponenten.`,
    },
  },
  {
    id: 'log-hin-hochzahl',
    step: 'hineinziehen',
    name: 'Den Zähler des Bruchs vergessen',
    wrongFormula: r`\frac{2}{3}\ln x = \ln\sqrt[3]{x}`,
    why: {
      detailed: r`Der ganze Bruch wird zur Hochzahl: $\frac{m}{n}\log u = \log\sqrt[n]{u^{m}}$. Der Zähler $m$ bleibt als Hochzahl unter der Wurzel.`,
      short: r`$\frac{m}{n}\log u = \log\sqrt[n]{u^{m}}$, mit $m$ unter der Wurzel.`,
    },
  },
  // --- zu einem Logarithmus ---
  {
    id: 'log-zus-summe',
    step: 'zusammenfassen',
    name: 'Summe der Logarithmen als Logarithmus der Summe',
    wrongFormula: r`\ln x + \ln y = \ln(x + y)`,
    why: {
      detailed: r`Aus der Summe von Logarithmen wird der Logarithmus des **Produkts**, aus der Differenz der eines Bruchs: $\log u + \log v = \log(u \cdot v)$, $\log u - \log v = \log\frac{u}{v}$. Für $\log(u + v)$ gibt es kein Gesetz.`,
      short: r`$\log u + \log v = \log(u \cdot v)$, nicht $\log(u + v)$.`,
    },
  },
  {
    id: 'log-zus-minus',
    step: 'zusammenfassen',
    name: 'Den abgezogenen Logarithmus in den Zähler geschrieben',
    wrongFormula: r`\ln x - \ln y = \ln(x y)`,
    why: {
      detailed: r`Ein abgezogener Logarithmus gehört in den **Nenner**: $\log u - \log v = \log\frac{u}{v}$.`,
      short: r`$\log u - \log v = \log\frac{u}{v}$: Was abgezogen wird, kommt in den Nenner.`,
    },
  },
  {
    id: 'log-zus-nenner',
    step: 'zusammenfassen',
    name: 'Nach dem Minus alles in den Nenner',
    wrongFormula: r`\ln x - \ln y + \ln z = \ln\frac{x}{y z}`,
    why: {
      detailed: r`Das Minus gilt nur für den Logarithmus direkt dahinter. Was mit Plus dazukommt, gehört in den Zähler: $\log u - \log v + \log w = \log\frac{u \cdot w}{v}$.`,
      short: r`Das Minus gilt nur für den nächsten Logarithmus: $\log u - \log v + \log w = \log\frac{u w}{v}$.`,
    },
  },
  {
    id: 'log-zus-bruch',
    step: 'zusammenfassen',
    name: 'Differenz der Logarithmen als Bruch der Logarithmen',
    wrongFormula: r`\ln x - \ln y = \frac{\ln x}{\ln y}`,
    why: {
      detailed: r`Die Differenz zweier Logarithmen ist der Logarithmus eines Bruchs: $\log u - \log v = \log\frac{u}{v}$. Der Bruch steht **im** Logarithmus, nicht zwischen zwei Logarithmen.`,
      short: r`$\log u - \log v = \log\frac{u}{v}$: Der Bruch steht im Logarithmus.`,
    },
  },
  // --- Potenz aufteilen ---
  {
    id: 'log-auf-summe',
    step: 'aufteilen',
    name: 'Summe in der Hochzahl als Summe von Potenzen',
    wrongFormula: r`e^{\ln x + 2} = e^{\ln x} + e^{2}`,
    why: {
      detailed: r`Eine Summe in der Hochzahl wird zu einem **Produkt** von Potenzen, eine Differenz zu einem Bruch: $b^{m + k} = b^{m} \cdot b^{k}$, $b^{m - k} = \frac{b^{m}}{b^{k}}$.`,
      short: r`$b^{m + k} = b^{m} \cdot b^{k}$: Aus plus in der Hochzahl wird mal.`,
    },
  },
  {
    id: 'log-auf-minus',
    step: 'aufteilen',
    name: 'Minus in der Hochzahl übersehen',
    wrongFormula: r`e^{\ln x - \ln y} = e^{\ln x} \cdot e^{\ln y}`,
    why: {
      detailed: r`Ein Minus in der Hochzahl heißt teilen: $b^{m - k} = \frac{b^{m}}{b^{k}}$. Die Potenz mit dem abgezogenen Teil gehört in den Nenner.`,
      short: r`$b^{m - k} = \frac{b^{m}}{b^{k}}$: Der abgezogene Teil kommt in den Nenner.`,
    },
  },
  // --- Potenz und Logarithmus ---
  {
    id: 'log-umk-faktor',
    step: 'umkehr',
    name: 'Den Faktor vor dem Logarithmus mit malgenommen',
    wrongFormula: r`e^{2\ln x} = 2x`,
    why: {
      detailed: r`Der Faktor vor dem Logarithmus wird zur **Hochzahl**: $b^{k \log_{b} u} = \left(b^{\log_{b} u}\right)^{k} = u^{k}$.`,
      short: r`$b^{k \log_{b} u} = u^{k}$: Der Faktor wird zur Hochzahl.`,
    },
  },
  {
    id: 'log-umk-wurzel',
    step: 'umkehr',
    name: 'Bruch vor dem Logarithmus: Zähler und Nenner vertauscht',
    wrongFormula: r`e^{\frac{1}{2}\ln x} = x^{2}`,
    why: {
      detailed: r`Auch ein Bruch vor dem Logarithmus wird zur Hochzahl: $b^{\frac{m}{n}\log_{b} u} = u^{\frac{m}{n}} = \sqrt[n]{u^{m}}$. Der Nenner wird zum Wurzelexponenten.`,
      short: r`$b^{\frac{m}{n}\log_{b} u} = \sqrt[n]{u^{m}}$: Der Nenner wird zum Wurzelexponenten.`,
    },
  },
  {
    id: 'log-umk-produkt',
    step: 'umkehr',
    name: 'Das Produkt in der Hochzahl wie eine Summe aufgeteilt',
    wrongFormula: r`e^{2\ln x} = e^{2} \cdot x`,
    why: {
      detailed: r`Aufteilen in ein Produkt darf man nur eine **Summe** in der Hochzahl: $b^{m + k} = b^{m} \cdot b^{k}$. Ein Produkt in der Hochzahl heißt Potenz einer Potenz: $b^{k \log_{b} u} = \left(b^{\log_{b} u}\right)^{k} = u^{k}$.`,
      short: r`$b^{k \log_{b} u} = \left(b^{\log_{b} u}\right)^{k}$, nicht $b^{k} \cdot u$.`,
    },
  },
  {
    id: 'log-umk-potenz',
    step: 'umkehr',
    name: 'Potenz als Produkt gerechnet',
    wrongFormula: r`10^{2} = 20`,
    why: {
      detailed: r`$b^{k}$ heißt $b$ $k$-mal mit sich selbst malgenommen, nicht $b \cdot k$. Bei $e^{k}$ bleibt die Potenz einfach stehen.`,
      short: r`$b^{k} = b \cdot b \cdot \ldots \cdot b$, nicht $b \cdot k$.`,
    },
  },
]

export function logErrorRule(id: string): LogErrorRule {
  const rule = LOG_ERROR_RULES.find((x) => x.id === id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
