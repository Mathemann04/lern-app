import type { Card } from './cards.ts'

// Lernkarten zu den Potenzgesetzen (M13 Schritt 5c-2a) im Ordner „Terme umformen“. Beispiele sind Aufgaben des Baukastens
// (engine/powers/tasks.ts: Stufe, Familie und Startwert); den Rechenweg rechnet die Engine. Jeder typische Fehler „pot-…“ steht
// auf genau einer Karte; welche Karte ein Schritt zeigt, steht in POWER_STEP_CARDS (powers/powerEngine.ts).

const r = String.raw

export const POWER_CARD_LIST: readonly Card[] = [
  {
    id: 'pot-gleiche-basis',
    topic: 'brueche',
    title: 'Potenzen mit gleicher Basis',
    level: 1,
    rules: [],
    formulas: [r`a^{m} \cdot a^{k} = a^{m + k}`, r`\frac{a^{m}}{a^{k}} = a^{m - k}`],
    memo: 'Bei gleicher Basis zählst du die Faktoren zusammen: Beim Malnehmen werden die Hochzahlen addiert, beim Teilen abgezogen, und zwar immer oben minus unten. Die Basis bleibt, wie sie ist.',
    note: 'Das Minus einer negativen Hochzahl rechnet mit: $\\frac{a^{5}}{a^{-2}} = a^{5 - (-2)} = a^{7}$. Hat die Hochzahl im Nenner zwei Teile wie $n - 1$, wird sie mit Klammer abgezogen. Mit verschiedenen Basen wie $a^{2} b^{3}$ lässt sich nichts zusammenfassen.',
    when: 'Sobald dieselbe Basis mehrmals vorkommt, oben, unten oder an beiden Stellen.',
    // seit M13 Schritt 5c-2c zuerst ein Beispiel, dessen Bild „Faktoren zählen“ den Fehler „Hochzahlen malgenommen“ zeigt
    examples: [{ pot: { level: 1, family: 'zahlen', seed: 250 } }, { pot: { level: 1, family: 'zahlen', seed: 1 } }, { pot: { level: 2, family: 'produkte', seed: 1 } }],
    errors: ['pot-mal-statt-plus', 'pot-basen-mal', 'pot-geteilt-statt-minus', 'pot-nenner-plus', 'pot-minus-uebersehen', 'pot-falsch-herum', 'pot-minus-klammer'],
  },
  {
    id: 'pot-klammer',
    topic: 'brueche',
    title: 'Klammern mit Hochzahl',
    level: 1,
    rules: [],
    formulas: [r`\left(a^{m}\right)^{k} = a^{m \cdot k}`, r`(a \cdot b)^{k} = a^{k} \cdot b^{k}`, r`\left(\frac{a}{b}\right)^{k} = \frac{a^{k}}{b^{k}}`],
    memo: 'Die Hochzahl außen gilt für jeden Faktor in der Klammer: für Zahlen, für Buchstaben und für den Nenner. Steht in der Klammer schon eine Potenz, werden die beiden Hochzahlen malgenommen.',
    note: 'Für die Vorzeichen gilt wie sonst: Minus mal Minus ergibt Plus, $\\left(a^{-2}\\right)^{-3} = a^{6}$. Eine Summe in der Klammer darfst du so nicht potenzieren: $(a + b)^{2} \\ne a^{2} + b^{2}$.',
    when: 'Bei jeder Klammer, über der eine Hochzahl steht; zuerst die innerste.',
    examples: [{ pot: { level: 2, family: 'produkte', seed: 2 } }, { pot: { level: 3, family: 'bruchklammer', seed: 8 } }],
    errors: ['pot-klammer-zahl', 'pot-klammer-zahl-mal', 'pot-klammer-addiert', 'pot-klammer-hoch-hoch', 'pot-klammer-teil', 'pot-klammer-nenner', 'pot-klammer-minus'],
  },
  {
    id: 'pot-negativ',
    topic: 'brueche',
    title: 'Negative Hochzahl und Hochzahl 0',
    level: 1,
    rules: [],
    formulas: [r`a^{-k} = \frac{1}{a^{k}}`, r`a^{0} = 1`, r`-a^{k} = -\left(a^{k}\right)`],
    memo: 'Eine negative Hochzahl bedeutet den Kehrwert: Die Potenz wandert mit positiver Hochzahl in den Nenner, das Ergebnis wird dadurch nicht negativ. Jede Potenz mit der Hochzahl 0 ist 1.',
    note: 'Nur die Potenz mit der negativen Hochzahl wandert, eine Zahl davor bleibt oben: $3a^{-2} = \\frac{3}{a^{2}}$. Ohne Klammer gehört die Hochzahl nur zur Zahl: $-3^{2} = -9$, aber $(-3)^{2} = 9$. Die Hochzahl zählt die Faktoren: $2^{5} = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$.',
    when: 'Am Schluss, wenn das Ergebnis ohne negative Hochzahlen dastehen soll, und beim Ausrechnen von Zahlen.',
    examples: [{ pot: { level: 1, family: 'zahlen', seed: 2 } }, { pot: { level: 2, family: 'produkte', seed: 3 } }, { pot: { level: 1, family: 'vorzeichen', seed: 1 } }],
    errors: ['pot-negativ-minus', 'pot-negativ-zahl', 'pot-negativ-bleibt', 'pot-null-null', 'pot-null-basis', 'pot-mal-hoch', 'pot-verzaehlt', 'pot-vorzeichen-basis'],
  },
  {
    id: 'pot-zahlen',
    topic: 'brueche',
    title: 'Zahlen als Potenzen, gleiche Hochzahl',
    level: 1,
    rules: [],
    formulas: [r`4^{k} = \left(2^{2}\right)^{k} = 2^{2k}`, r`a^{k} \cdot b^{k} = (a \cdot b)^{k}`, r`\frac{a^{k}}{b^{k}} = \left(\frac{a}{b}\right)^{k}`],
    memo: 'Zahlen wie $4$, $8$, $9$ oder $27$ schreibst du als Potenz einer Primzahl, dann haben alle Potenzen dieselbe Basis. Haben Potenzen dieselbe Hochzahl, nimmst du die Basen mal bzw. teilst sie, und die Hochzahl bleibt.',
    note: 'Beim Umschreiben die Hochzahlen malnehmen: $8^{3} = \\left(2^{3}\\right)^{3} = 2^{9}$, nicht $2^{3}$. Bei gleicher Hochzahl werden die Basen nicht addiert: $2^{3} \\cdot 5^{3} = 10^{3}$.',
    when: 'Wenn verschiedene Zahlen als Basis dastehen, die Potenzen derselben Primzahl sind, oder wenn mehrere Potenzen dieselbe Hochzahl haben.',
    examples: [{ pot: { level: 1, family: 'umschreiben', seed: 1 } }, { pot: { level: 1, family: 'hochzahl', seed: 1 } }],
    errors: ['pot-zahl-basis', 'pot-gleiche-hoch-plus', 'pot-basen-plus'],
  },
  {
    id: 'pot-ausklammern',
    topic: 'brueche',
    title: 'Summen von Potenzen: ausklammern',
    level: 4,
    rules: [],
    formulas: [r`a^{n + k} + a^{n} = a^{n}\left(a^{k} + 1\right)`, r`a^{n + k} - a^{n + j} = a^{n + j}\left(a^{k - j} - 1\right)`],
    memo: 'Für Summen gibt es kein Potenzgesetz. Du klammerst die Potenz mit der kleinsten Hochzahl aus: In der Klammer stehen die Potenzen mit den Differenzen der Hochzahlen, und wo der ganze Summand ausgeklammert ist, eine 1. Danach kürzt du.',
    note: 'Bei Zahlen als Basis rechnest du die Klammer aus: $2^{n + 3} - 2^{n} = 2^{n}\\left(2^{3} - 1\\right) = 7 \\cdot 2^{n}$. Probe: wieder ausmultiplizieren.',
    when: 'Wenn im Zähler oder Nenner eine Summe aus Potenzen derselben Basis steht.',
    examples: [{ pot: { level: 4, family: 'ausklammern', seed: 6 } }, { pot: { level: 4, family: 'ausklammern', seed: 18 } }],
    errors: ['pot-summe-hoch', 'pot-ausklammern-eins', 'pot-ausklammern-hoch'],
  },
]
