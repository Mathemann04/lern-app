import type { Explanation } from '../explain/texts.ts'

// Typische Fehler bei den Potenzgesetzen (M13 Schritt 5c-2a), Vorsilbe „pot-“. Jeder Fehler hat ein Beispiel aus dem Katalog
// (docs/PLAN-M13.md, „Potenzgesetze: so gebaut“) und eine eigene Erklärung, die das Gesetz zeigt, aber nie das Ergebnis des
// Schritts verrät. step sagt, in welchem Schritt des Rechenwegs der Fehler als falsche Antwort vorkommt (solve.ts).

export type PowerStepKind = 'klammer' | 'basis' | 'zusammenfassen' | 'ergebnis' | 'ausklammern' | 'hochzahl'

export type PowerErrorRule = {
  readonly id: string
  readonly step: PowerStepKind
  // Name des Fehlers (Text mit $…$-Formeln)
  readonly name: string
  // Beispiel aus dem Fehlerkatalog (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

export const POWER_ERROR_RULES: readonly PowerErrorRule[] = [
  // --- Klammer mit Hochzahl auflösen ---
  {
    id: 'pot-klammer-zahl',
    step: 'klammer',
    name: 'Die Zahl in der Klammer nicht potenziert',
    wrongFormula: '\\left(2a^{3}\\right)^{2} = 2a^{6}',
    why: {
      detailed: 'Die Hochzahl außen gilt für **jeden** Faktor in der Klammer, auch für die Zahl: $(c \\cdot a)^{n} = c^{n} \\cdot a^{n}$. Die Zahl wird also auch potenziert.',
      short: 'Auch die Zahl in der Klammer bekommt die Hochzahl: $(c \\cdot a)^{n} = c^{n} a^{n}$.',
    },
  },
  {
    id: 'pot-klammer-zahl-mal',
    step: 'klammer',
    name: 'Die Zahl in der Klammer mit der Hochzahl malgenommen',
    wrongFormula: '\\left(3a\\right)^{4} = 12a^{4}',
    why: {
      detailed: 'Die Zahl in der Klammer wird potenziert, nicht mit der Hochzahl malgenommen: $(c \\cdot a)^{n} = c^{n} \\cdot a^{n}$, und $c^{n}$ heißt $c$ $n$-mal mit sich selbst malgenommen.',
      short: 'Die Zahl wird potenziert: $c^{n} = c \\cdot c \\cdot \\ldots \\cdot c$, nicht $c \\cdot n$.',
    },
  },
  {
    id: 'pot-klammer-addiert',
    step: 'klammer',
    name: 'Bei einer Potenz in der Klammer die Hochzahlen addiert statt malgenommen',
    wrongFormula: '\\left(a^{3}\\right)^{2} = a^{5}',
    why: {
      detailed: 'Eine Potenz wird potenziert, indem man die Hochzahlen **malnimmt**: $\\left(a^{m}\\right)^{n} = a^{m \\cdot n}$. Addiert werden die Hochzahlen nur, wenn zwei Potenzen mit gleicher Basis malgenommen werden: $a^{m} \\cdot a^{n} = a^{m + n}$.',
      short: 'Potenz einer Potenz: Hochzahlen malnehmen, $\\left(a^{m}\\right)^{n} = a^{m \\cdot n}$.',
    },
  },
  {
    id: 'pot-klammer-teil',
    step: 'klammer',
    name: 'Nur den ersten Faktor in der Klammer potenziert',
    wrongFormula: '\\left(a^{2}b\\right)^{3} = a^{6}b',
    why: {
      detailed: 'Die Hochzahl außen gilt für **alle** Faktoren in der Klammer: $(a \\cdot b)^{n} = a^{n} \\cdot b^{n}$. Jeder Faktor bekommt sie, auch der hinterste.',
      short: 'Jeder Faktor in der Klammer bekommt die Hochzahl: $(a \\cdot b)^{n} = a^{n} b^{n}$.',
    },
  },
  {
    id: 'pot-klammer-nenner',
    step: 'klammer',
    name: 'Bei einem Bruch in der Klammer den Nenner nicht potenziert',
    wrongFormula: '\\left(\\frac{a^{2}}{b}\\right)^{3} = \\frac{a^{6}}{b}',
    why: {
      detailed: 'Bei einem Bruch in der Klammer werden Zähler **und** Nenner potenziert: $\\left(\\frac{a}{b}\\right)^{n} = \\frac{a^{n}}{b^{n}}$.',
      short: 'Zähler und Nenner potenzieren: $\\left(\\frac{a}{b}\\right)^{n} = \\frac{a^{n}}{b^{n}}$.',
    },
  },
  {
    id: 'pot-klammer-minus',
    step: 'klammer',
    name: 'Beim Malnehmen der Hochzahlen das Vorzeichen falsch bestimmt',
    wrongFormula: '\\left(a^{-2}\\right)^{-3} = a^{-6}',
    why: {
      detailed: 'Beim Malnehmen der Hochzahlen gelten die Vorzeichenregeln: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus. Also $\\left(a^{-m}\\right)^{-k} = a^{m \\cdot k}$ und $\\left(a^{-m}\\right)^{k} = a^{-m \\cdot k}$.',
      short: 'Vorzeichenregeln: $\\left(a^{-m}\\right)^{-k} = a^{m k}$, $\\left(a^{-m}\\right)^{k} = a^{-m k}$.',
    },
  },
  {
    id: 'pot-klammer-hoch-hoch',
    step: 'klammer',
    name: 'Die Hochzahlen potenziert statt malgenommen',
    wrongFormula: '\\left(a^{3}\\right)^{2} = a^{9}',
    why: {
      detailed: 'Bei einer Potenz in der Klammer werden die Hochzahlen **malgenommen**: $\\left(a^{m}\\right)^{k} = a^{m \\cdot k}$, denn man nimmt $a^{m}$ genau $k$-mal mal. Die Hochzahl $m^{k}$ gehört zu $a^{\\left(m^{k}\\right)}$, das ist etwas anderes.',
      short: 'Hochzahlen malnehmen, nicht potenzieren: $\\left(a^{m}\\right)^{k} = a^{m \\cdot k}$.',
    },
  },
  // --- Zahlen als Potenzen derselben Basis ---
  {
    id: 'pot-zahl-basis',
    step: 'basis',
    name: 'Die Zahl durch die kleinere Basis ersetzt, ohne deren Hochzahl',
    wrongFormula: '4^{3} = 2^{3}',
    why: {
      detailed: 'Erst die Zahl als Potenz schreiben, z. B. $4 = 2^{2}$, dann die Klammer auflösen: $4^{k} = \\left(2^{2}\\right)^{k} = 2^{2k}$. Die Hochzahl der Zahl selbst darf nicht verloren gehen.',
      short: 'Zahl als Potenz schreiben und die Hochzahlen malnehmen: $4^{k} = \\left(2^{2}\\right)^{k} = 2^{2k}$.',
    },
  },
  // --- Potenzen mit gleicher Basis zusammenfassen ---
  {
    id: 'pot-mal-statt-plus',
    step: 'zusammenfassen',
    name: 'Beim Malnehmen gleicher Basen die Hochzahlen malgenommen statt addiert',
    wrongFormula: 'a^{3} \\cdot a^{4} = a^{12}',
    why: {
      detailed: 'Potenzen mit gleicher Basis nimmt man mal, indem man die Hochzahlen **addiert**: $a^{m} \\cdot a^{n} = a^{m + n}$. Man zählt einfach alle Faktoren $a$ zusammen. Malgenommen werden Hochzahlen nur bei einer Potenz in der Klammer, $\\left(a^{m}\\right)^{n}$.',
      short: 'Gleiche Basis malnehmen: Hochzahlen addieren, $a^{m} \\cdot a^{n} = a^{m + n}$.',
    },
  },
  {
    id: 'pot-basen-mal',
    step: 'zusammenfassen',
    name: 'Die Basen malgenommen und die Hochzahlen addiert',
    wrongFormula: '2^{3} \\cdot 2^{4} = 4^{7}',
    why: {
      detailed: 'Bei gleicher Basis bleibt die Basis stehen, nur die Hochzahlen werden addiert: $a^{m} \\cdot a^{n} = a^{m + n}$. Die Basen selbst nimmt man nicht mal.',
      short: 'Die Basis bleibt: $a^{m} \\cdot a^{n} = a^{m + n}$.',
    },
  },
  {
    id: 'pot-geteilt-statt-minus',
    step: 'zusammenfassen',
    name: 'Beim Teilen gleicher Basen die Hochzahlen geteilt statt subtrahiert',
    wrongFormula: '\\frac{a^{6}}{a^{2}} = a^{3}',
    why: {
      detailed: 'Potenzen mit gleicher Basis teilt man, indem man die Hochzahlen **subtrahiert**: $\\frac{a^{m}}{a^{n}} = a^{m - n}$. Man kürzt so viele Faktoren $a$, wie im Nenner stehen.',
      short: 'Gleiche Basis teilen: Hochzahlen subtrahieren, $\\frac{a^{m}}{a^{n}} = a^{m - n}$.',
    },
  },
  {
    id: 'pot-nenner-plus',
    step: 'zusammenfassen',
    name: 'Die Hochzahl aus dem Nenner addiert statt subtrahiert',
    wrongFormula: '\\frac{a^{5}}{a^{2}} = a^{7}',
    why: {
      detailed: 'Steht eine Potenz im Nenner, wird ihre Hochzahl **abgezogen**: $\\frac{a^{m}}{a^{n}} = a^{m - n}$. Addiert wird nur bei Potenzen, die malgenommen werden.',
      short: 'Hochzahl aus dem Nenner abziehen: $\\frac{a^{m}}{a^{n}} = a^{m - n}$.',
    },
  },
  {
    id: 'pot-minus-uebersehen',
    step: 'zusammenfassen',
    name: 'Das Minus einer negativen Hochzahl übersehen',
    wrongFormula: 'a^{5} \\cdot a^{-2} = a^{7}',
    why: {
      detailed: 'Das Minus gehört zur Hochzahl und rechnet mit: $a^{m} \\cdot a^{-k} = a^{m + (-k)} = a^{m - k}$ und $\\frac{a^{m}}{a^{-k}} = a^{m - (-k)} = a^{m + k}$.',
      short: 'Das Minus der Hochzahl rechnet mit: $a^{m} \\cdot a^{-k} = a^{m - k}$.',
    },
  },
  {
    id: 'pot-falsch-herum',
    step: 'zusammenfassen',
    name: 'Nenner minus Zähler gerechnet statt Zähler minus Nenner',
    wrongFormula: '\\frac{a^{2}}{a^{5}} = a^{3}',
    why: {
      detailed: 'Es heißt immer Hochzahl oben **minus** Hochzahl unten: $\\frac{a^{m}}{a^{n}} = a^{m - n}$. Ist die Hochzahl unten größer, wird das Ergebnis negativ, also $\\frac{1}{a^{\\ldots}}$.',
      short: 'Oben minus unten: $\\frac{a^{m}}{a^{n}} = a^{m - n}$, auch wenn das negativ wird.',
    },
  },
  {
    id: 'pot-minus-klammer',
    step: 'zusammenfassen',
    name: 'Beim Abziehen einer Hochzahl wie $n - 1$ nicht beide Teile abgezogen',
    wrongFormula: '\\frac{a^{2n}}{a^{n - 1}} = a^{n - 1}',
    why: {
      detailed: 'Die ganze Hochzahl des Nenners wird abgezogen, also mit Klammer: $\\frac{a^{m}}{a^{n - 1}} = a^{m - (n - 1)} = a^{m - n + 1}$. Das Minus vor der Klammer dreht beide Vorzeichen um.',
      short: 'Die ganze Hochzahl abziehen, mit Klammer: $a^{m - (n - 1)} = a^{m - n + 1}$.',
    },
  },
  // --- Ergebnis ohne negative Hochzahlen, Zahlen ausrechnen ---
  {
    id: 'pot-negativ-minus',
    step: 'ergebnis',
    name: 'Eine negative Hochzahl als Minus vor der Potenz gelesen',
    wrongFormula: '2^{-3} = -8',
    why: {
      detailed: 'Eine negative Hochzahl ändert das Vorzeichen nicht, sie bedeutet den Kehrwert: $a^{-n} = \\frac{1}{a^{n}}$. Die Potenz wandert nur in den Nenner; das Vorzeichen bleibt, wie es mit positiver Hochzahl wäre.',
      short: 'Negative Hochzahl heißt Kehrwert, nicht Minus: $a^{-n} = \\frac{1}{a^{n}}$.',
    },
  },
  {
    id: 'pot-negativ-zahl',
    step: 'ergebnis',
    name: 'Die Zahl davor mit in den Nenner genommen',
    wrongFormula: '3a^{-2} = \\frac{1}{3a^{2}}',
    why: {
      detailed: 'Die negative Hochzahl gehört nur zu ihrer Basis: $c \\cdot a^{-n} = \\frac{c}{a^{n}}$. Die Zahl davor bleibt im Zähler.',
      short: 'Nur die Potenz wandert in den Nenner: $c \\cdot a^{-n} = \\frac{c}{a^{n}}$.',
    },
  },
  {
    id: 'pot-negativ-bleibt',
    step: 'ergebnis',
    name: 'Die Potenz in den Nenner gebracht, aber das Minus der Hochzahl behalten',
    wrongFormula: 'a^{-4} = \\frac{1}{a^{-4}}',
    why: {
      detailed: 'Beim Umzug in den Nenner dreht sich das Vorzeichen der Hochzahl um: $a^{-n} = \\frac{1}{a^{n}}$. Mit dem Minus im Nenner stünde wieder der Kehrwert da.',
      short: 'Im Nenner ohne Minus: $a^{-n} = \\frac{1}{a^{n}}$.',
    },
  },
  {
    id: 'pot-null-null',
    step: 'ergebnis',
    name: 'Eine Potenz mit der Hochzahl 0 gleich 0 gesetzt',
    wrongFormula: 'a^{0} = 0',
    why: {
      detailed: 'Jede Potenz mit der Hochzahl 0 ist 1 (für $a \\ne 0$): $a^{0} = 1$. Das folgt aus $\\frac{a^{n}}{a^{n}} = a^{n - n} = a^{0}$, und der Bruch ist 1.',
      short: 'Hochzahl 0 ergibt 1: $a^{0} = 1$.',
    },
  },
  {
    id: 'pot-null-basis',
    step: 'ergebnis',
    name: 'Eine Potenz mit der Hochzahl 0 als die Basis selbst gelesen',
    wrongFormula: 'a^{0} = a',
    why: {
      detailed: 'Die Basis selbst ist $a^{1}$. Mit der Hochzahl 0 bleibt kein Faktor $a$ übrig: $a^{0} = 1$.',
      short: '$a^{1} = a$, aber $a^{0} = 1$.',
    },
  },
  {
    id: 'pot-mal-hoch',
    step: 'ergebnis',
    name: 'Basis mal Hochzahl gerechnet statt potenziert',
    wrongFormula: '2^{5} = 10',
    why: {
      detailed: 'Die Hochzahl sagt, wie oft die Basis mit sich selbst malgenommen wird: $a^{n} = a \\cdot a \\cdot \\ldots \\cdot a$ mit $n$ Faktoren. $a \\cdot n$ ist etwas anderes.',
      short: '$a^{n}$ heißt $n$ Faktoren $a$, nicht $a \\cdot n$.',
    },
  },
  {
    id: 'pot-verzaehlt',
    step: 'ergebnis',
    name: 'Beim Ausrechnen einer Potenz einen Faktor zu wenig gezählt',
    wrongFormula: '2^{5} = 16',
    why: {
      detailed: 'Die Hochzahl zählt die **Faktoren**, nicht die Malzeichen: $a^{n} = a \\cdot a \\cdot \\ldots \\cdot a$ hat $n$ Faktoren und $n - 1$ Malzeichen, z. B. $3^{2} = 3 \\cdot 3$.',
      short: '$a^{n}$ hat $n$ Faktoren $a$ (und $n - 1$ Malzeichen).',
    },
  },
  {
    id: 'pot-vorzeichen-basis',
    step: 'ergebnis',
    name: '$-a^{n}$ mit $(-a)^{n}$ verwechselt',
    wrongFormula: '-3^{2} = 9',
    why: {
      detailed: 'Ohne Klammer gehört die Hochzahl nur zur Zahl, das Minus steht davor: $-3^{2} = -(3^{2})$. Mit Klammer wird die negative Zahl potenziert: $(-3)^{2} = 9$. Eine negative Basis mit gerader Hochzahl ergibt Plus, mit ungerader Minus.',
      short: 'Ohne Klammer: $-a^{n} = -(a^{n})$; mit Klammer: gerade Hochzahl Plus, ungerade Minus.',
    },
  },
  // --- Gleiche Hochzahl ---
  {
    id: 'pot-gleiche-hoch-plus',
    step: 'hochzahl',
    name: 'Bei gleicher Hochzahl die Hochzahlen addiert',
    wrongFormula: '2^{3} \\cdot 5^{3} = 10^{6}',
    why: {
      detailed: 'Bei gleicher Hochzahl nimmt man die Basen mal und **behält** die Hochzahl: $a^{n} \\cdot b^{n} = (a \\cdot b)^{n}$. Addiert werden Hochzahlen nur bei gleicher Basis.',
      short: 'Gleiche Hochzahl: $a^{n} \\cdot b^{n} = (a b)^{n}$, die Hochzahl bleibt.',
    },
  },
  {
    id: 'pot-basen-plus',
    step: 'hochzahl',
    name: 'Bei gleicher Hochzahl die Basen addiert bzw. abgezogen statt malgenommen bzw. geteilt',
    wrongFormula: '2^{3} \\cdot 5^{3} = 7^{3}',
    why: {
      detailed: 'Bei gleicher Hochzahl werden die Basen so verbunden, wie die Potenzen verbunden sind: malgenommen bzw. geteilt, $a^{n} \\cdot b^{n} = (a \\cdot b)^{n}$ und $\\frac{a^{n}}{b^{n}} = \\left(\\frac{a}{b}\\right)^{n}$. Addieren oder Abziehen der Basen gibt es dabei nicht.',
      short: '$a^{n} b^{n} = (a b)^{n}$, $\\frac{a^{n}}{b^{n}} = \\left(\\frac{a}{b}\\right)^{n}$: Basen malnehmen bzw. teilen.',
    },
  },
  // --- Ausklammern (Stufe 4) ---
  {
    id: 'pot-summe-hoch',
    step: 'ausklammern',
    name: 'Eine Summe von Potenzen wie ein Produkt zusammengefasst',
    wrongFormula: '2^{n + 3} + 2^{n} = 2^{2n + 3}',
    why: {
      detailed: 'Die Potenzgesetze gelten nur für Produkte und Quotienten. Für eine Summe oder Differenz gibt es kein Gesetz: $a^{m} + a^{n}$ lässt sich nicht zu einer Potenz zusammenfassen. Man klammert die kleinere Potenz aus: $a^{n + k} + a^{n} = a^{n}\\left(a^{k} + 1\\right)$.',
      short: 'Keine Regel für Summen: ausklammern, $a^{n + k} + a^{n} = a^{n}\\left(a^{k} + 1\\right)$.',
    },
  },
  {
    id: 'pot-ausklammern-eins',
    step: 'ausklammern',
    name: 'Beim Ausklammern den Summand mit der kleinsten Potenz in der Klammer vergessen',
    wrongFormula: '2^{n + 3} - 2^{n} = 2^{n} \\cdot 2^{3}',
    why: {
      detailed: 'Wird die Potenz eines Summanden ganz ausgeklammert, bleibt von ihm in der Klammer seine Zahl stehen, ohne Zahl eine 1: $a^{n + k} - a^{n} = a^{n}\\left(a^{k} - 1\\right)$ und $a^{n + k} + c \\cdot a^{n} = a^{n}\\left(a^{k} + c\\right)$. Probe: ausmultiplizieren.',
      short: 'Vom ganz ausgeklammerten Summanden bleibt seine Zahl bzw. 1: $a^{n}\\left(a^{k} - 1\\right)$.',
    },
  },
  {
    id: 'pot-ausklammern-hoch',
    step: 'ausklammern',
    name: 'Beim Ausklammern die Hochzahlen in der Klammer nicht verkleinert',
    wrongFormula: '2^{n + 3} - 2^{n} = 2^{n}\\left(2^{n + 3} - 1\\right)',
    why: {
      detailed: 'Ausklammern heißt durch die ausgeklammerte Potenz teilen: In der Klammer steht $\\frac{a^{n + k}}{a^{n}} = a^{k}$, die Hochzahl wird also um die ausgeklammerte kleiner. Zur Probe ausmultiplizieren.',
      short: 'In der Klammer steht $\\frac{a^{n + k}}{a^{n}} = a^{k}$: Hochzahl verkleinern.',
    },
  },
]

const BY_ID = new Map(POWER_ERROR_RULES.map((r) => [r.id, r]))

export function powerErrorRule(id: string): PowerErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
