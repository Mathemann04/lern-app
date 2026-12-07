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
  // ---------------------------------------------------------------- Graph ablesen (M13 Schritt 5b-1): Schwingungen
  {
    id: 'fkt-gr-rest-zero',
    name: 'Ruhelage bzw. Mitte auf der $x$-Achse angenommen',
    wrongFormula: r`y_{\max} = 3,\ y_{\min} = -1 \;\Rightarrow\; b = 0`,
    why: {
      detailed: r`Die $x$-Achse ist nur dann die Ruhelage, wenn die Kurve gleich weit nach oben und nach unten ausschlägt. Die Ruhelage liegt immer **in der Mitte** zwischen dem höchsten und dem tiefsten Wert: $b = \frac{y_{\max} + y_{\min}}{2}$. Beim Arkustangens liegt $b$ in der Mitte zwischen den beiden Asymptoten.`,
      short: r`$b$ liegt in der Mitte zwischen oben und unten, nicht automatisch bei 0.`,
    },
  },
  {
    id: 'fkt-gr-rest-amp',
    name: 'Halben Abstand statt der Mitte genommen',
    wrongFormula: r`y_{\max} = 3,\ y_{\min} = -1 \;\Rightarrow\; b = \frac{3 - (-1)}{2}`,
    why: {
      detailed: r`Der **halbe Abstand** $\frac{y_{\max} - y_{\min}}{2}$ sagt, wie weit die Kurve ausschlägt (die Amplitude), nicht wo ihre Mitte liegt. Die Mitte ist der **Mittelwert** der beiden Höhen: $b = \frac{y_{\max} + y_{\min}}{2}$, mit Plus.`,
      short: r`Mitte: $\frac{y_{\max} + y_{\min}}{2}$, mit Plus.`,
    },
  },
  {
    id: 'fkt-gr-rest-extreme',
    name: 'Höchsten oder tiefsten Wert als Ruhelage genommen',
    wrongFormula: r`y_{\max} = 3,\ y_{\min} = -1 \;\Rightarrow\; b = 3`,
    why: {
      detailed: r`Die Ruhelage ist die Höhe, um die die Kurve **schwingt**: Sie liegt genau zwischen Hoch- und Tiefpunkten, die Kurve geht dort in jeder Periode zweimal hindurch. Ein Hoch- oder Tiefpunkt ist der äußerste Ausschlag, nicht die Mitte.`,
      short: r`Die Ruhelage liegt zwischen Hoch- und Tiefpunkten.`,
    },
  },
  {
    id: 'fkt-gr-amp-axis',
    name: 'Amplitude bis zur $x$-Achse statt bis zur Ruhelage gemessen',
    wrongFormula: r`b = 1,\ y_{\max} = 3 \;\Rightarrow\; A = 3`,
    why: {
      detailed: r`Die Amplitude misst den Ausschlag **von der Ruhelage aus**, nicht von der $x$-Achse. Liegt die Ruhelage nicht bei 0, ist die Höhe eines Hoch- oder Tiefpunkts nicht die Amplitude: $A = y_{\max} - b = b - y_{\min}$.`,
      short: r`$A$ von der Ruhelage aus messen: $A = y_{\max} - b$.`,
    },
  },
  {
    id: 'fkt-gr-amp-span',
    name: 'Ganzen Abstand von Hoch- zu Tiefpunkt als Amplitude genommen',
    wrongFormula: r`y_{\max} = 3,\ y_{\min} = -1 \;\Rightarrow\; A = 4`,
    why: {
      detailed: r`Die Kurve schlägt um $A$ nach oben **und** um $A$ nach unten aus. Zwischen höchstem und tiefstem Wert liegt also $2A$; die Amplitude ist die **Hälfte**: $A = \frac{y_{\max} - y_{\min}}{2}$.`,
      short: r`Von oben bis unten ist es $2A$: halbieren.`,
    },
  },
  {
    id: 'fkt-gr-amp-rest',
    name: 'Ruhelage als Amplitude genommen',
    wrongFormula: r`b = 2,\ y_{\max} = 3 \;\Rightarrow\; A = 2`,
    why: {
      detailed: r`Die Ruhelage $b$ sagt, **wo** die Mitte der Schwingung liegt, die Amplitude $A$, **wie weit** die Kurve von dort ausschlägt. Lies $A$ als Abstand von der Ruhelage bis zu einem Hochpunkt ab.`,
      short: r`$b$ ist die Mitte, $A$ der Ausschlag von der Mitte.`,
    },
  },
  {
    id: 'fkt-gr-amp-negative',
    name: 'Amplitude negativ angegeben',
    wrongFormula: r`\text{Tiefpunkt bei } x = 0 \;\Rightarrow\; A = -2`,
    why: {
      detailed: r`In $A\cos(\omega x + \varphi) + b$ ist $A > 0$ verlangt: Die Amplitude ist ein **Abstand** und damit positiv. Liegt bei $x = 0$ ein Tiefpunkt statt eines Hochpunkts, steckt das nicht in einem Minus vor $A$, sondern in der Verschiebung, also im Phasenwinkel $\varphi$.`,
      short: r`$A > 0$: Ein Tiefpunkt bei 0 steckt in $\varphi$, nicht im Vorzeichen von $A$.`,
    },
  },
  {
    id: 'fkt-gr-half-period',
    name: 'Halbe Periode für die Periode gehalten',
    wrongFormula: r`\text{Hochpunkt bis Tiefpunkt} = T`,
    why: {
      detailed: r`Nach einer Periode wiederholt sich die Kurve **ganz**: von einem Hochpunkt bis zum nächsten Hochpunkt. Vom Hoch- zum Tiefpunkt (oder zwischen zwei benachbarten Durchgängen durch die Ruhelage) ist es nur eine **halbe** Periode.`,
      short: r`Periode: von Hochpunkt zu Hochpunkt, nicht zum Tiefpunkt.`,
    },
  },
  {
    id: 'fkt-gr-double-period',
    name: 'Bis zum übernächsten Hochpunkt gemessen',
    wrongFormula: r`\text{Hochpunkt bis übernächster Hochpunkt} = T`,
    why: {
      detailed: r`Die **primitive** Periode ist die kürzeste Strecke, nach der sich die Kurve wiederholt: bis zum **nächsten** Hochpunkt. Bis zum übernächsten sind es zwei Perioden.`,
      short: r`Primitive Periode: bis zum nächsten Hochpunkt.`,
    },
  },
  {
    id: 'fkt-gr-quarter-period',
    name: 'Viertelperiode für die Periode gehalten',
    wrongFormula: r`\text{Hochpunkt bis Ruhelage} = T`,
    why: {
      detailed: r`Vom Hochpunkt bis zum nächsten Durchgang durch die Ruhelage ist es nur ein **Viertel** der Periode. Eine ganze Periode reicht von einem Hochpunkt bis zum nächsten Hochpunkt.`,
      short: r`Hochpunkt bis Ruhelage ist nur $\frac{T}{4}$.`,
    },
  },
  {
    id: 'fkt-gr-omega-inverse',
    name: '$\\omega$ als $\\frac{T}{2\\pi}$ statt $\\frac{2\\pi}{T}$ gerechnet',
    wrongFormula: r`T = \pi \;\Rightarrow\; \omega = \frac{\pi}{2\pi}`,
    why: {
      detailed: r`In einer Periode muss das Argument $\omega x$ um genau $2\pi$ wachsen: $\omega \cdot T = 2\pi$, also $\omega = \frac{2\pi}{T}$. Je **kürzer** die Periode, desto **größer** ist $\omega$, nicht umgekehrt.`,
      short: r`$\omega \cdot T = 2\pi$, also $\omega = \frac{2\pi}{T}$.`,
    },
  },
  {
    id: 'fkt-gr-omega-freq',
    name: 'Frequenz $\\frac{1}{T}$ statt Kreisfrequenz genommen',
    wrongFormula: r`T = 4 \;\Rightarrow\; \omega = \frac{1}{4}`,
    why: {
      detailed: r`$\frac{1}{T}$ ist die Frequenz $f$: wie viele Perioden auf eine Einheit kommen. In $\cos(\omega x + \varphi)$ steht die **Kreisfrequenz** $\omega = 2\pi f = \frac{2\pi}{T}$, denn in einer Periode wächst das Argument um $2\pi$.`,
      short: r`Kreisfrequenz: $\omega = \frac{2\pi}{T}$, nicht $\frac{1}{T}$.`,
    },
  },
  {
    id: 'fkt-gr-omega-pi',
    name: 'Mit $\\pi$ statt $2\\pi$ gerechnet',
    wrongFormula: r`T = \pi \;\Rightarrow\; \omega = \frac{\pi}{T}`,
    why: {
      detailed: r`Eine volle Schwingung von $\cos$ und $\sin$ dauert $2\pi$, nicht $\pi$. Darum gilt $\omega \cdot T = 2\pi$ und $\omega = \frac{2\pi}{T}$.`,
      short: r`Volle Schwingung: $2\pi$.`,
    },
  },
  {
    id: 'fkt-gr-shift-dir',
    name: 'In die falsche Richtung verschoben',
    wrongFormula: r`\text{Hochpunkt bei } x = -\frac{\pi}{4} \;\Rightarrow\; \frac{\varphi}{\omega} = -\frac{\pi}{4}`,
    why: {
      detailed: r`Aus $\cos\left(\omega\left(x + \frac{\varphi}{\omega}\right)\right)$ folgt: Der Hochpunkt, der bei $\cos(\omega x)$ bei $x = 0$ liegt, wandert nach $x = -\frac{\varphi}{\omega}$. Ein **positives** $\frac{\varphi}{\omega}$ verschiebt also nach **links**. Liegt der Hochpunkt bei $x_0$, ist $\frac{\varphi}{\omega} = -x_0$ (Vorzeichen wechseln).`,
      short: r`Hochpunkt bei $x_0$: $\frac{\varphi}{\omega} = -x_0$.`,
    },
  },
  {
    id: 'fkt-gr-min-as-max',
    name: 'Tiefpunkt statt Hochpunkt genommen',
    wrongFormula: r`\text{Tiefpunkt bei } x_0 \;\Rightarrow\; \frac{\varphi}{\omega} = -x_0`,
    why: {
      detailed: r`Bei $A\cos(\omega x) + b$ mit $A > 0$ liegt bei $x = 0$ ein **Hochpunkt**; bei $A\sin(\omega x) + b$ geht die Kurve dort **steigend** durch die Ruhelage. Vergleiche mit genau diesem Punkt. Ein Tiefpunkt (bzw. ein fallender Durchgang) liegt eine halbe Periode daneben.`,
      short: r`Mit dem Hochpunkt (bzw. steigenden Durchgang) vergleichen.`,
    },
  },
  {
    id: 'fkt-gr-ref-point',
    name: 'Bezugspunkt von Sinus und Kosinus verwechselt',
    wrongFormula: r`A\cos(\ldots)\colon\ \text{Durchgang durch die Ruhelage als Bezugspunkt}`,
    why: {
      detailed: r`Der **Kosinus** hat bei 0 seinen Hochpunkt, der **Sinus** geht bei 0 steigend durch die Ruhelage. Für die Form $A\cos(\omega x + \varphi) + b$ suchst du also einen Hochpunkt, für $A\sin(\omega x + \varphi) + b$ einen steigenden Durchgang durch die Ruhelage. Beide liegen eine Viertelperiode auseinander.`,
      short: r`$\cos$: Hochpunkt bei 0; $\sin$: steigend durch die Ruhelage bei 0.`,
    },
  },
  {
    id: 'fkt-gr-shift-phi',
    name: 'Laufzeitdifferenz und Phasenwinkel verwechselt (um $\\varphi$ statt um $\\frac{\\varphi}{\\omega}$ verschoben)',
    wrongFormula: r`\frac{\varphi}{\omega} = \frac{\pi}{8},\ \omega = 2 \;\Rightarrow\; \varphi = \frac{\pi}{8}`,
    why: {
      detailed: r`Die Kurve ist um die **Laufzeitdifferenz** $\frac{\varphi}{\omega}$ verschoben, nicht um $\varphi$: $\cos(\omega x + \varphi) = \cos\left(\omega\left(x + \frac{\varphi}{\omega}\right)\right)$. Nur für $\omega = 1$ sind beide gleich. Den Phasenwinkel bekommst du mit $\varphi = \omega \cdot \frac{\varphi}{\omega}$.`,
      short: r`Verschoben um $\frac{\varphi}{\omega}$; $\varphi = \omega \cdot \frac{\varphi}{\omega}$.`,
    },
  },
  {
    id: 'fkt-gr-phase-div',
    name: 'Durch $\\omega$ geteilt statt malgenommen',
    wrongFormula: r`\frac{\varphi}{\omega} = \frac{\pi}{8},\ \omega = 2 \;\Rightarrow\; \varphi = \frac{\pi}{16}`,
    why: {
      detailed: r`Die Laufzeitdifferenz ist $\frac{\varphi}{\omega}$, also $\varphi$ **geteilt** durch $\omega$. Um $\varphi$ zu bekommen, machst du das Teilen rückgängig: **mal** $\omega$.`,
      short: r`$\varphi = \omega \cdot \frac{\varphi}{\omega}$.`,
    },
  },
  {
    id: 'fkt-gr-sin-cos-dir',
    name: 'Beim Wechsel zwischen Sinus und Kosinus in die falsche Richtung verschoben',
    wrongFormula: r`\sin u = \cos\left(u + \frac{\pi}{2}\right)`,
    why: {
      detailed: r`Der Kosinus erreicht seinen Hochpunkt eine Viertelperiode **vor** dem Sinus: $\sin u = \cos\left(u - \frac{\pi}{2}\right)$ und $\cos u = \sin\left(u + \frac{\pi}{2}\right)$. Prüfe mit $u = \frac{\pi}{2}$: $\sin\frac{\pi}{2} = 1 = \cos 0$.`,
      short: r`$\sin u = \cos\left(u - \frac{\pi}{2}\right)$, $\cos u = \sin\left(u + \frac{\pi}{2}\right)$.`,
    },
  },
  {
    id: 'fkt-gr-sin-cos-same',
    name: 'Phasenwinkel beim Wechsel zwischen Sinus und Kosinus nicht geändert',
    wrongFormula: r`A\sin(\omega x + \varphi) = A\cos(\omega x + \varphi)`,
    why: {
      detailed: r`Sinus und Kosinus haben dieselbe Form, sind aber um eine Viertelperiode gegeneinander verschoben. Beim Wechsel ändert sich der Phasenwinkel deshalb um $\frac{\pi}{2}$: $\sin u = \cos\left(u - \frac{\pi}{2}\right)$.`,
      short: r`Wechsel zwischen $\sin$ und $\cos$: $\varphi$ ändert sich um $\frac{\pi}{2}$.`,
    },
  },
  // ---------------------------------------------------------------- Graph ablesen: Arkustangens
  {
    id: 'fkt-gr-at-asym',
    name: 'Eine Asymptote statt der Mitte als $b$ genommen',
    wrongFormula: r`y = 0,\ y = \pi \text{ Asymptoten} \;\Rightarrow\; b = \pi`,
    why: {
      detailed: r`$\arctan(x - a)$ läuft von $-\frac{\pi}{2}$ bis $\frac{\pi}{2}$, symmetrisch um 0. Das „$+\,b$“ hebt diese Mitte an: $b$ liegt **genau zwischen** den beiden Asymptoten, auf der Höhe des Wendepunkts.`,
      short: r`$b$ liegt in der Mitte zwischen den Asymptoten.`,
    },
  },
  {
    id: 'fkt-gr-at-pi',
    name: 'Abstand der Asymptoten nicht durch $\\pi$ geteilt',
    wrongFormula: r`\text{Abstand } 2\pi \;\Rightarrow\; r = 2\pi`,
    why: {
      detailed: r`$\arctan x$ überstreicht selbst schon die Höhe $\pi$. Der Faktor $r$ streckt sie auf $\lvert r\rvert \pi$. Den Faktor bekommst du also, indem du den Abstand der Asymptoten **durch $\pi$ teilst**.`,
      short: r`$\lvert r\rvert = \frac{\text{Abstand}}{\pi}$.`,
    },
  },
  {
    id: 'fkt-gr-at-half',
    name: 'Durch $\\frac{\\pi}{2}$ statt durch $\\pi$ geteilt',
    wrongFormula: r`\text{Abstand } \pi \;\Rightarrow\; r = \frac{\pi}{\frac{\pi}{2}}`,
    why: {
      detailed: r`$\arctan x$ geht von $-\frac{\pi}{2}$ bis $+\frac{\pi}{2}$: Zwischen den Asymptoten liegt also die Höhe $\pi$, nicht $\frac{\pi}{2}$. $\frac{\pi}{2}$ ist nur der Abstand von der Mitte bis zu **einer** Asymptote.`,
      short: r`Zwischen den Asymptoten von $\arctan x$ liegt $\pi$.`,
    },
  },
  {
    id: 'fkt-gr-at-sign',
    name: 'Vorzeichen von $r$ übersehen',
    wrongFormula: r`\text{fallender Graph} \;\Rightarrow\; r > 0`,
    why: {
      detailed: r`$\arctan$ ist streng **steigend**. Fällt der Graph, muss ein **negativer** Faktor $r$ ihn an der waagrechten Achse gespiegelt haben; steigt er, ist $r$ positiv. Schau also nach, ob die Kurve von links unten nach rechts oben läuft.`,
      short: r`Fallender Graph: $r < 0$; steigender: $r > 0$.`,
    },
  },
  {
    id: 'fkt-gr-at-shift-sign',
    name: 'Verschiebung $a$ mit falschem Vorzeichen',
    wrongFormula: r`\text{Wendepunkt bei } x = 2 \;\Rightarrow\; \arctan(x + 2)`,
    why: {
      detailed: r`In $\arctan(x - a)$ ist das Argument 0 bei $x = a$: Dort liegt der Wendepunkt. Ein Wendepunkt bei $x = 2$ gehört also zu $\arctan(x - 2)$, ein Minus in der Klammer verschiebt nach **rechts**.`,
      short: r`$\arctan(x - a)$: Wendepunkt bei $x = a$.`,
    },
  },
  {
    id: 'fkt-gr-at-swap',
    name: '$x$- und $y$-Wert des Wendepunkts vertauscht',
    wrongFormula: r`\text{Wendepunkt } \left(2 \mid \tfrac{\pi}{4}\right) \;\Rightarrow\; a = \frac{\pi}{4}`,
    why: {
      detailed: r`Der Wendepunkt liegt bei $(a \mid b)$: $a$ ist die Verschiebung nach rechts (auf der $x$-Achse), $b$ die Verschiebung nach oben (auf der $y$-Achse).`,
      short: r`Wendepunkt $(a \mid b)$: $a$ auf der $x$-Achse.`,
    },
  },
  {
    id: 'fkt-gr-at-none',
    name: 'Verschiebung nach rechts oder links übersehen',
    wrongFormula: r`\text{Wendepunkt bei } x = 2 \;\Rightarrow\; a = 0`,
    why: {
      detailed: r`$\arctan x$ hat seinen Wendepunkt bei $x = 0$. Liegt er im Bild woanders, ist der Graph nach rechts oder links verschoben: $a$ ist die $x$-Koordinate des Wendepunkts (in der Mitte zwischen den Asymptoten).`,
      short: r`$a$ ist die $x$-Koordinate des Wendepunkts.`,
    },
  },
  // ---------------------------------------------------------------- Graph ablesen: r · 2^{ax} + b (M13 Schritt 5b-2b)
  {
    id: 'fkt-gr-ex-b-zero',
    name: 'Asymptote auf der $x$-Achse angenommen',
    wrongFormula: r`f(x) = 2 \cdot 2^{x} - 1 \;\Rightarrow\; b = 0`,
    why: {
      detailed: r`Nur $2^{ax}$ allein nähert sich der $x$-Achse. Das „$+\,b$“ hebt den ganzen Graphen samt Asymptote um $b$ an: Die waagrechte Asymptote liegt bei $y = b$. Schau, welcher Höhe sich der Graph auf der flachen Seite nähert, und schreibe das $+\,b$ (bzw. $+\,d$) auch in die e-Form.`,
      short: r`Die Asymptote liegt bei $y = b$, nicht automatisch auf der $x$-Achse.`,
    },
  },
  {
    id: 'fkt-gr-ex-b-intercept',
    name: 'Schnittpunkt mit der $y$-Achse als Asymptote genommen',
    wrongFormula: r`f(0) = 1 \;\Rightarrow\; b = 1`,
    why: {
      detailed: r`Bei $x = 0$ ist $f(0) = r + b$: Dort ist der Graph noch um $r$ von der Asymptote entfernt. Die Asymptote ist die Höhe, der sich der Graph auf der flachen Seite immer weiter nähert, ohne sie zu erreichen.`,
      short: r`$f(0) = r + b$; $b$ ist die Höhe der Asymptote.`,
    },
  },
  {
    id: 'fkt-gr-ex-swap',
    name: '$r$ und $b$ vertauscht',
    wrongFormula: r`\text{Asymptote } y = 3,\ f(0) = 5 \;\Rightarrow\; r = 3`,
    why: {
      detailed: r`In $r \cdot 2^{ax} + b$ verschiebt $b$ nach oben: $b$ ist die Höhe der Asymptote. $r$ ist der Abstand des Graphen von der Asymptote bei $x = 0$, also $r = f(0) - b$.`,
      short: r`$b$: Höhe der Asymptote; $r = f(0) - b$.`,
    },
  },
  {
    id: 'fkt-gr-ex-r-intercept',
    name: '$f(0)$ als Faktor genommen, ohne $b$ abzuziehen',
    wrongFormula: r`f(0) = 5,\ b = 3 \;\Rightarrow\; r = 5`,
    why: {
      detailed: r`Bei $x = 0$ ist $2^{0} = 1$, also $f(0) = r \cdot 1 + b$. Der Faktor ist deshalb nur der Abstand zur Asymptote: $r = f(0) - b$. Dasselbe gilt in der e-Form für $c$.`,
      short: r`$f(0) = r + b$, also $r = f(0) - b$.`,
    },
  },
  {
    id: 'fkt-gr-ex-r-sign',
    name: 'Vorzeichen von $r$ übersehen',
    wrongFormula: r`\text{Graph unter der Asymptote} \;\Rightarrow\; r > 0`,
    why: {
      detailed: r`$2^{ax}$ ist immer positiv. Liegt der Graph **unterhalb** der Asymptote, muss der Faktor $r$ negativ sein (der Graph ist an der Asymptote gespiegelt); oberhalb ist $r$ positiv. Rechne $r = f(0) - b$ mit Vorzeichen.`,
      short: r`Graph unterhalb der Asymptote: $r < 0$.`,
    },
  },
  {
    id: 'fkt-gr-ex-a-inverse',
    name: 'Strecke bis zur Verdopplung als $a$ genommen',
    wrongFormula: r`\text{Verdopplung nach } x_1 = 2 \;\Rightarrow\; a = 2`,
    why: {
      detailed: r`$2^{ax}$ verdoppelt sich, wenn der Exponent $a x$ um 1 wächst. Bei der Stelle $x_1$ mit doppeltem Abstand ist also $a \cdot x_1 = 1$: $a$ ist der **Kehrwert** der Strecke, $a = \frac{1}{x_1}$.`,
      short: r`$a \cdot x_1 = 1$, also $a = \frac{1}{x_1}$.`,
    },
  },
  {
    id: 'fkt-gr-ex-a-sign',
    name: 'Wachstum und Abnahme verwechselt',
    wrongFormula: r`\text{Abstand halbiert sich nach rechts} \;\Rightarrow\; a > 0`,
    why: {
      detailed: r`Bei $a > 0$ wird der Abstand zur Asymptote nach rechts immer größer, bei $a < 0$ immer kleiner. Liegt die flache Seite rechts, ist $a$ negativ, und das Vorzeichen geht auch in $k = a \cdot \ln 2$ mit.`,
      short: r`Flache Seite rechts: $a < 0$.`,
    },
  },
  {
    id: 'fkt-gr-ex-a-factor',
    name: 'Faktor pro Einheit statt $a$ genommen',
    wrongFormula: r`\text{Abstand verdoppelt sich je Einheit} \;\Rightarrow\; a = 2`,
    why: {
      detailed: r`Wächst $x$ um 1, wird $2^{ax}$ mit dem Faktor $2^{a}$ malgenommen. Das ist der Faktor je Einheit, nicht $a$ selbst: Gesucht ist die Hochzahl $a$. Lies dazu die Stelle $x_1$ ab, an der der Abstand zur Asymptote doppelt so groß ist wie bei $x = 0$; dort ist $a \cdot x_1 = 1$.`,
      short: r`Gesucht ist der Exponent $a$, nicht der Faktor $2^{a}$ je Einheit.`,
    },
  },
  {
    id: 'fkt-gr-ex-a-value',
    name: 'Verdopplung von $f$ statt vom Abstand zur Asymptote gesucht',
    wrongFormula: r`f(0) = 3,\ f(x^{*}) = 6 \;\Rightarrow\; a = \frac{1}{x^{*}}`,
    why: {
      detailed: r`Mit $2^{ax}$ verdoppelt sich nur der **Abstand** zur Asymptote $r \cdot 2^{ax}$, nicht der Wert $f(x)$ selbst: Das „$+\,b$“ bleibt gleich. Miss deshalb von der Asymptote aus und suche die Stelle, an der dieser Abstand doppelt so groß ist wie bei $x = 0$.`,
      short: r`Verdoppelt wird der Abstand zur Asymptote, nicht $f(x)$.`,
    },
  },
  {
    id: 'fkt-gr-ex-k-noln',
    name: '$2^{ax}$ als $e^{ax}$ geschrieben',
    wrongFormula: r`2^{3x} = e^{3x}`,
    why: {
      detailed: r`Die Basis ändert sich: $2 = e^{\ln 2}$, also $2^{ax} = \left(e^{\ln 2}\right)^{ax} = e^{a \ln(2) x}$. Ohne den Faktor $\ln 2 \approx 0{,}69$ im Exponenten ändert sich $e^{ax}$ schneller als $2^{ax}$.`,
      short: r`$2 = e^{\ln 2}$: $k = a \cdot \ln 2$.`,
    },
  },
  {
    id: 'fkt-gr-ex-k-div',
    name: 'Durch $\\ln 2$ geteilt statt malgenommen',
    wrongFormula: r`2^{3x} = e^{\frac{3}{\ln 2}x}`,
    why: {
      detailed: r`Aus $2 = e^{\ln 2}$ folgt $2^{ax} = e^{(\ln 2) \cdot a x}$: Die Potenzgesetze nehmen die Exponenten **mal**, $\left(e^{u}\right)^{v} = e^{u \cdot v}$. Geteilt wird nur, wenn man umgekehrt $e$ als Potenz von $2$ schreibt.`,
      short: r`$\left(e^{\ln 2}\right)^{ax} = e^{a \ln(2) x}$: malnehmen.`,
    },
  },
  {
    id: 'fkt-gr-ex-k-inverse',
    name: '$\\ln 2$ durch $a$ geteilt',
    wrongFormula: r`2^{3x} = e^{\frac{\ln 2}{3}x}`,
    why: {
      detailed: r`$\frac{\ln 2}{\lvert k\rvert}$ ist die Strecke, nach der sich $e^{kx}$ verdoppelt bzw. halbiert; $k$ selbst ist $a \cdot \ln 2$. Aus $2^{ax} = \left(e^{\ln 2}\right)^{ax}$ wird $a$ mit $\ln 2$ **malgenommen**.`,
      short: r`$k = a \cdot \ln 2$, nicht $\frac{\ln 2}{a}$.`,
    },
  },
]

// Fehler am Rand des Definitionsbereichs: kommen bisher nur in der Klausuraufgabe vor (analysis/edges.ts), nicht in den
// Aufgaben der Tätigkeit; Tests in edges.test.ts
export const EDGE_ERROR_IDS: ReadonlySet<string> = new Set(['fkt-edge-shift', 'fkt-edge-ln-zero', 'fkt-edge-factor-sign', 'fkt-edge-exp-dir', 'fkt-edge-recip-inf'])
// Fehler aus „Grenzwerte“, die das Verhalten am Rand mitbenutzt (edges.ts, `LIMIT_RULE_CARDS`; ein Test vergleicht): Sie gehören auch
// in die Fehlerlisten von Umkehrfunktionen und Grundbegriffe (errorCatalog.ts, seit der Prüfung von M14 Schritt 4)
export const EDGE_LIMIT_IDS: ReadonlySet<string> = new Set(['lim-side-sign', 'lim-c-over-zero', 'lim-exp-minus-infinity', 'lim-exp-exponent-zero', 'lim-exp-zero', 'lim-ln-one', 'lim-inf-over-inf-one', 'lim-growth-order'])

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

// Fehler beim Ablesen eines Graphen (M13 Schritt 5b-1): kommen nur im Baustein „Graph ablesen“ vor (waveTasks.ts); Tests in
// waveTasks.test.ts
export const GRAPH_ERROR_IDS: ReadonlySet<string> = new Set(FUNCTION_ERROR_RULES.filter((r) => r.id.startsWith('fkt-gr-')).map((r) => r.id))

export function functionErrorRule(id: string): FunctionErrorRule {
  const found = FUNCTION_ERROR_RULES.find((e) => e.id === id)
  if (!found) throw new Error(`Unbekannte Fehlerregel: ${id}`)
  return found
}
