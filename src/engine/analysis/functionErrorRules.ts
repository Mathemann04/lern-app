import type { Explanation } from '../explain/texts.ts'

// Typische Fehler der Tätigkeit „Funktionen“ (M13 Schritt 5a-1, Baustein „Umkehrfunktion“; Katalog in docs/PLAN-M13.md).
// Vorsilbe „fkt-“. Der Text nennt den Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts.

export type FunctionErrorRule = {
  readonly id: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

const r = String.raw

export const FUNCTION_ERROR_RULES: readonly FunctionErrorRule[] = [
  // ---------------------------------------------------------------- Auflösen: Summen, Faktoren, Brüche
  {
    id: 'fkt-move-sign',
    name: 'Beim Herüberbringen das Vorzeichen nicht gewechselt',
    wrongFormula: r`y = 2x + 3 \;\Rightarrow\; x = \frac{y + 3}{2}`,
    why: {
      detailed: r`Eine Zahl, die auf der einen Seite **addiert** wird, wird auf der anderen Seite **abgezogen** (und umgekehrt): Du rechnest auf beiden Seiten dasselbe. Aus $y = 2x + 3$ wird durch „$-3$“ also $y - 3 = 2x$.`,
      short: r`Gegenrechnung: Aus $+3$ wird $-3$.`,
    },
  },
  {
    id: 'fkt-divide-part',
    name: 'Nur einen Teil durch den Faktor geteilt',
    wrongFormula: r`y = 2x + 3 \;\Rightarrow\; x = \frac{y}{2} - 3`,
    why: {
      detailed: r`Mache die Rechnungen in **umgekehrter Reihenfolge** rückgängig: Bei $2x + 3$ wird erst mal 2 genommen, dann 3 addiert. Rückwärts also erst $-3$, dann durch 2 teilen, und zwar die **ganze** Seite. Wer zuerst teilt, muss auch die 3 durch 2 teilen.`,
      short: r`Erst die Zahl herüber, dann die ganze Seite teilen.`,
    },
  },
  {
    id: 'fkt-mult-div',
    name: 'Malgenommen statt geteilt',
    wrongFormula: r`y = 2x + 3 \;\Rightarrow\; x = 2(y - 3)`,
    why: {
      detailed: r`Steht ein Faktor vor der gesuchten Größe, wird er durch **Teilen** rückgängig gemacht, nicht durch Malnehmen. Prüfe: Setzt du dein Ergebnis in die Gleichung ein, muss wieder $y$ herauskommen.`,
      short: r`Einen Faktor durch Teilen rückgängig machen.`,
    },
  },
  {
    id: 'fkt-divide-sign',
    name: 'Das Minus vor der gesuchten Größe vergessen',
    wrongFormula: r`y = 5 - 2x \;\Rightarrow\; x = \frac{y - 5}{2}`,
    why: {
      detailed: r`Vor der gesuchten Größe steht ein **negativer** Faktor (hier mit dem Minus davor). Teilst du durch ihn, wechseln alle Vorzeichen auf der anderen Seite. Teile also durch die Zahl **mit** ihrem Minus.`,
      short: r`Durch den Faktor mit seinem Minus teilen.`,
    },
  },
  {
    id: 'fkt-recip-flip',
    name: 'Zähler und Nenner vertauscht',
    wrongFormula: r`y = \frac{3}{x - 1} \;\Rightarrow\; x - 1 = \frac{y}{3}`,
    why: {
      detailed: r`Aus $y = \frac{c}{u}$ folgt durch Malnehmen mit $u$ und Teilen durch $y$: $u = \frac{c}{y}$. Die Zahl $c$ bleibt **im Zähler**; nur $u$ und $y$ tauschen die Plätze.`,
      short: r`Aus $y = \frac{c}{u}$ folgt $u = \frac{c}{y}$.`,
    },
  },
  {
    id: 'fkt-recip-mult',
    name: 'Mit dem Zähler malgenommen statt durch $y$ geteilt',
    wrongFormula: r`y = \frac{3}{x - 1} \;\Rightarrow\; x - 1 = 3y`,
    why: {
      detailed: r`Die gesuchte Größe steht **im Nenner**. Bringe sie mit Malnehmen nach oben: $y \cdot u = c$, dann teile durch $y$. Malnehmen mit dem Zähler macht den Bruch nicht rückgängig.`,
      short: r`Nenner hochholen, dann durch $y$ teilen.`,
    },
  },
  {
    id: 'fkt-recip-terms',
    name: 'Kehrwert einer Summe gliedweise gebildet',
    wrongFormula: r`x - 1 = \frac{3}{y - 2} \;\Rightarrow\; x - 1 = \frac{3}{y} - \frac{3}{2}`,
    why: {
      detailed: r`Ein Bruch mit einer **Summe im Nenner** lässt sich nicht aufteilen: $\frac{c}{a + b} \ne \frac{c}{a} + \frac{c}{b}$. Aufteilen darfst du nur eine Summe **im Zähler**. Lass den Nenner als Ganzes stehen.`,
      short: r`$\frac{c}{a + b} \ne \frac{c}{a} + \frac{c}{b}$.`,
    },
  },
  {
    id: 'fkt-mult-part',
    name: 'Nur einen Summanden mit dem Nenner malgenommen',
    wrongFormula: r`y = \frac{2x + 1}{x - 3} \;\Rightarrow\; yx - 3 = 2x + 1`,
    why: {
      detailed: r`Beim Malnehmen mit dem Nenner wird $y$ mit dem **ganzen** Nenner malgenommen: Setze den Nenner in Klammern, $y(x - 3)$, und multipliziere dann jeden Summanden aus.`,
      short: r`$y$ mal den ganzen Nenner, mit Klammer.`,
    },
  },
  {
    id: 'fkt-den-divided',
    name: 'Durch den Nenner geteilt statt mit ihm malgenommen',
    wrongFormula: r`y = \frac{2x + 1}{x - 3} \;\Rightarrow\; \frac{y}{x - 3} = 2x + 1`,
    why: {
      detailed: r`Ein Nenner verschwindet durch **Malnehmen**: Nimm beide Seiten mit dem ganzen Nenner mal. Dann steht links $y$ mal den Nenner (in Klammern) und rechts nur noch der Zähler. Teilen durch den Nenner macht den Bruch nicht rückgängig, sondern fügt einen zweiten hinzu.`,
      short: r`Mit dem Nenner malnehmen, nicht durch ihn teilen.`,
    },
  },
  {
    id: 'fkt-factor-bracket',
    name: 'Beim Ausklammern die Klammer vergessen',
    wrongFormula: r`yx - 2x = 3y + 1 \;\Rightarrow\; x \cdot y - 2 = 3y + 1`,
    why: {
      detailed: r`Ausklammern heißt: $yx - 2x = x(y - 2)$. Die Klammer gehört dazu, denn **beide** Summanden enthalten $x$. Ohne Klammer stünde da etwas anderes.`,
      short: r`$yx - 2x = x(y - 2)$ mit Klammer.`,
    },
  },
  // ---------------------------------------------------------------- e-Funktion und Logarithmus
  {
    id: 'fkt-ln-sum',
    name: 'Logarithmus einer Summe zerlegt',
    wrongFormula: r`y = e^{x} + 2 \;\Rightarrow\; x = \ln y - \ln 2`,
    why: {
      detailed: r`Logarithmiere erst, wenn $e^{\ldots}$ **allein** auf einer Seite steht. Den Logarithmus einer Summe kann man nicht zerlegen: $\ln(a + b) \ne \ln a + \ln b$. Bringe also zuerst die Zahl auf die andere Seite.`,
      short: r`Erst $e^{\ldots}$ allein stellen, dann logarithmieren.`,
    },
  },
  {
    id: 'fkt-exp-sum',
    name: 'e hoch einer Summe gliedweise genommen',
    wrongFormula: r`\ln x = y - 2 \;\Rightarrow\; x = e^{y} - e^{2}`,
    why: {
      detailed: r`$e$ hoch einer Summe ist ein **Produkt**, keine Summe: $e^{a + b} = e^{a} \cdot e^{b}$, und $e^{a - b} = \frac{e^{a}}{e^{b}}$. Am einfachsten lässt du den ganzen Exponenten zusammen stehen.`,
      short: r`$e^{a - b} = \frac{e^{a}}{e^{b}}$, nicht $e^{a} - e^{b}$.`,
    },
  },
  {
    id: 'fkt-divide-by-e',
    name: 'Durch $e$ geteilt statt logarithmiert',
    wrongFormula: r`e^{2x} = y \;\Rightarrow\; 2x = \frac{y}{e}`,
    why: {
      detailed: r`In $e^{u}$ ist $e$ **kein Faktor**, sondern die Basis einer Potenz. Rückgängig macht sie der natürliche Logarithmus: $\ln\left(e^{u}\right) = u$. Logarithmiere also beide Seiten.`,
      short: r`$e^{u} = w \;\Rightarrow\; u = \ln w$.`,
    },
  },
  {
    id: 'fkt-times-e',
    name: 'Mit $e$ malgenommen statt $e$ hoch',
    wrongFormula: r`\ln(x + 1) = y \;\Rightarrow\; x + 1 = e \cdot y`,
    why: {
      detailed: r`Den Logarithmus macht die e-Funktion rückgängig: Nimm $e$ **hoch** beide Seiten, $e^{\ln u} = u$. Mit $e$ malnehmen hilft nicht, $\ln$ ist kein Faktor.`,
      short: r`$\ln u = w \;\Rightarrow\; u = e^{w}$.`,
    },
  },
  {
    id: 'fkt-ln-quotient',
    name: '$\\ln\\frac{a}{b}$ als $\\frac{\\ln a}{\\ln b}$ geschrieben',
    wrongFormula: r`e^{x} = \frac{y + 1}{y} \;\Rightarrow\; x = \frac{\ln(y + 1)}{\ln y}`,
    why: {
      detailed: r`Der Logarithmus eines Bruchs ist eine **Differenz**: $\ln\frac{a}{b} = \ln a - \ln b$, kein Bruch aus Logarithmen. Am sichersten lässt du $\ln\left(\frac{a}{b}\right)$ als Ganzes stehen.`,
      short: r`$\ln\frac{a}{b} = \ln a - \ln b$.`,
    },
  },
  // ---------------------------------------------------------------- Wurzeln und Potenzen
  {
    id: 'fkt-same-op',
    name: 'Noch einmal dieselbe Rechnung statt ihrer Umkehrung',
    wrongFormula: r`\sqrt{x - 1} = y \;\Rightarrow\; x - 1 = \sqrt{y}`,
    why: {
      detailed: r`Jede Rechnung wird durch ihre **Gegenrechnung** rückgängig gemacht: Wurzel durch Quadrieren, Quadrat durch Wurzelziehen, hoch 3 durch die dritte Wurzel, $e^{\ldots}$ durch $\ln$ und $\ln$ durch $e^{\ldots}$. Dieselbe Rechnung noch einmal macht nichts rückgängig.`,
      short: r`Gegenrechnung nehmen, nicht dieselbe Rechnung.`,
    },
  },
  {
    id: 'fkt-power-factor',
    name: 'Mit der Hochzahl malgenommen oder geteilt',
    wrongFormula: r`(x - 1)^3 = y \;\Rightarrow\; x - 1 = \frac{y}{3}`,
    why: {
      detailed: r`Eine Hochzahl ist kein Faktor: $u^3$ heißt $u \cdot u \cdot u$, nicht $3u$. Eine Potenz macht die passende **Wurzel** rückgängig, eine Wurzel das passende **Potenzieren**: $u^3 = w \Rightarrow u = \sqrt[3]{w}$, $\sqrt{u} = w \Rightarrow u = w^2$.`,
      short: r`Hochzahl nicht als Faktor: Wurzel bzw. Potenz nehmen.`,
    },
  },
  {
    id: 'fkt-power-terms',
    name: 'Quadrat, Potenz oder Wurzel gliedweise genommen',
    wrongFormula: r`\sqrt{x} = y - 3 \;\Rightarrow\; x = y^2 - 9`,
    why: {
      detailed: r`Quadrieren, hoch 3 nehmen und Wurzelziehen wirken auf die **ganze Seite**, nicht auf jeden Summanden: $(a - b)^2 = a^2 - 2ab + b^2$, und $\sqrt[3]{a + b} \ne \sqrt[3]{a} + \sqrt[3]{b}$. Setze die Seite in Klammern.`,
      short: r`$(a - b)^2 \ne a^2 - b^2$: Klammer um die ganze Seite.`,
    },
  },
  {
    id: 'fkt-both-signs',
    name: 'Beide Vorzeichen der Wurzel behalten',
    wrongFormula: r`(x - 2)^2 = y - 1,\ x \ge 2 \;\Rightarrow\; x - 2 = \pm\sqrt{y - 1}`,
    why: {
      detailed: r`Aus $u^2 = w$ folgt zunächst $u = \pm\sqrt{w}$. Für die Umkehrfunktion entscheidet der **Definitionsbereich** von $f$, welches Vorzeichen gilt: Ist dort $u \ge 0$, bleibt nur $+\sqrt{w}$, bei $u \le 0$ nur $-\sqrt{w}$. Eine Funktion hat zu jedem $x$ genau einen Wert.`,
      short: r`Der Definitionsbereich wählt ein Vorzeichen.`,
    },
  },
  {
    id: 'fkt-wrong-branch',
    name: 'Das falsche Vorzeichen der Wurzel gewählt',
    wrongFormula: r`(x - 2)^2 = y - 1,\ x \ge 2 \;\Rightarrow\; x - 2 = -\sqrt{y - 1}`,
    why: {
      detailed: r`Welches Vorzeichen gilt, sagt der Definitionsbereich: Für $x \ge c$ ist $x - c \ge 0$, also $x - c = +\sqrt{\ldots}$; für $x \le c$ ist $x - c \le 0$, also $x - c = -\sqrt{\ldots}$. Prüfe mit einem Wert aus dem Definitionsbereich.`,
      short: r`Vorzeichen aus dem Definitionsbereich ablesen.`,
    },
  },
  // ---------------------------------------------------------------- Umkehrfunktion
  {
    id: 'fkt-not-swapped',
    name: '$x$ und $y$ nicht vertauscht',
    wrongFormula: r`f^{-1}(x) = \frac{y - 3}{2}`,
    why: {
      detailed: r`Nach dem Auflösen steht $x$ als Funktion von $y$ da. Für die Umkehrfunktion schreibst du die Variable wieder als $x$: **vertausche** $x$ und $y$. Erst dann ist es eine Funktion $f^{-1}(x)$.`,
      short: r`Zum Schluss $x$ und $y$ vertauschen.`,
    },
  },
  {
    id: 'fkt-recip-inverse',
    name: 'Umkehrfunktion mit dem Kehrwert verwechselt',
    wrongFormula: r`f(x) = 2x + 3 \;\Rightarrow\; f^{-1}(x) = \frac{1}{2x + 3}`,
    why: {
      detailed: r`Die hochgestellte $-1$ bei $f^{-1}$ heißt **Umkehrfunktion**, nicht Kehrwert: $f^{-1}$ macht $f$ rückgängig, $f^{-1}(f(x)) = x$. Der Kehrwert $\frac{1}{f(x)}$ ist etwas anderes. Ebenso ist $\ln$ die Umkehrfunktion von $e^{x}$, nicht $\frac{1}{e^{x}}$.`,
      short: r`$f^{-1}$ ist die Umkehrfunktion, nicht $\frac{1}{f}$.`,
    },
  },
  {
    id: 'fkt-mirror-x',
    name: 'An der $x$-Achse gespiegelt statt an $y = x$',
    wrongFormula: r`f(x) = 2x + 3 \;\Rightarrow\; f^{-1}(x) = -(2x + 3)`,
    why: {
      detailed: r`Den Graphen der Umkehrfunktion erhältst du durch Spiegeln an der **Winkelhalbierenden** $y = x$: Aus dem Punkt $(a \mid b)$ wird $(b \mid a)$. Das Minus vor $f$ spiegelt nur an der $x$-Achse. Rechnerisch: nach $x$ auflösen und $x$ und $y$ vertauschen.`,
      short: r`Spiegeln an $y = x$, nicht an der $x$-Achse.`,
    },
  },
  {
    id: 'fkt-swap-domains',
    name: 'Definitions- und Wertebereich nicht getauscht',
    wrongFormula: r`D_{f^{-1}} = D_f,\quad W_{f^{-1}} = W_f`,
    why: {
      detailed: r`Die Umkehrfunktion vertauscht die Rollen von $x$ und $y$: Was bei $f$ herauskommt, setzt man bei $f^{-1}$ ein. Darum gilt $D_{f^{-1}} = W_f$ und $W_{f^{-1}} = D_f$.`,
      short: r`$D_{f^{-1}} = W_f$, $W_{f^{-1}} = D_f$.`,
    },
  },
  {
    id: 'fkt-domain-formula',
    name: 'Definitionsbereich aus der Formel der Umkehrfunktion bestimmt',
    wrongFormula: r`f(x) = \sqrt{x} + 1\colon\ f^{-1}(x) = (x - 1)^2,\ D_{f^{-1}} = \mathbb{R}`,
    why: {
      detailed: r`Die Formel der Umkehrfunktion ist oft für mehr Zahlen definiert, als $f$ als Werte annimmt (beim Quadrieren gehen Bedingungen verloren). Maßgeblich ist $D_{f^{-1}} = W_f$: Nur Werte, die $f$ wirklich annimmt, lassen sich zurückrechnen.`,
      short: r`$D_{f^{-1}} = W_f$, nicht aus der Formel.`,
    },
  },
  // ---------------------------------------------------------------- Definitionsbereich
  {
    id: 'fkt-dom-ln-closed',
    name: '$\\ge$ statt $>$ beim Logarithmus',
    wrongFormula: r`\ln(x - 2)\colon\ D = \left[2, \infty\right[`,
    why: {
      detailed: r`Der Logarithmus ist nur für **positive** Zahlen definiert: Das Argument muss $> 0$ sein, nicht $\ge 0$, denn $\ln 0$ gibt es nicht. Die Grenze gehört also nicht dazu (offene Klammer).`,
      short: r`$\ln$: Argument $> 0$, Grenze ausgeschlossen.`,
    },
  },
  {
    id: 'fkt-dom-root-open',
    name: '$>$ statt $\\ge$ bei der Wurzel',
    wrongFormula: r`\sqrt{x - 2}\colon\ D = \left]2, \infty\right[`,
    why: {
      detailed: r`Unter einer (geraden) Wurzel darf auch $0$ stehen: $\sqrt{0} = 0$. Die Bedingung heißt also Radikand $\ge 0$, die Grenze gehört dazu (geschlossene Klammer).`,
      short: r`Wurzel: Radikand $\ge 0$, Grenze gehört dazu.`,
    },
  },
  {
    id: 'fkt-dom-side',
    name: 'Ungleichung falsch herum gelöst',
    wrongFormula: r`\ln(3 - x)\colon\ D = \left]3, \infty\right[`,
    why: {
      detailed: r`Schreibe die Bedingung auf und löse sie Schritt für Schritt. Teilst oder multiplizierst du eine Ungleichung mit einer **negativen** Zahl, dreht sich das Zeichen um: $3 - x > 0 \Leftrightarrow x < 3$. Prüfe mit einer Zahl aus deinem Bereich.`,
      short: r`Mal eine negative Zahl dreht das Zeichen.`,
    },
  },
  {
    id: 'fkt-dom-gap',
    name: 'Bedingung für den Nenner vergessen',
    wrongFormula: r`\frac{2}{\ln x}\colon\ D = \left]0, \infty\right[`,
    why: {
      detailed: r`Jede Bedingung zählt: Argument eines Logarithmus $> 0$, Radikand $\ge 0$ **und** Nenner $\ne 0$. Hier wird der Nenner an einer Stelle $0$; sie gehört nicht zum Definitionsbereich (bei $\ln$ im Nenner: $\ln u = 0$ für $u = 1$).`,
      short: r`Auch: Nenner $\ne 0$.`,
    },
  },
  {
    id: 'fkt-dom-zero-sign',
    name: 'Nullstelle des Nenners mit falschem Vorzeichen',
    wrongFormula: r`\frac{2}{x + 5}\colon\ D = \mathbb{R} \setminus \left\{5\right\}`,
    why: {
      detailed: r`Setze den Nenner gleich 0 und löse die Gleichung: $x + 5 = 0 \Leftrightarrow x = -5$. Die ausgeschlossene Stelle ist die Lösung dieser Gleichung, nicht die Zahl, die im Nenner steht. Probe: Setze sie ein, der Nenner muss 0 werden.`,
      short: r`Nenner $= 0$ lösen, dann einsetzen und prüfen.`,
    },
  },
  {
    id: 'fkt-dom-exp-solve',
    name: '$e^{x} = c$ (bzw. $e^{x} > c$) ohne Logarithmus gelöst',
    wrongFormula: r`\frac{1}{2 - e^{x}}\colon\ D = \mathbb{R} \setminus \left\{2\right\}`,
    why: {
      detailed: r`Den Exponenten holt der **Logarithmus** herunter: $e^{x} = c \Leftrightarrow x = \ln c$ (und $e^{x} = 1$ gilt für $x = 0$). Ebenso bei Ungleichungen: Weil $\ln$ steigt, bleibt das Zeichen, $e^{x} > c \Leftrightarrow x > \ln c$ (für $c > 0$). Die Zahl $c$ selbst ist nicht die Stelle bzw. Grenze.`,
      short: r`$e^{x} = c \Leftrightarrow x = \ln c$, ebenso mit $<$ und $>$.`,
    },
  },
  {
    id: 'fkt-dom-forgot',
    name: 'Bedingung des Logarithmus oder der Wurzel vergessen',
    wrongFormula: r`\ln(x + 2)\colon\ D = \mathbb{R}`,
    why: {
      detailed: r`Der Logarithmus braucht ein positives Argument, eine Wurzel einen Radikanden $\ge 0$. Schreibe für jeden Logarithmus, jede Wurzel und jeden Nenner die Bedingung auf und löse sie.`,
      short: r`$\ln$: Argument $> 0$, Wurzel: Radikand $\ge 0$.`,
    },
  },
  // ---------------------------------------------------------------- Definitionsbereich: Bedingungen (M13 Schritt 5a-3)
  {
    id: 'fkt-dom-root-den',
    name: 'Wurzel im Nenner: $\\ge 0$ statt $> 0$',
    wrongFormula: r`\frac{1}{\sqrt{x - 2}}\colon\ x - 2 \ge 0`,
    why: {
      detailed: r`Eine Wurzel allein darf 0 sein, im **Nenner** aber nicht: $\sqrt{0} = 0$ und durch 0 darf man nicht teilen. Steht die Wurzel im Nenner, muss der Radikand also echt größer als 0 sein ($> 0$, Grenze ausgeschlossen).`,
      short: r`Wurzel im Nenner: Radikand $> 0$.`,
    },
  },
  {
    id: 'fkt-dom-ln-den-zero',
    name: '$\\ln$ im Nenner: Argument $\\ne 0$ statt $\\ne 1$',
    wrongFormula: r`\frac{3}{\ln(x + 2)}\colon\ x + 2 > 0,\ x + 2 \ne 0`,
    why: {
      detailed: r`Der Nenner ist der **Logarithmus**, nicht sein Argument. Er wird 0, wo $\ln u = 0$ ist, und das ist bei $u = 1$ ($\ln 1 = 0$). Die Bedingung heißt also Argument $\ne 1$; dass das Argument nicht 0 ist, sagt schon die Bedingung $> 0$.`,
      short: r`$\ln u = 0$ für $u = 1$: Argument $\ne 1$.`,
    },
  },
  {
    id: 'fkt-dom-abs',
    name: 'Betrag übersehen: $\\ln\\lvert u\\rvert$ verlangt nur $u \\ne 0$',
    wrongFormula: r`\ln\lvert x - 3\rvert\colon\ x - 3 > 0`,
    why: {
      detailed: r`Ein Betrag ist nie negativ: $\lvert u\rvert > 0$ gilt für **jedes** $u \ne 0$, auch für negative $u$. Beim Logarithmus eines Betrags fällt also nur die Stelle weg, an der $u = 0$ ist; links davon ist $f$ auch definiert.`,
      short: r`$\lvert u\rvert > 0 \Leftrightarrow u \ne 0$.`,
    },
  },
  {
    id: 'fkt-dom-union',
    name: 'Lösungsmengen vereinigt statt geschnitten',
    wrongFormula: r`\sqrt{x + 2} + \ln(5 - x)\colon\ D = \mathbb{R}`,
    why: {
      detailed: r`Damit $f(x)$ definiert ist, müssen **alle** Bedingungen zugleich gelten, nicht nur eine davon. Zu $D_f$ gehören also nur die $x$, die in jeder Lösungsmenge liegen (Schnitt). Zeichne die Lösungen untereinander auf eine Zahlengerade und nimm, was überall markiert ist.`,
      short: r`Alle Bedingungen zugleich: schneiden, nicht vereinigen.`,
    },
  },
  {
    id: 'fkt-dom-cond-kind',
    name: 'Falsche Art von Bedingung',
    wrongFormula: r`\frac{2}{x - 4}\colon\ x - 4 > 0`,
    why: {
      detailed: r`Jede Stelle hat ihre eigene Bedingung: Ein **Nenner** darf nur nicht 0 sein ($\ne 0$, negativ ist erlaubt), **unter einer Wurzel** muss $\ge 0$ stehen, das **Argument eines Logarithmus** muss $> 0$ sein. Schau, was um das $x$ herum steht.`,
      short: r`Nenner $\ne 0$, Wurzel $\ge 0$, $\ln$: $> 0$.`,
    },
  },
  // ---------------------------------------------------------------- Ungleichungen lösen (M13 Schritt 5a-3)
  {
    id: 'fkt-ugl-sign',
    name: 'Grenze mit falschem Vorzeichen',
    wrongFormula: r`x + 2 \ge 0 \;\Rightarrow\; x \ge 2`,
    why: {
      detailed: r`Bringe die Zahl mit der **Gegenrechnung** auf die andere Seite: Aus $+2$ wird $-2$. Probe: An der Grenze muss der Term genau 0 werden; setze die Grenze ein und prüfe.`,
      short: r`Gegenrechnung; Probe: an der Grenze wird der Term 0.`,
    },
  },
  {
    id: 'fkt-ugl-factor',
    name: 'Nicht durch die Zahl vor $x$ geteilt',
    wrongFormula: r`2x - 6 \ge 0 \;\Rightarrow\; x \ge 6`,
    why: {
      detailed: r`Nach dem Herüberbringen steht noch eine Zahl vor $x$. Teile **beide Seiten** durch sie (bei einem Bruch wie $\frac{x}{2}$: mal 2), sonst ist die Grenze falsch. Ist die Zahl negativ, dreht sich dabei das Zeichen um.`,
      short: r`Zum Schluss durch die Zahl vor $x$ teilen.`,
    },
  },
  {
    id: 'fkt-ugl-one-root',
    name: 'Nur eine Nullstelle berücksichtigt',
    wrongFormula: r`x^{2} - 9 \ge 0 \;\Rightarrow\; x \ge 3`,
    why: {
      detailed: r`Ein quadratischer Term hat oft **zwei** Nullstellen, beim Wurzelziehen gibt es $\pm$: $x^2 = 9$ für $x = 3$ **und** $x = -3$. Beide Stellen teilen die Zahlengerade; prüfe das Vorzeichen in jedem Stück, auch links der kleineren.`,
      short: r`Beide Nullstellen: Wurzelziehen gibt $\pm$.`,
    },
  },
  {
    id: 'fkt-ugl-quad-side',
    name: 'Innen und außen vertauscht',
    wrongFormula: r`x^{2} - 4 > 0 \;\Rightarrow\; -2 < x < 2`,
    why: {
      detailed: r`Eine nach oben geöffnete Parabel liegt **außerhalb** ihrer Nullstellen über der $x$-Achse und dazwischen darunter; nach unten geöffnet ist es umgekehrt. Prüfe mit einer Zahl, z. B. $x = 0$: Erfüllt sie die Ungleichung?`,
      short: r`Prüfe mit einer Zahl zwischen den Nullstellen.`,
    },
  },
  {
    id: 'fkt-ugl-pole',
    name: 'Nullstelle des Nenners mitgenommen',
    wrongFormula: r`\frac{x - 1}{x + 2} \ge 0 \;\Rightarrow\; x \le -2 \text{ oder } x \ge 1`,
    why: {
      detailed: r`Wo der **Nenner** 0 wird, ist der Bruch gar nicht definiert, auch wenn die Ungleichung $\ge 0$ heißt. Diese Stelle gehört nie zur Lösung; nur eine Nullstelle des Zählers kann bei $\ge$ dazugehören.`,
      short: r`Nullstelle des Nenners: immer ausgeschlossen.`,
    },
  },
  {
    id: 'fkt-ugl-num-only',
    name: 'Nur den Zähler betrachtet',
    wrongFormula: r`\frac{x - 1}{x + 2} \ge 0 \;\Rightarrow\; x \ge 1`,
    why: {
      detailed: r`Ein Bruch ist positiv, wenn Zähler und Nenner **dasselbe** Vorzeichen haben, also auch, wenn beide negativ sind. Wer nur den Zähler ansieht (oder mit dem Nenner malnimmt, ohne sein Vorzeichen zu beachten), verliert einen Fall. Mache ein Vorzeichenschema mit den Nullstellen von Zähler und Nenner.`,
      short: r`Vorzeichen von Zähler **und** Nenner: Schema machen.`,
    },
  },
  {
    id: 'fkt-ugl-chart',
    name: 'Vorzeichen im Schema vertauscht',
    wrongFormula: r`\frac{x - 1}{x + 2} \ge 0 \;\Rightarrow\; -2 < x \le 1`,
    why: {
      detailed: r`Im Vorzeichenschema gehören die Stücke dazu, in denen der Bruch das **gefragte** Vorzeichen hat ($> 0$: plus, $< 0$: minus). Setze in jedem Stück eine Zahl ein und bestimme das Vorzeichen von Zähler und Nenner.`,
      short: r`Mit einer Zahl je Stück das Vorzeichen prüfen.`,
    },
  },
  {
    id: 'fkt-ugl-ln-one',
    name: '$\\ln u > 0$ wie $u > 0$ gelöst',
    wrongFormula: r`\ln(x - 1) > 0 \;\Rightarrow\; x - 1 > 0`,
    why: {
      detailed: r`Der Logarithmus ist 0 bei $u = 1$ ($\ln 1 = 0$), nicht bei $u = 0$. Weil $\ln$ steigt, gilt $\ln u > 0$ genau für $u > 1$ (und $\ln u \ge 0$ für $u \ge 1$). Zwischen 0 und 1 ist der Logarithmus negativ.`,
      short: r`$\ln u > 0 \Leftrightarrow u > 1$.`,
    },
  },
  {
    id: 'fkt-ugl-ln-solve',
    name: '$\\ln x \\le k$ ohne $e$ gelöst',
    wrongFormula: r`\ln x \le 2 \;\Rightarrow\; x \le 2`,
    why: {
      detailed: r`Den Logarithmus macht die **e-Funktion** rückgängig: Nimm auf beiden Seiten $e$ hoch. Weil die e-Funktion steigt, bleibt das Zeichen: $\ln x \le k \Leftrightarrow x \le e^{k}$. Die Zahl $k$ selbst ist nicht die Grenze.`,
      short: r`$\ln x \le k \Leftrightarrow x \le e^{k}$.`,
    },
  },
  {
    id: 'fkt-ugl-root-solve',
    name: '$\\sqrt{x} > c$ ohne Quadrieren gelöst',
    wrongFormula: r`\sqrt{x} > 2 \;\Rightarrow\; x > 2`,
    why: {
      detailed: r`Die Wurzel macht man mit dem **Quadrat** rückgängig. Beide Seiten sind nicht negativ, darum bleibt das Zeichen beim Quadrieren: $\sqrt{x} > c \Leftrightarrow x > c^{2}$ (für $c \ge 0$).`,
      short: r`Quadrieren: $\sqrt{x} > c \Leftrightarrow x > c^{2}$.`,
    },
  },
  // ---------------------------------------------------------------- Wertemenge
  {
    id: 'fkt-range-shift',
    name: 'Verschiebung der Werte vergessen',
    wrongFormula: r`\sqrt{x - 1} + 3\colon\ W = \left[0, \infty\right[`,
    why: {
      detailed: r`Eine Zahl, die am Ende dazukommt, verschiebt **alle** Werte: $\sqrt{u}$ hat die Werte ab 0, $\sqrt{u} + 3$ die Werte ab 3. Ebenso ein Faktor davor: Er streckt die Werte (und spiegelt sie bei einem Minus). Bestimme die Werte des inneren Teils und rechne die äußeren Schritte auf die Grenzen an.`,
      short: r`Äußere Zahl auf die Grenzen der Werte anrechnen.`,
    },
  },
  {
    id: 'fkt-range-closed',
    name: 'Grenzwert am Rand als Funktionswert genommen',
    wrongFormula: r`\frac{4}{2 + e^{-x}}\colon\ W = \left[0, 2\right]`,
    why: {
      detailed: r`Ein Grenzwert am Rand des Definitionsbereichs (für $x \to \pm\infty$ oder an einer Polstelle) ist bei einer streng monotonen Funktion **kein** Funktionswert: $f$ kommt ihm nur beliebig nahe. Die Grenze gehört dann nicht zur Wertemenge (offene Klammer). Geschlossen ist eine Grenze nur, wenn $f$ sie an einer Stelle des Definitionsbereichs wirklich annimmt.`,
      short: r`Grenzwert am Rand: Grenze ausgeschlossen.`,
    },
  },
  {
    id: 'fkt-range-gap',
    name: 'Ausgeschlossenen Wert übersehen',
    wrongFormula: r`\frac{3}{x - 1} + 2\colon\ W = \mathbb{R}`,
    why: {
      detailed: r`Hat $f$ eine waagrechte Asymptote $y = c$ und läuft der Graph links und rechts einer Polstelle von ihr weg, nimmt $f$ den Wert $c$ nie an. Prüfe: Löse $f(x) = c$; gibt es keine Lösung, fehlt $c$ in der Wertemenge. Mit der Umkehrfunktion siehst du das am Nenner.`,
      short: r`Gibt es ein $x$ mit $f(x) = c$? Sonst $c$ ausschließen.`,
    },
  },
  {
    id: 'fkt-range-piece',
    name: 'Nur die Werte eines Teils des Definitionsbereichs angegeben',
    wrongFormula: r`\frac{1}{1 - e^{x}}\colon\ W = \left]1, \infty\right[`,
    why: {
      detailed: r`Besteht der Definitionsbereich aus mehreren Teilen (z. B. links und rechts einer Polstelle), nimmt $f$ auf **jedem** Teil eigene Werte an. Die Wertemenge ist die Vereinigung der Werte aller Teile; untersuche jeden Teil mit seinen Rändern.`,
      short: r`Werte aller Teile zusammennehmen.`,
    },
  },
  {
    id: 'fkt-range-half',
    name: 'Nur eine Grenze der Wertemenge bestimmt',
    wrongFormula: r`\frac{4}{2 + e^{-x}}\colon\ W = \left]0, \infty\right[`,
    why: {
      detailed: r`Untersuche **beide** Ränder des Definitionsbereichs: Wohin geht $f$ für $x \to -\infty$ und für $x \to \infty$ (bzw. an den Grenzen)? Zusammen mit der Monotonie ergeben die beiden Grenzwerte die Wertemenge.`,
      short: r`Beide Ränder untersuchen.`,
    },
  },
  {
    id: 'fkt-range-side',
    name: 'Wertemenge auf der falschen Seite der Grenze',
    wrongFormula: r`5 - e^{x}\colon\ W = \left]5, \infty\right[`,
    why: {
      detailed: r`Prüfe mit einem Wert: $e^{\ldots} > 0$, also liegt $c - e^{\ldots}$ immer **unter** $c$ und $c + e^{\ldots}$ immer **über** $c$. Ein Minus vor einem positiven Teil schiebt die Werte nach unten.`,
      short: r`Mit einem Wert prüfen: über oder unter der Grenze?`,
    },
  },
  {
    id: 'fkt-range-domain',
    name: 'Definitionsbereich statt Wertemenge angegeben',
    wrongFormula: r`e^{x} + 2\colon\ W = \mathbb{R}`,
    why: {
      detailed: r`Der Definitionsbereich sagt, welche $x$ man **einsetzen** darf; die Wertemenge, welche $y$ dabei **herauskommen**. Für die Wertemenge untersuchst du die Werte von $f$ an den Rändern und die Monotonie.`,
      short: r`Wertemenge: Welche $y$ kommen heraus?`,
    },
  },
  // ---------------------------------------------------------------- Monotonie und Umkehrbarkeit
  {
    id: 'fkt-mono-direction',
    name: 'Richtung der Monotonie falsch',
    wrongFormula: r`e^{-x} \text{ steigt}`,
    why: {
      detailed: r`Gehe von innen nach außen: Steigende Bausteine ($e^{u}$, $\ln u$, $\sqrt{u}$, mal eine positive Zahl) behalten die Richtung, **ein Minus davor** und **der Kehrwert** $\frac{c}{u}$ mit $c > 0$ drehen sie um. Zähle, wie oft gedreht wird.`,
      short: r`Minus und Kehrwert drehen die Richtung um.`,
    },
  },
  {
    id: 'fkt-mono-asymptote',
    name: 'Wegen einer Asymptote für nicht umkehrbar gehalten',
    wrongFormula: r`\frac{4}{2 + e^{-x}} \text{ hat eine Asymptote, also nicht umkehrbar}`,
    why: {
      detailed: r`Umkehrbar heißt: Jeder Wert wird **höchstens einmal** angenommen. Dafür reicht strenge Monotonie. Eine Asymptote stört nicht: Der Graph nähert sich ihr nur und nimmt keinen Wert doppelt an.`,
      short: r`Streng monoton reicht, Asymptoten stören nicht.`,
    },
  },
  {
    id: 'fkt-mono-gap',
    name: 'Wegen des Definitionsbereichs für nicht umkehrbar gehalten',
    wrongFormula: r`\frac{3}{x - 1} \text{ hat eine Lücke, also nicht umkehrbar}`,
    why: {
      detailed: r`Umkehrbar heißt nur: Kein Wert wird **zweimal** angenommen. Ob $f$ für alle $x$ definiert ist, spielt dafür keine Rolle; man betrachtet $f$ nur auf $D_f$. Hat $D_f$ eine Lücke, vergleiche die Werte der Teile: Überschneiden sie sich nicht, ist $f$ umkehrbar.`,
      short: r`Der Definitionsbereich stört nicht: Kommt ein Wert doppelt vor?`,
    },
  },
  {
    id: 'fkt-mono-pieces',
    name: 'Über eine Polstelle hinweg für monoton gehalten',
    wrongFormula: r`\frac{1}{x} \text{ fällt auf ganz } \mathbb{R} \setminus \left\{0\right\}`,
    why: {
      detailed: r`Über eine Polstelle hinweg ist eine Funktion meist **nicht** monoton: $\frac{1}{x}$ fällt links und rechts von 0, aber $\frac{1}{-1} < \frac{1}{1}$. Umkehrbar ist sie trotzdem, weil die Werte der beiden Teile sich nicht überschneiden. Sage es darum Teil für Teil.`,
      short: r`Monoton auf jedem Teil, nicht über den Pol hinweg.`,
    },
  },
  // ---------------------------------------------------------------- Verhalten am Rand (Klausuraufgabe 3, M13 Schritt 5a-2a)
  // Weitere Fehler an den Rändern kommen aus „Grenzwerte“ (lim-…): Vorzeichen am Pol, c/0 als 0, e^{−∞} als −∞ oder 1 …
  {
    id: 'fkt-edge-shift',
    name: 'Beim Grenzwert die Zahl vergessen, um die $f$ verschoben ist',
    wrongFormula: r`\lim_{x \to \infty} \left(\frac{3}{e^{x} + 1} + 2\right) = 0`,
    why: {
      detailed: r`Eine Zahl, die dazukommt, verschiebt **jeden** Wert von $f$, auch den Grenzwert. Bestimme zuerst, wohin der Teil mit $x$ geht, und zähle die Zahl am Ende dazu: Geht ein Bruch gegen 0, geht $\text{Bruch} + 2$ gegen 2.`,
      short: r`Die Zahl, um die $f$ verschoben ist, gehört zum Grenzwert dazu.`,
    },
  },
  {
    id: 'fkt-edge-ln-zero',
    name: '$\\ln u$ für $u \\to 0^+$ als 0 oder $+\\infty$ gerechnet',
    wrongFormula: r`\lim_{x \to 2^+} \ln(x - 2) = 0`,
    why: {
      detailed: r`Den Wert 0 hat der Logarithmus bei $u = 1$ ($\ln 1 = 0$). Geht $u$ von rechts gegen 0, wird $\ln u$ beliebig stark **negativ**: $\ln 0{,}001 \approx -6{,}9$, $\ln 0{,}000001 \approx -13{,}8$. Also $\ln u \to -\infty$ für $u \to 0^+$.`,
      short: r`$\ln u \to -\infty$ für $u \to 0^+$.`,
    },
  },
  {
    id: 'fkt-edge-factor-sign',
    name: 'Ein Minus vor $x$ oder vor einem Faktor übersehen',
    wrongFormula: r`\lim_{x \to -\infty} (5 - x) = -\infty`,
    why: {
      detailed: r`Ein negativer Faktor dreht die Richtung um: Für $x \to -\infty$ wird $-x$ riesig **positiv**, also $5 - x \to +\infty$. Ebenso geht $-2u \to -\infty$, wenn $u \to +\infty$. Setze zur Probe eine große Zahl mit dem richtigen Vorzeichen ein, z. B. $x = -1000$.`,
      short: r`Ein Minus davor dreht $+\infty$ und $-\infty$ um.`,
    },
  },
  {
    id: 'fkt-edge-exp-dir',
    name: 'Richtung der e-Funktion verwechselt',
    wrongFormula: r`\lim_{x \to \infty} e^{-x} = \infty`,
    why: {
      detailed: r`Schau zuerst, wohin der **Exponent** geht: $e^{u}$ wächst für $u \to +\infty$ über alle Grenzen und geht für $u \to -\infty$ gegen 0 (positiv bleibt sie immer). Bei $e^{-x}$ ist der Exponent $-x$: Er geht für $x \to \infty$ gegen $-\infty$ und für $x \to -\infty$ gegen $+\infty$.`,
      short: r`Erst der Exponent, dann $e^{\ldots}$: $e^{u} \to 0$ für $u \to -\infty$.`,
    },
  },
  {
    id: 'fkt-edge-recip-inf',
    name: '$\\frac{c}{u}$ für $u \\to \\pm\\infty$ als unendlich gerechnet',
    wrongFormula: r`\lim_{x \to \infty} \frac{3}{\ln x} = \infty`,
    why: {
      detailed: r`Wird der Nenner betragsmäßig riesig und der Zähler bleibt eine feste Zahl, wird der Bruch **winzig**: $\frac{3}{1000} = 0{,}003$. Unendlich wird ein Bruch, wenn sein Nenner gegen 0 geht, nicht wenn er wächst.`,
      short: r`Riesiger Nenner, feste Zahl oben: Der Bruch wird winzig.`,
    },
  },
]

// Fehler am Rand des Definitionsbereichs: kommen bisher nur in der Klausuraufgabe vor (analysis/edges.ts), nicht in den
// Aufgaben der Tätigkeit; Tests in edges.test.ts
export const EDGE_ERROR_IDS: ReadonlySet<string> = new Set(['fkt-edge-shift', 'fkt-edge-ln-zero', 'fkt-edge-factor-sign', 'fkt-edge-exp-dir', 'fkt-edge-recip-inf'])

// Fehler beim Aufschreiben und Lösen der Bedingungen (M13 Schritt 5a-3) und „Verschiebung vergessen“: kommen nur im Baustein
// „Definitionsbereich und Wertemenge“ vor (domainTasks.ts); Tests in domainTasks.test.ts
export const DOMAIN_ERROR_IDS: ReadonlySet<string> = new Set([
  'fkt-dom-root-den',
  'fkt-dom-ln-den-zero',
  'fkt-dom-abs',
  'fkt-dom-union',
  'fkt-dom-cond-kind',
  'fkt-ugl-sign',
  'fkt-ugl-factor',
  'fkt-ugl-one-root',
  'fkt-ugl-quad-side',
  'fkt-ugl-pole',
  'fkt-ugl-num-only',
  'fkt-ugl-chart',
  'fkt-ugl-ln-one',
  'fkt-ugl-ln-solve',
  'fkt-ugl-root-solve',
  'fkt-range-shift',
])

export function functionErrorRule(id: string): FunctionErrorRule {
  const found = FUNCTION_ERROR_RULES.find((e) => e.id === id)
  if (!found) throw new Error(`Unbekannte Fehlerregel: ${id}`)
  return found
}
