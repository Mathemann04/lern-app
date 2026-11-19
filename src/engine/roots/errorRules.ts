import type { Explanation } from '../explain/texts.ts'

// Typische Fehler bei den Wurzelgesetzen (M13 Schritt 5c-2b), Vorsilbe „wg-“. Jeder Fehler hat ein Beispiel aus dem Katalog
// (docs/PLAN-M13.md, „Wurzelgesetze: so gebaut“) und eine eigene Erklärung, die das Gesetz zeigt, aber nie das Ergebnis des
// Schritts verrät. step sagt, in welchem Schritt des Rechenwegs der Fehler als falsche Antwort vorkommt (solve.ts).

export type RootStepKind = 'potenz' | 'zusammenfassen' | 'klammer' | 'basis' | 'ergebnis' | 'eine' | 'ziehen' | 'erweitern' | 'kuerzen'

export type RootErrorRule = {
  readonly id: string
  readonly step: RootStepKind
  readonly name: string
  readonly wrongFormula: string
  readonly why: Explanation
}

export const ROOT_ERROR_RULES: readonly RootErrorRule[] = [
  // --- Wurzeln als Potenzen ---
  {
    id: 'wg-pot-kehrwert',
    step: 'potenz',
    name: 'Wurzelexponent und Hochzahl vertauscht',
    wrongFormula: '\\sqrt[3]{a^{2}} = a^{\\frac{3}{2}}',
    why: {
      detailed: 'Beim Umschreiben kommt die Hochzahl unter der Wurzel in den **Zähler**, der Wurzelexponent in den **Nenner**: $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$. Merkhilfe: Die Wurzel macht die Potenz kleiner, deshalb steht ihr Exponent unten im Bruch.',
      short: 'Hochzahl oben, Wurzelexponent unten: $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$.',
    },
  },
  {
    id: 'wg-pot-minus',
    step: 'potenz',
    name: 'Die Wurzel als negative Hochzahl geschrieben',
    wrongFormula: '\\sqrt{a} = a^{-\\frac{1}{2}}',
    why: {
      detailed: 'Eine Wurzel ist eine Potenz mit einem **positiven** Bruch als Hochzahl: $\\sqrt[n]{a} = a^{\\frac{1}{n}}$. Ein Minus in der Hochzahl bedeutet den Kehrwert, $a^{-\\frac{1}{n}} = \\frac{1}{\\sqrt[n]{a}}$. Das ist etwas anderes.',
      short: '$\\sqrt[n]{a} = a^{\\frac{1}{n}}$ ohne Minus; das Minus hieße Kehrwert.',
    },
  },
  {
    id: 'wg-pot-hoch',
    step: 'potenz',
    name: 'Die Hochzahl unter der Wurzel vergessen',
    wrongFormula: '\\sqrt[3]{a^{2}} = a^{\\frac{1}{3}}',
    why: {
      detailed: 'Steht unter der Wurzel eine Potenz, kommt ihre Hochzahl in den Zähler des Bruchs: $\\sqrt[n]{a^{m}} = \\left(a^{m}\\right)^{\\frac{1}{n}} = a^{\\frac{m}{n}}$. Nur bei $\\sqrt[n]{a}$ ist der Zähler $1$.',
      short: 'Die Hochzahl unter der Wurzel gehört in den Zähler: $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$.',
    },
  },
  {
    id: 'wg-pot-zahl',
    step: 'potenz',
    name: 'Die Zahl unter der Wurzel nicht mitgezogen',
    wrongFormula: '\\sqrt{4a} = 4a^{\\frac{1}{2}}',
    why: {
      detailed: 'Die Wurzel gilt für **jeden** Faktor darunter, auch für die Zahl: $\\sqrt[n]{c \\cdot a} = \\sqrt[n]{c} \\cdot \\sqrt[n]{a} = c^{\\frac{1}{n}} \\cdot a^{\\frac{1}{n}}$. Die Zahl bekommt also auch die Bruch-Hochzahl (bei einer Quadratzahl ziehst du die Wurzel gleich aus).',
      short: 'Auch die Zahl steht unter der Wurzel: $\\sqrt[n]{c \\cdot a} = \\sqrt[n]{c} \\cdot \\sqrt[n]{a}$.',
    },
  },
  {
    id: 'wg-pot-teil',
    step: 'potenz',
    name: 'Nur den ersten Faktor unter der Wurzel umgeschrieben',
    wrongFormula: '\\sqrt{a^{2}b} = a b',
    why: {
      detailed: 'Die Wurzel gilt für alle Faktoren darunter: $\\sqrt[n]{a \\cdot b} = a^{\\frac{1}{n}} \\cdot b^{\\frac{1}{n}}$. Jeder Faktor bekommt den Bruch $\\frac{1}{n}$ als Hochzahl dazu, auch der hinterste.',
      short: 'Jeder Faktor unter der Wurzel bekommt die Bruch-Hochzahl: $\\sqrt[n]{a b} = a^{\\frac{1}{n}} b^{\\frac{1}{n}}$.',
    },
  },
  // --- Hochzahlen zusammenfassen (Brüche addieren) ---
  {
    id: 'wg-zus-bruch',
    step: 'zusammenfassen',
    name: 'Bei den Bruch-Hochzahlen Zähler und Nenner addiert',
    wrongFormula: 'a^{\\frac{1}{2}} \\cdot a^{\\frac{1}{3}} = a^{\\frac{2}{5}}',
    why: {
      detailed: 'Die Hochzahlen werden addiert, und Brüche addierst du nur über einen gemeinsamen Nenner: $\\frac{p}{q} + \\frac{r}{s} = \\frac{p \\cdot s + r \\cdot q}{q \\cdot s}$. Zähler plus Zähler durch Nenner plus Nenner ist keine Bruchrechnung.',
      short: 'Brüche erst gleichnamig machen, dann die Zähler addieren.',
    },
  },
  {
    id: 'wg-zus-gleichnamig',
    step: 'zusammenfassen',
    name: 'Beim Gleichnamigmachen die Zähler nicht erweitert',
    wrongFormula: 'a^{\\frac{3}{4}} \\cdot a^{\\frac{1}{6}} = a^{\\frac{4}{12}}',
    why: {
      detailed: 'Wer einen Bruch auf einen größeren Nenner bringt, muss den Zähler mit derselben Zahl malnehmen: $\\frac{3}{4} = \\frac{3 \\cdot 3}{4 \\cdot 3}$. Nur den Nenner zu ändern verändert den Wert des Bruchs.',
      short: 'Beim Erweitern Zähler und Nenner mit derselben Zahl malnehmen.',
    },
  },
  {
    id: 'wg-zus-mal',
    step: 'zusammenfassen',
    name: 'Hochzahlen malgenommen statt addiert',
    wrongFormula: 'a^{\\frac{1}{2}} \\cdot a^{\\frac{2}{3}} = a^{\\frac{1}{3}}',
    why: {
      detailed: 'Potenzen mit gleicher Basis werden malgenommen, indem man die Hochzahlen **addiert**: $a^{p} \\cdot a^{q} = a^{p + q}$, beim Teilen abzieht. Malgenommen werden Hochzahlen nur bei einer Klammer mit Hochzahl, $\\left(a^{p}\\right)^{q} = a^{p \\cdot q}$.',
      short: 'Gleiche Basis: Hochzahlen addieren, $a^{p} \\cdot a^{q} = a^{p + q}$.',
    },
  },
  {
    id: 'wg-zus-nennerplus',
    step: 'zusammenfassen',
    name: 'Hochzahl aus dem Nenner addiert statt abgezogen',
    wrongFormula: '\\frac{a^{\\frac{3}{4}}}{a^{\\frac{1}{2}}} = a^{\\frac{5}{4}}',
    why: {
      detailed: 'Beim Teilen werden die Hochzahlen abgezogen, oben minus unten: $\\frac{a^{p}}{a^{q}} = a^{p - q}$. Das gilt für Bruch-Hochzahlen genauso wie für ganze.',
      short: 'Teilen heißt abziehen: $\\frac{a^{p}}{a^{q}} = a^{p - q}$.',
    },
  },
  // --- Klammer mit Hochzahl ---
  {
    id: 'wg-klammer-addiert',
    step: 'klammer',
    name: 'Hochzahlen addiert statt malgenommen',
    wrongFormula: '\\left(a^{\\frac{2}{3}}\\right)^{6} = a^{\\frac{20}{3}}',
    why: {
      detailed: 'Eine Potenz wird potenziert, indem man die Hochzahlen **malnimmt**: $\\left(a^{p}\\right)^{q} = a^{p \\cdot q}$. Bei einem Bruch heißt das: Zähler mal die Zahl, dann kürzen.',
      short: 'Potenz einer Potenz: Hochzahlen malnehmen, $\\left(a^{p}\\right)^{q} = a^{p \\cdot q}$.',
    },
  },
  {
    id: 'wg-klammer-teil',
    step: 'klammer',
    name: 'Nur den ersten Faktor in der Klammer potenziert',
    wrongFormula: '\\left(a^{\\frac{1}{2}} b^{\\frac{1}{3}}\\right)^{6} = a^{3} b^{\\frac{1}{3}}',
    why: {
      detailed: 'Die Hochzahl außen gilt für **alle** Faktoren in der Klammer: $(a \\cdot b)^{q} = a^{q} \\cdot b^{q}$. Jeder Faktor bekommt sie, auch der hinterste.',
      short: 'Jeder Faktor in der Klammer bekommt die Hochzahl: $(a b)^{q} = a^{q} b^{q}$.',
    },
  },
  {
    id: 'wg-klammer-zahl',
    step: 'klammer',
    name: 'Die Zahl in der Klammer nicht potenziert',
    wrongFormula: '\\left(4a^{\\frac{1}{2}}\\right)^{\\frac{3}{2}} = 4a^{\\frac{3}{4}}',
    why: {
      detailed: 'Auch die Zahl in der Klammer bekommt die Hochzahl: $(c \\cdot a)^{q} = c^{q} \\cdot a^{q}$. Bei einer Bruch-Hochzahl ziehst du aus der Zahl die Wurzel und potenzierst: $c^{\\frac{m}{n}} = \\left(\\sqrt[n]{c}\\right)^{m}$.',
      short: 'Auch die Zahl potenzieren: $(c \\cdot a)^{q} = c^{q} a^{q}$.',
    },
  },
  // --- Zahlen als Potenzen ---
  {
    id: 'wg-basis-hoch',
    step: 'basis',
    name: 'Zahl durch die Primzahl ersetzt, Hochzahl vergessen',
    wrongFormula: '8^{\\frac{2}{3}} = 2^{\\frac{2}{3}}',
    why: {
      detailed: 'Schreib die Zahl zuerst als Potenz, z. B. $8 = 2^{3}$, und nimm dann die Hochzahlen mal: $8^{q} = \\left(2^{3}\\right)^{q} = 2^{3q}$. Die $3$ darf nicht verloren gehen.',
      short: 'Zahl als Potenz, dann Hochzahlen malnehmen: $8^{q} = 2^{3q}$.',
    },
  },
  {
    id: 'wg-basis-addiert',
    step: 'basis',
    name: 'Beim Umschreiben die Hochzahlen addiert',
    wrongFormula: '8^{\\frac{2}{3}} = 2^{\\frac{11}{3}}',
    why: {
      detailed: 'Aus $8 = 2^{3}$ wird $8^{q} = \\left(2^{3}\\right)^{q}$, eine Potenz einer Potenz. Da werden die Hochzahlen malgenommen, nicht addiert: $\\left(2^{3}\\right)^{q} = 2^{3 \\cdot q}$.',
      short: 'Potenz einer Potenz: $\\left(2^{3}\\right)^{q} = 2^{3 \\cdot q}$, malnehmen.',
    },
  },
  {
    id: 'wg-basis-mal',
    step: 'basis',
    name: 'Basis mal Hochzahl gerechnet',
    wrongFormula: '8^{\\frac{2}{3}} = \\frac{16}{3}',
    why: {
      detailed: 'Eine Potenz ist kein Produkt aus Basis und Hochzahl. Eine Bruch-Hochzahl heißt Wurzel ziehen und potenzieren: $c^{\\frac{m}{n}} = \\left(\\sqrt[n]{c}\\right)^{m}$. Am einfachsten schreibst du $c$ als Potenz seiner Primzahl.',
      short: '$c^{\\frac{m}{n}} = \\left(\\sqrt[n]{c}\\right)^{m}$, nicht $c \\cdot \\frac{m}{n}$.',
    },
  },
  // --- Ergebnis ---
  {
    id: 'wg-erg-negativ-minus',
    step: 'ergebnis',
    name: 'Negative Hochzahl als Minus gelesen',
    wrongFormula: 'a^{-\\frac{1}{2}} = -a^{\\frac{1}{2}}',
    why: {
      detailed: 'Eine negative Hochzahl macht das Ergebnis nicht negativ. Sie bedeutet den Kehrwert: $a^{-q} = \\frac{1}{a^{q}}$. Die Potenz wandert mit positiver Hochzahl in den Nenner.',
      short: 'Negative Hochzahl heißt Kehrwert: $a^{-q} = \\frac{1}{a^{q}}$.',
    },
  },
  {
    id: 'wg-erg-negativ-weg',
    step: 'ergebnis',
    name: 'Das Minus der Hochzahl übersehen',
    wrongFormula: '2^{-1} \\cdot 3^{-1} = 6',
    why: {
      detailed: 'Das Minus in der Hochzahl darf nicht verschwinden: Es bedeutet den Kehrwert, $a^{-q} = \\frac{1}{a^{q}}$. Die Potenz wandert mit positiver Hochzahl in den Nenner.',
      short: 'Das Minus heißt Kehrwert: $a^{-q} = \\frac{1}{a^{q}}$.',
    },
  },
  {
    id: 'wg-erg-mal-hoch',
    step: 'ergebnis',
    name: 'Basis mal Hochzahl statt Potenz',
    wrongFormula: '2^{3} = 6',
    why: {
      detailed: 'Die Hochzahl zählt die Faktoren: $2^{3} = 2 \\cdot 2 \\cdot 2$. Mit der Hochzahl malgenommen wird die Basis nicht.',
      short: 'Die Hochzahl zählt die Faktoren: $2^{3} = 2 \\cdot 2 \\cdot 2$.',
    },
  },
  {
    id: 'wg-erg-kehrwert',
    step: 'ergebnis',
    name: 'Beim Schreiben als Wurzel Wurzelexponent und Hochzahl vertauscht',
    wrongFormula: 'a^{\\frac{2}{3}} = \\sqrt{a^{3}}',
    why: {
      detailed: 'Der Nenner der Hochzahl wird zum Wurzelexponenten, der Zähler bleibt Hochzahl unter der Wurzel: $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$. Ist die Hochzahl größer als $1$, ziehst du die ganzen Faktoren vor die Wurzel.',
      short: 'Nenner wird Wurzelexponent: $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$.',
    },
  },
  {
    id: 'wg-erg-hoch-vergessen',
    step: 'ergebnis',
    name: 'Den Zähler der Hochzahl vergessen',
    wrongFormula: 'a^{\\frac{2}{3}} = \\sqrt[3]{a}',
    why: {
      detailed: 'Der Zähler der Hochzahl bleibt als Hochzahl unter der Wurzel stehen: $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$. Nur bei $a^{\\frac{1}{n}}$ steht $a$ allein unter der Wurzel.',
      short: 'Der Zähler bleibt Hochzahl: $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$.',
    },
  },
  // --- Unter eine Wurzel ---
  {
    id: 'wg-eine-plus',
    step: 'eine',
    name: 'Unter der Wurzel addiert statt malgenommen',
    wrongFormula: '\\sqrt{8} \\cdot \\sqrt{2} = \\sqrt{10}',
    why: {
      detailed: 'Wurzeln mit gleichem Wurzelexponenten nimmst du mal, indem du die Zahlen darunter **malnimmst**: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a \\cdot b}$, beim Teilen teilst du sie. Für Summen gibt es kein solches Gesetz.',
      short: '$\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$ und $\\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}} = \\sqrt[n]{\\frac{a}{b}}$.',
    },
  },
  {
    id: 'wg-eine-mal',
    step: 'eine',
    name: 'Beim Teilen die Zahlen unter der Wurzel malgenommen',
    wrongFormula: '\\frac{\\sqrt{8}}{\\sqrt{2}} = \\sqrt{16}',
    why: {
      detailed: 'Steht eine Wurzel im Nenner, wird ihr Radikand geteilt, nicht malgenommen: $\\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}} = \\sqrt[n]{\\frac{a}{b}}$. Was unten steht, kommt auch unter der gemeinsamen Wurzel nach unten.',
      short: 'Wurzel im Nenner: teilen, $\\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}} = \\sqrt[n]{\\frac{a}{b}}$.',
    },
  },
  {
    id: 'wg-eine-ohne',
    step: 'eine',
    name: 'Die Wurzel weggelassen',
    wrongFormula: '\\sqrt{8} \\cdot \\sqrt{2} = 16',
    why: {
      detailed: 'Beim Malnehmen bleibt die Wurzel über dem Produkt stehen: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a \\cdot b}$. Erst danach ziehst du sie, so weit es geht.',
      short: 'Die Wurzel bleibt: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$.',
    },
  },
  {
    id: 'wg-eine-index',
    step: 'eine',
    name: 'Wurzelexponenten addiert',
    wrongFormula: '\\sqrt{8} \\cdot \\sqrt{2} = \\sqrt[4]{16}',
    why: {
      detailed: 'Bei gleichem Wurzelexponenten bleibt er beim Malnehmen gleich: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$. Als Potenzen: $a^{\\frac{1}{n}} \\cdot b^{\\frac{1}{n}} = (a b)^{\\frac{1}{n}}$, die Hochzahl ändert sich nicht.',
      short: 'Der Wurzelexponent bleibt: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$.',
    },
  },
  {
    id: 'wg-eine-koeff',
    step: 'eine',
    name: 'Zahl vor der Wurzel ohne Hochzahl unter die Wurzel geholt',
    wrongFormula: '2\\sqrt{3} \\cdot \\sqrt{6} = \\sqrt{36}',
    why: {
      detailed: 'Eine Zahl vor der Wurzel bleibt am einfachsten davor stehen. Holst du sie unter die Wurzel, muss sie die Hochzahl bekommen: $c\\sqrt[n]{a} = \\sqrt[n]{c^{n} \\cdot a}$, z. B. $2\\sqrt{3} = \\sqrt{4 \\cdot 3}$.',
      short: 'Zahl vor der Wurzel davor lassen; unter der Wurzel wäre sie $c^{n}$.',
    },
  },
  // --- Teilweise Wurzel ziehen ---
  {
    id: 'wg-teil-quadrat',
    step: 'ziehen',
    name: 'Den Faktor herausgeholt, ohne die Wurzel aus ihm zu ziehen',
    wrongFormula: '\\sqrt{72} = 36\\sqrt{2}',
    why: {
      detailed: 'Zerlege den Radikanden in eine Potenz und einen Rest, z. B. $72 = 36 \\cdot 2$. Vor die Wurzel kommt die **Wurzel** dieser Potenz: $\\sqrt[n]{c^{n} \\cdot a} = c\\sqrt[n]{a}$, nicht $c^{n}$ selbst.',
      short: 'Vor die Wurzel kommt die Wurzel des Faktors: $\\sqrt[n]{c^{n} a} = c\\sqrt[n]{a}$.',
    },
  },
  {
    id: 'wg-teil-halbiert',
    step: 'ziehen',
    name: 'Wurzel ziehen mit Teilen verwechselt',
    wrongFormula: '\\sqrt{72} = 18\\sqrt{2}',
    why: {
      detailed: 'Die Quadratwurzel aus $c^{2}$ ist $c$, nicht $\\frac{c^{2}}{2}$: Gesucht ist die Zahl, die mit sich selbst malgenommen den Faktor ergibt. Bei der dritten Wurzel die Zahl, die dreimal malgenommen den Faktor ergibt.',
      short: '$\\sqrt{c^{2}} = c$: die Zahl, die mit sich selbst malgenommen $c^{2}$ ergibt.',
    },
  },
  {
    id: 'wg-teil-rest',
    step: 'ziehen',
    name: 'Den Rest ohne Wurzel herausgeholt',
    wrongFormula: '\\sqrt{72} = 12',
    why: {
      detailed: 'Nur der Faktor, aus dem sich die Wurzel ziehen lässt, kommt vor die Wurzel. Der Rest bleibt darunter: $\\sqrt[n]{c^{n} \\cdot a} = c\\sqrt[n]{a}$.',
      short: 'Der Rest bleibt unter der Wurzel: $\\sqrt[n]{c^{n} a} = c\\sqrt[n]{a}$.',
    },
  },
  {
    id: 'wg-teil-restweg',
    step: 'ziehen',
    name: 'Den Rest unter der Wurzel vergessen',
    wrongFormula: '\\sqrt{72} = 6',
    why: {
      detailed: 'Nach dem Zerlegen $\\sqrt[n]{c^{n} \\cdot a} = \\sqrt[n]{c^{n}} \\cdot \\sqrt[n]{a} = c\\sqrt[n]{a}$ bleibt der Rest als Wurzel stehen. Er fällt nur weg, wenn er $1$ ist.',
      short: 'Der Rest bleibt als Wurzel stehen: $\\sqrt[n]{c^{n} a} = c\\sqrt[n]{a}$.',
    },
  },
  {
    id: 'wg-teil-index',
    step: 'ziehen',
    name: 'Den Wurzelexponenten vergessen',
    wrongFormula: '\\sqrt[3]{54} = 3\\sqrt{2}',
    why: {
      detailed: 'Was unter der Wurzel bleibt, steht weiter unter derselben Wurzel: $\\sqrt[n]{c^{n} \\cdot a} = c\\sqrt[n]{a}$. Aus einer dritten Wurzel wird keine Quadratwurzel.',
      short: 'Der Rest bleibt unter derselben Wurzel: $\\sqrt[3]{c^{3} a} = c\\sqrt[3]{a}$.',
    },
  },
  {
    id: 'wg-teil-bruch',
    step: 'ziehen',
    name: 'Nur im Zähler die Wurzel gezogen',
    wrongFormula: '\\sqrt{\\frac{4}{3}} = \\frac{2}{3}',
    why: {
      detailed: 'Die Wurzel eines Bruchs gilt für Zähler **und** Nenner: $\\sqrt[n]{\\frac{a}{b}} = \\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}}$. Lässt sich im Nenner keine Wurzel ziehen, bleibt sie dort stehen, bis du den Nenner rational machst.',
      short: 'Wurzel aus Zähler und Nenner: $\\sqrt[n]{\\frac{a}{b}} = \\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}}$.',
    },
  },
  // --- Nenner rational machen ---
  {
    id: 'wg-erw-nurnenner',
    step: 'erweitern',
    name: 'Nur den Nenner erweitert',
    wrongFormula: '\\frac{2}{\\sqrt{3}} = \\frac{2}{3}',
    why: {
      detailed: 'Erweitern heißt Zähler **und** Nenner mit demselben Faktor malnehmen, sonst ändert sich der Wert: $\\frac{a}{\\sqrt{b}} = \\frac{a \\cdot \\sqrt{b}}{\\sqrt{b} \\cdot \\sqrt{b}}$.',
      short: 'Zähler und Nenner mit derselben Wurzel malnehmen.',
    },
  },
  {
    id: 'wg-erw-hoch',
    step: 'erweitern',
    name: 'Die Wurzel aus dem Nenner nach oben geschrieben',
    wrongFormula: '\\frac{2}{\\sqrt{3}} = 2\\sqrt{3}',
    why: {
      detailed: 'Eine Wurzel darf nicht einfach vom Nenner in den Zähler wandern. Du erweiterst: $\\frac{a}{\\sqrt{b}} = \\frac{a\\sqrt{b}}{\\sqrt{b} \\cdot \\sqrt{b}}$, und im Nenner bleibt $\\sqrt{b} \\cdot \\sqrt{b} = b$ stehen.',
      short: 'Erweitern, nicht verschieben: im Nenner bleibt $\\sqrt{b} \\cdot \\sqrt{b} = b$.',
    },
  },
  {
    id: 'wg-erw-quadrat',
    step: 'erweitern',
    name: 'Wurzel mal Wurzel als Quadrat gerechnet',
    wrongFormula: '\\frac{2}{\\sqrt{3}} = \\frac{2\\sqrt{3}}{9}',
    why: {
      detailed: 'Eine Wurzel mal sich selbst ergibt die Zahl darunter: $\\sqrt{b} \\cdot \\sqrt{b} = \\sqrt{b^{2}} = b$. Quadriert wird dabei nichts.',
      short: '$\\sqrt{b} \\cdot \\sqrt{b} = b$.',
    },
  },
  {
    id: 'wg-erw-wieq',
    step: 'erweitern',
    name: 'Bei der dritten Wurzel wie bei der Quadratwurzel erweitert',
    wrongFormula: '\\frac{2}{\\sqrt[3]{4}} = \\frac{2\\sqrt[3]{4}}{4}',
    why: {
      detailed: 'Bei der dritten Wurzel reicht es nicht, mit derselben Wurzel zu erweitern: $\\sqrt[3]{b} \\cdot \\sqrt[3]{b} = \\sqrt[3]{b^{2}}$ ist immer noch eine Wurzel. Erweitere so, dass unter der Wurzel im Nenner eine dritte Potenz steht, z. B. $\\sqrt[3]{4} \\cdot \\sqrt[3]{2} = \\sqrt[3]{8} = 2$.',
      short: 'Unter der dritten Wurzel im Nenner muss eine dritte Potenz entstehen.',
    },
  },
  // --- Kürzen ---
  {
    id: 'wg-kuerzen-radikand',
    step: 'kuerzen',
    name: 'Gegen die Zahl unter der Wurzel gekürzt',
    wrongFormula: '\\frac{6\\sqrt{3}}{3} = 6',
    why: {
      detailed: 'Kürzen darfst du nur Faktoren, die außerhalb der Wurzel stehen. Die Zahl unter der Wurzel ist nicht dieselbe wie die Zahl davor: $\\sqrt{3}$ ist nicht $3$.',
      short: 'Nur Zahlen vor der Wurzel kürzen, nie die unter der Wurzel.',
    },
  },
  {
    id: 'wg-kuerzen-beide',
    step: 'kuerzen',
    name: 'Doppelt gekürzt: vor und unter der Wurzel',
    wrongFormula: '\\frac{6\\sqrt{3}}{3} = 2',
    why: {
      detailed: 'Mit dem Nenner kürzt du einmal, und zwar nur Zahlen außerhalb der Wurzel. Die Wurzel bleibt, wie sie ist.',
      short: 'Einmal kürzen, und nur außerhalb der Wurzel.',
    },
  },
  {
    id: 'wg-kuerzen-abgezogen',
    step: 'kuerzen',
    name: 'Abgezogen statt geteilt',
    wrongFormula: '\\frac{6\\sqrt{3}}{3} = 3\\sqrt{3}',
    why: {
      detailed: 'Kürzen heißt Zähler und Nenner durch dieselbe Zahl teilen: $\\frac{c \\cdot d}{d} = c$. Abziehen ändert den Wert.',
      short: 'Kürzen heißt teilen, nicht abziehen.',
    },
  },
]

const BY_ID = new Map(ROOT_ERROR_RULES.map((r) => [r.id, r]))

export function rootErrorRule(id: string): RootErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
