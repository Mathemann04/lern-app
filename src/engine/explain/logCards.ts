import type { Card } from './cards.ts'

// Lernkarten zu den Logarithmengesetzen (M13 Schritt 5c-3a) im Ordner „Terme umformen“. Beispiele sind Aufgaben des Baukastens
// (engine/logs/tasks.ts: Stufe, Familie und Startwert); den Rechenweg rechnet die Engine. Jeder typische Fehler „log-…“ steht
// auf genau einer Karte; welche Karte ein Schritt zeigt, steht in LOG_STEP_CARDS (logs/logEngine.ts).

const r = String.raw

export const LOG_CARD_LIST: readonly Card[] = [
  {
    id: 'log-zahl',
    topic: 'brueche',
    title: 'Logarithmus einer Zahl',
    level: 1,
    rules: [],
    formulas: [r`\log_{b} x = k \iff b^{k} = x`, r`\log_{b} b^{k} = k`, r`\log_{b} 1 = 0`, r`\log_{b} b = 1`],
    memo: 'Der Logarithmus ist eine Hochzahl: $\\log_{b} x$ ist die Zahl, mit der man die Basis $b$ potenzieren muss, damit $x$ herauskommt. Schreibe die Zahl als Potenz der Basis und lies die Hochzahl ab.',
    note: '$\\lg$ ist der Logarithmus zur Basis $10$, $\\ln$ der zur Basis $e$. Zahlen zwischen $0$ und $1$ haben einen negativen Logarithmus, Wurzeln eine Bruch-Hochzahl: $\\log_{2} \\frac{1}{4} = -2$, $\\log_{3}\\sqrt{3} = \\frac{1}{2}$. Umgekehrt lässt sich jede Zahl als Logarithmus schreiben: $k = \\log_{b} b^{k}$.',
    when: 'Wenn im Logarithmus nur eine Zahl steht oder wenn eine Zahl zu einem Logarithmus werden soll.',
    examples: [{ logs: { level: 1, family: 'werte', seed: 2 } }, { logs: { level: 1, family: 'zahlsumme', seed: 2 } }, { logs: { level: 3, family: 'zusammen', seed: 17 } }],
    errors: ['log-wert-teilen', 'log-wert-verzaehlt', 'log-wert-minus', 'log-wert-dezimal', 'log-wert-wurzel', 'log-wert-hochzahl', 'log-wert-kehrwert', 'log-wert-hoch1', 'log-wert-e', 'log-als-zahl', 'log-als-mal'],
  },
  {
    id: 'log-produkt',
    topic: 'brueche',
    title: 'Produkt und Bruch im Logarithmus',
    level: 1,
    rules: [],
    formulas: [r`\log(u \cdot v) = \log u + \log v`, r`\log\frac{u}{v} = \log u - \log v`],
    memo: 'Aus mal wird plus, aus geteilt wird minus. Das gilt in beide Richtungen: Zerlegen macht aus einem Logarithmus eine Summe, Zusammenfassen macht aus einer Summe einen Logarithmus.',
    note: 'Der Grund: Logarithmen sind Hochzahlen, und beim Malnehmen von Potenzen werden die Hochzahlen addiert. Für $\\log(u + v)$ gibt es kein Gesetz. Alle Logarithmen brauchen dieselbe Basis, und was im Logarithmus steht, muss positiv sein.',
    when: 'Wenn im Logarithmus ein Produkt oder Bruch steht (zerlegen) oder wenn mehrere Logarithmen zu einem werden sollen (zusammenfassen).',
    examples: [{ logs: { level: 2, family: 'zerlegen', seed: 1 } }, { logs: { level: 3, family: 'zusammen', seed: 4 } }, { logs: { level: 1, family: 'zahlsumme', seed: 3 } }],
    errors: ['log-zer-mal', 'log-zer-bruch', 'log-zer-plus', 'log-zer-nenner', 'log-zus-summe', 'log-zus-minus', 'log-zus-nenner', 'log-zus-bruch'],
  },
  {
    id: 'log-potenz',
    topic: 'brueche',
    title: 'Hochzahlen und Wurzeln im Logarithmus',
    level: 2,
    rules: [],
    formulas: [r`\log u^{k} = k \cdot \log u`, r`\log\sqrt[n]{u^{m}} = \frac{m}{n} \log u`],
    memo: 'Eine Hochzahl im Logarithmus kommt als Faktor davor, eine Wurzel als Bruch. Umgekehrt wird ein Faktor vor dem Logarithmus zur Hochzahl und ein Bruch zur Wurzel.',
    note: 'Nicht verwechseln: $\\log u^{k} = k \\cdot \\log u$, aber $\\left(\\log u\\right)^{k}$ ist der ganze Logarithmus $k$-mal mit sich selbst malgenommen. Das Gesetz gilt auch für eine Wurzel um einen ganzen Bruch: $\\ln\\sqrt{\\frac{u}{v}} = \\frac{1}{2}\\ln\\frac{u}{v}$.',
    when: 'Bei jeder Potenz und jeder Wurzel im Logarithmus und bei jedem Faktor vor einem Logarithmus, der zusammengefasst werden soll.',
    examples: [{ logs: { level: 2, family: 'zerlegen', seed: 2 } }, { logs: { level: 4, family: 'zusammentief', seed: 1 } }, { logs: { level: 4, family: 'zerlegentief', seed: 3 } }],
    errors: ['log-pot-hoch', 'log-pot-faktor', 'log-pot-wurzel', 'log-pot-hochzahl', 'log-hin-faktor', 'log-hin-hoch', 'log-hin-wurzel', 'log-hin-hochzahl'],
  },
  {
    id: 'log-klammer',
    topic: 'brueche',
    title: 'Klammern und gleiche Logarithmen',
    level: 4,
    rules: [],
    formulas: [r`c\,(a \log u + b) = c\,a \log u + c\,b`, r`a \log u + b \log u = (a + b) \log u`],
    memo: 'Steht nach dem Zerlegen eine Klammer mit einem Faktor davor, nimmst du jeden Summanden mal, auch die Zahlen. Gleiche Logarithmen fasst du danach wie gleichartige Terme zusammen.',
    note: 'Ein Minus vor der Klammer dreht jedes Vorzeichen in der Klammer um. Verschiedene Logarithmen wie $\\ln u$ und $\\ln v$ lassen sich so nicht zusammenfassen.',
    when: 'Wenn eine Wurzel um den ganzen Bruch steht oder ein Faktor vor einem Logarithmus eines Produkts, und am Ende, wenn derselbe Logarithmus mehrmals dasteht.',
    examples: [{ logs: { level: 4, family: 'zerlegentief', seed: 3 } }, { logs: { level: 5, family: 'vereinfachen', seed: 2 } }],
    errors: ['log-aus-teil', 'log-aus-zahl', 'log-aus-minus', 'log-sam-vorzeichen', 'log-sam-mal', 'log-sam-bruch'],
  },
  {
    id: 'log-umkehr',
    topic: 'brueche',
    title: 'Potenz und Logarithmus heben sich auf',
    level: 1,
    rules: [],
    formulas: [r`b^{\log_{b} u} = u`, r`e^{\ln u} = u`, r`b^{k \log_{b} u} = u^{k}`, r`b^{m + k} = b^{m} \cdot b^{k}`],
    memo: 'Potenz und Logarithmus zur selben Basis heben sich auf. Steht in der Hochzahl eine Summe, teilst du die Potenz zuerst in ein Produkt auf; ein Faktor vor dem Logarithmus wird dabei zur Hochzahl.',
    note: 'Genauso gilt $\\log_{b} b^{u} = u$, zum Beispiel $\\ln e^{x} = x$. Eine Zahl in der Hochzahl bleibt als Potenz stehen ($e^{2}$) oder wird ausgerechnet ($10^{2} = 100$).',
    when: 'Wenn in der Hochzahl einer Potenz ein Logarithmus zur selben Basis steht, etwa $e^{\\ldots \\ln \\ldots}$ oder $10^{\\ldots \\lg \\ldots}$.',
    examples: [{ logs: { level: 3, family: 'umkehr', seed: 4 } }, { logs: { level: 1, family: 'umkehrzahl', seed: 3 } }, { logs: { level: 4, family: 'umkehrtief', seed: 3 } }],
    errors: ['log-auf-summe', 'log-auf-minus', 'log-umk-faktor', 'log-umk-wurzel', 'log-umk-produkt', 'log-umk-potenz'],
  },
]
