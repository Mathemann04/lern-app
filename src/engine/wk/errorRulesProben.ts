import type { WkErrorRule } from './errorRules.ts'

// Typische Fehler im Unterthema „Proben und Schraubenklassen“ des Zugversuchs (M5 Schritt 4b-1, docs/WERKSTOFFKUNDE.md Kapitel 2
// Teil 1, Rechenschemata 8, 9 und 12; Katalog in docs/PLAN-M5.md). Sie stehen an den falschen Antworten der Rechnungen
// generators/zugProben.ts (Messlänge, Schrauben) und generators/zugUmrechnen.ts (Kraft und Verlängerung). Der Text nennt den
// Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts.

const T = String.raw
const ZUG = 'wk-zugversuch'

export const PROBEN_ERROR_RULES: readonly WkErrorRule[] = [
  // ---------------------------------------------------------------- Proportionalstab (Schema 8)
  {
    id: 'wk-zv-pr-lang-kurz',
    course: ZUG,
    name: 'Kurzen und langen Proportionalstab verwechselt',
    wrongFormula: T`L_0 = 10\,d_0\ \text{beim kurzen Stab}`,
    why: {
      detailed: T`Es gibt zwei Proportionalstäbe: Der lange hat die doppelte Messlänge des kurzen. Kurz heißt $5\,d_0$ bzw. $5{,}65\sqrt{S_0}$, lang $10\,d_0$ bzw. $11{,}3\sqrt{S_0}$. Lies genau, welcher gemeint ist; auch der Index der Bruchdehnung ($A_5$ oder $A_{10}$) nennt den Faktor vor $d_0$.`,
      short: T`Kurz: Faktor 5 bzw. 5,65; lang: 10 bzw. 11,3.`,
    },
  },
  {
    id: 'wk-zv-pr-wurzel-d',
    course: ZUG,
    name: 'Wurzel aus dem Durchmesser',
    wrongFormula: T`L_0 = 5\,\sqrt{d_0}`,
    why: {
      detailed: T`Die Wurzel gehört nur zur Form mit dem Querschnitt, $\sqrt{S_0}$: Erst die Wurzel aus einer Fläche ist eine Länge. Mit dem Durchmesser ist die Messlänge einfach ein fester Faktor mal $d_0$. Prüfe die Einheit: Die Wurzel aus Millimetern ist keine Länge.`,
      short: T`Mit $d_0$ ohne Wurzel; die Wurzel gehört zu $S_0$.`,
    },
  },
  {
    id: 'wk-zv-pr-radius',
    course: ZUG,
    name: 'Radius statt Durchmesser',
    wrongFormula: T`L_0 = 5 \cdot \frac{d_0}{2}`,
    why: {
      detailed: T`In der Formel des Proportionalstabs steht der Durchmesser $d_0$, nicht der Radius. Wer beide verwechselt, liegt um den Faktor 2 daneben, vorwärts wie rückwärts.`,
      short: T`In $L_0 = 5\,d_0$ steht der Durchmesser.`,
    },
  },
  {
    id: 'wk-zv-pr-umgestellt',
    course: ZUG,
    name: 'Beim Umstellen malgenommen statt geteilt',
    wrongFormula: T`d_0 = 5 \cdot L_0`,
    why: {
      detailed: T`Gesucht ist ein Maß, das in der Formel mit einem bekannten Faktor malgenommen wird, also die Formel rückwärts. Der Faktor muss dabei auf die andere Seite: Aus „mal“ wird „geteilt“. Prüfe dein Ergebnis, indem du es vorwärts in die Formel einsetzt.`,
      short: T`Rückwärts wird aus „mal“ „geteilt“.`,
    },
  },
  {
    id: 'wk-zv-pr-umfang',
    course: ZUG,
    name: 'Umfang statt Fläche',
    wrongFormula: T`S_0 = 2\,(a_0 + b_0)`,
    why: {
      detailed: T`Der Querschnitt ist eine Fläche, bei der Flachprobe ein Rechteck aus Dicke $a_0$ und Breite $b_0$. $2\,(a_0 + b_0)$ ist sein Umfang: eine Länge in mm, keine Fläche in $\mathrm{mm^2}$.`,
      short: T`Querschnitt ist eine Fläche, kein Umfang.`,
    },
  },
  {
    id: 'wk-zv-pr-kreis',
    course: ZUG,
    name: 'Kreisformel bei der Flachprobe',
    wrongFormula: T`S_0 = \frac{\pi\,b_0^2}{4}`,
    why: {
      detailed: T`Die Kreisfläche $\frac{\pi d_0^2}{4}$ gehört zur Rundprobe. Die Flachprobe hat einen rechteckigen Querschnitt aus Dicke und Breite.`,
      short: T`Flachprobe: Rechteck, kein Kreis.`,
    },
  },
  {
    id: 'wk-zv-pr-breite-quadrat',
    course: ZUG,
    name: 'Nur mit der Breite gerechnet',
    wrongFormula: T`S_0 = b_0^2`,
    why: {
      detailed: T`Ein Rechteck hat zwei verschiedene Seiten, Dicke $a_0$ und Breite $b_0$. Wer nur die Breite nimmt, rechnet mit einem Quadrat, das viel dicker ist als die Probe.`,
      short: T`Beide Seiten nehmen: Dicke und Breite.`,
    },
  },
  {
    id: 'wk-zv-pr-breite',
    course: ZUG,
    name: 'Fünfmal die Breite statt der Formel mit der Wurzel',
    wrongFormula: T`L_0 = 5\,b_0`,
    why: {
      detailed: T`$L_0 = 5\,d_0$ gilt nur für Rundproben. Eine Flachprobe hat keinen Durchmesser, und die Breite ersetzt ihn nicht, denn die Dicke zählt mit. Bei der Flachprobe hängt die Messlänge deshalb an der Wurzel des Querschnitts.`,
      short: T`Bei Flachproben die Form mit $\sqrt{S_0}$.`,
    },
  },
  {
    id: 'wk-zv-pr-ohne-wurzel',
    course: ZUG,
    name: 'Wurzel bzw. Quadrat vergessen',
    wrongFormula: T`L_0 = 5{,}65 \cdot S_0`,
    why: {
      detailed: T`Zwischen Querschnitt und Messlänge steht eine Wurzel: Der Querschnitt hat die Einheit $\mathrm{mm^2}$, erst seine Wurzel ist eine Länge in mm. Wer sie vorwärts weglässt oder rückwärts nicht quadriert, vermischt Fläche und Länge. Prüfe die Einheit des Ergebnisses.`,
      short: T`$\sqrt{S_0}$ ist eine Länge, $S_0$ eine Fläche.`,
    },
  },
  {
    id: 'wk-zv-pr-faktor-rund',
    course: ZUG,
    name: 'Faktor der Rundprobe vor die Wurzel gesetzt',
    wrongFormula: T`L_0 = 5\,\sqrt{S_0}`,
    why: {
      detailed: T`Vor $d_0$ steht 5 bzw. 10, vor $\sqrt{S_0}$ aber 5,65 bzw. 11,3. Der Unterschied kommt vom Kreis: $\sqrt{S_0} = d_0\,\sqrt{\pi/4}$ ist kleiner als $d_0$. Mit 5,65 ergibt sich für eine Rundprobe wieder fast genau $5\,d_0$.`,
      short: T`Vor $\sqrt{S_0}$ steht 5,65 bzw. 11,3.`,
    },
  },
  // ---------------------------------------------------------------- Festigkeitsklassen von Schrauben (Schema 9)
  {
    id: 'wk-zv-sk-zahl',
    course: ZUG,
    name: 'Klasse als Kommazahl gelesen',
    wrongFormula: T`\text{Klasse 8.8} \;\Rightarrow\; 880\,\mathrm{N/mm^2}`,
    why: {
      detailed: T`Die Klasse x.y ist keine Kommazahl, sondern zwei getrennte Angaben: Die erste Zahl nennt die Zugfestigkeit in Hundertern N/mm², die zweite das Verhältnis von Streckgrenze zu Zugfestigkeit in Zehnteln. Zusammen mal 100 genommen ergeben sie keinen Kennwert.`,
      short: T`x.y sind zwei getrennte Zahlen.`,
    },
  },
  {
    id: 'wk-zv-sk-vertauscht',
    course: ZUG,
    name: 'Zugfestigkeit und Streckgrenze vertauscht',
    wrongFormula: T`R_m = 10 \cdot x \cdot y`,
    why: {
      detailed: T`Die erste Zahl allein gibt die Zugfestigkeit $R_m$. Die Streckgrenze braucht beide Zahlen, denn sie ist der Anteil $\frac{y}{10}$ von $R_m$ und damit kleiner. Prüfe, welcher der beiden Werte gefragt ist.`,
      short: T`Erste Zahl: $R_m$; beide zusammen: $R_e$.`,
    },
  },
  {
    id: 'wk-zv-sk-faktor',
    course: ZUG,
    name: 'Faktor 10 vergessen',
    wrongFormula: T`R_m = 10 \cdot x`,
    why: {
      detailed: T`Die Werte der Klasse stehen in $\mathrm{N/mm^2}$, und Schraubenstahl hält einige hundert davon aus. Die erste Zahl zählt deshalb Hunderter. Prüfe die Größenordnung deines Ergebnisses.`,
      short: T`Schraubenstahl: einige hundert $\mathrm{N/mm^2}$.`,
    },
  },
  {
    id: 'wk-zv-sk-kehrwert',
    course: ZUG,
    name: 'Verhältnis umgedreht',
    wrongFormula: T`R_e = \frac{R_m}{y/10}`,
    why: {
      detailed: T`Die zweite Zahl gibt $\frac{R_e}{R_m}$ in Zehnteln an, einen Anteil kleiner als 1. Die Streckgrenze ist darum kleiner als die Zugfestigkeit, nie größer. Wer durch den Anteil teilt statt malzunehmen, dreht das Verhältnis um.`,
      short: T`$R_e$ ist ein Anteil von $R_m$, also kleiner.`,
    },
  },
  {
    id: 'wk-zv-sk-y-streck',
    course: ZUG,
    name: 'Streckgrenze statt Verhältnis als zweite Zahl',
    wrongFormula: T`y = \frac{R_e}{100}`,
    why: {
      detailed: T`Die zweite Zahl ist kein eigener Festigkeitswert in Hundertern, sondern das Verhältnis $\frac{R_e}{R_m}$, mal 10 genommen. Dafür braucht man beide Kennwerte, nicht nur die Streckgrenze.`,
      short: T`Zweite Zahl: Verhältnis $\frac{R_e}{R_m}$ mal 10.`,
    },
  },
  {
    id: 'wk-zv-sk-y-zehntel',
    course: ZUG,
    name: 'Verhältnis nicht mal 10 genommen',
    wrongFormula: T`y = \frac{R_e}{R_m}`,
    why: {
      detailed: T`Das Verhältnis $\frac{R_e}{R_m}$ ist ein Bruchteil kleiner als 1. Auf der Schraube steht es als ganze Ziffer, also zehnmal so groß.`,
      short: T`Auf der Schraube steht das Verhältnis mal 10.`,
    },
  },
  {
    id: 'wk-zv-sk-y-rest',
    course: ZUG,
    name: 'Abstand statt Verhältnis als zweite Zahl',
    wrongFormula: T`y = 10 \cdot \frac{R_m - R_e}{R_m}`,
    why: {
      detailed: T`Die zweite Zahl sagt, welchen Anteil der Zugfestigkeit die Streckgrenze erreicht, nicht wie viel ihr bis zur Zugfestigkeit fehlt. Prüfe, ob im Zähler die Streckgrenze selbst oder der Abstand steht.`,
      short: T`Anteil, den $R_e$ erreicht, nicht der Rest bis $R_m$.`,
    },
  },
  {
    id: 'wk-zv-sk-nach-rm',
    course: ZUG,
    name: 'Klasse nach der Zugfestigkeit gewählt',
    wrongFormula: T`R_m \ge \sigma`,
    why: {
      detailed: T`Gefragt ist, dass die Spannung unter der Streckgrenze $R_e$ bleibt, denn dort beginnt die Schraube zu fließen. Dass die Zugfestigkeit der Klasse reicht, genügt nicht; lange vor $R_m$ hätte sich die Schraube deutlich bleibend gelängt.`,
      short: T`Die Grenze ist $R_e$, nicht $R_m$.`,
    },
  },
  {
    id: 'wk-zv-sk-zu-schwach',
    course: ZUG,
    name: 'Streckgrenze knapp unter der Spannung',
    wrongFormula: T`R_e < \sigma`,
    why: {
      detailed: T`Rechne für jede Klasse die Streckgrenze $R_e = 10 \cdot x \cdot y$ aus und vergleiche sie mit der Spannung in der Schraube. Liegt $R_e$ auch nur etwas darunter, fließt die Schraube und verformt sich bleibend.`,
      short: T`$R_e$ jeder Klasse mit der Spannung vergleichen.`,
    },
  },
  // ---------------------------------------------------------------- Kraft und Verlängerung umrechnen (Schema 12)
  {
    id: 'wk-zv-kv-gleich',
    course: ZUG,
    name: 'Wert der anderen Probe unverändert übernommen',
    wrongFormula: T`F_B = F_A`,
    why: {
      detailed: T`Gleicher Werkstoff heißt gleiche Spannung und gleiche Dehnung, nicht gleiche Kraft und Verlängerung. Prüfe beide Maße der Probe: Ein anderer Querschnitt ändert die Kraft, eine andere Messlänge die Verlängerung.`,
      short: T`Gleich sind $\sigma$ und $\varepsilon$, nicht $F$ und $\Delta L$.`,
    },
  },
  {
    id: 'wk-zv-kv-umgekehrt',
    course: ZUG,
    name: 'Durch den Faktor geteilt statt malgenommen',
    wrongFormula: T`F_B = \frac{F_A}{k}`,
    why: {
      detailed: T`Kraft und Verlängerung ändern sich in dieselbe Richtung wie Querschnitt und Messlänge: Mehr Fläche trägt mehr Kraft, mehr Länge dehnt sich um mehr Millimeter. Eine größere Probe hat also größere Werte, eine kleinere kleinere.`,
      short: T`Größere Probe, größere Werte.`,
    },
  },
  {
    id: 'wk-zv-kv-vertauscht',
    course: ZUG,
    name: 'Querschnitt und Messlänge vertauscht',
    wrongFormula: T`F_B = \frac{L_{0,B}}{L_{0,A}} \cdot F_A`,
    why: {
      detailed: T`Der Querschnitt bestimmt die Kraft ($F = \sigma \cdot S_0$), die Messlänge die Verlängerung ($\Delta L = \varepsilon \cdot L_0$). Eine längere Probe braucht für dieselbe Dehnung nicht mehr Kraft, und eine dickere verlängert sich nicht um mehr.`,
      short: T`Querschnitt zur Kraft, Messlänge zur Verlängerung.`,
    },
  },
  {
    id: 'wk-zv-kv-beide',
    course: ZUG,
    name: 'Beide Faktoren auf eine Größe',
    wrongFormula: T`F_B = k_S \cdot k_L \cdot F_A`,
    why: {
      detailed: T`Jede Größe hat ihren eigenen Faktor: die Kraft den des Querschnitts, die Verlängerung den der Messlänge. Die Länge steckt nicht in der Kraft und der Querschnitt nicht in der Verlängerung.`,
      short: T`Je Größe nur ihr eigener Faktor.`,
    },
  },
  {
    id: 'wk-zv-kv-quadrat',
    course: ZUG,
    name: 'Faktor quadriert',
    wrongFormula: T`F_B = k_S^2 \cdot F_A`,
    why: {
      detailed: T`Kraft und Verlängerung ändern sich höchstens mit dem einfachen Faktor des passenden Maßes (Querschnitt bzw. Messlänge), nie mit seinem Quadrat. Quadrieren muss man nur, wenn statt des Querschnitts ein Durchmesser gegeben ist, denn die Kreisfläche wächst mit dem Quadrat des Durchmessers.`,
      short: T`Mit dem Faktor selbst, ohne Quadrat.`,
    },
  },
  {
    id: 'wk-zv-kv-durchmesser',
    course: ZUG,
    name: 'Faktor der Durchmesser statt der Querschnitte',
    wrongFormula: T`\frac{F_B}{F_A} = \frac{d_B}{d_A}`,
    why: {
      detailed: T`Die Kraft wächst mit dem Querschnitt, und der wächst mit dem Quadrat des Durchmessers: doppelter Durchmesser, vierfache Fläche. Rechne zuerst aus, wievielmal so groß die Fläche ist.`,
      short: T`Fläche wächst mit dem Quadrat des Durchmessers.`,
    },
  },
]
