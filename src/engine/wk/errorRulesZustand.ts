import type { WkErrorRule } from './errorRules.ts'

// Typische Ablesefehler im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2b-1, docs/WERKSTOFFKUNDE.md Kapitel 5,
// „Rechen- und Ableseschemata“ und „Denkfehler“; Katalog in docs/PLAN-M5.md). Sie stehen an den falschen Antworten der
// Ableseaufgaben (generators/zustand.ts). Der Text nennt den Fehler und die Regel, verrät aber nicht die Antwort der Aufgabe.

const T = String.raw
const ZUSTAND = 'wk-zustandsdiagramme'

export const ZUSTAND_ERROR_RULES: readonly WkErrorRule[] = [
  // ---------------------------------------------------------------- Feld ablesen
  {
    id: 'wk-zd-achse-a',
    course: ZUSTAND,
    name: 'Achse von der falschen Seite gelesen (Anteil von A statt B)',
    wrongFormula: T`c_0 = 30\,\%\ \mathrm{B} \;\to\; \text{abgelesen bei } 70\,\%`,
    why: {
      detailed: T`Die waagrechte Achse zeigt den Anteil des **rechten** Stoffs B in Gewichtsprozent: Links steht reines A ($0\,\%$ B), rechts reines B ($100\,\%$ B). Eine Legierung mit wenig B liegt also nahe der linken Achse. Wer von rechts zählt, landet beim Spiegelbild der Legierung.`,
      short: T`Die Achse zählt den Anteil von B, links $0\,\%$, rechts $100\,\%$.`,
    },
  },
  {
    id: 'wk-zd-hoehe',
    course: ZUSTAND,
    name: 'Auf der falschen Höhe abgelesen',
    wrongFormula: T`T = 600\,^\circ\mathrm{C} \;\to\; \text{im Feld darüber abgelesen}`,
    why: {
      detailed: T`Suche zuerst die Legierung auf der waagrechten Achse und gehe von dort senkrecht nach oben. Suche dann die Temperatur auf der senkrechten Achse und gehe waagrecht hinüber. Wo sich beide Wege treffen, liegt der Punkt. Liegt die Temperatur zwischen zwei Strichen der Achse, schätze die Höhe zwischen ihnen.`,
      short: T`Senkrecht über $c_0$, waagrecht bei $T$: Der Schnittpunkt zählt.`,
    },
  },
  {
    id: 'wk-zd-nur-eine-phase',
    course: ZUSTAND,
    name: 'Nur eine Phase eines Zweiphasenfelds genannt',
    wrongFormula: T`S + \alpha \;\to\; \alpha`,
    why: {
      detailed: 'Ob ein Feld eine oder zwei Phasen hat, erkennt man an seinen Nachbarn: Zwischen zwei Feldern mit je einer Phase liegt ein Feld, in dem beide nebeneinander vorliegen, etwa Schmelze und Kristalle zwischen Liquidus und Solidus. Prüfe, welche Felder an das Feld grenzen.',
      short: 'Prüfe die Nachbarfelder: Liegt das Feld zwischen zwei Einphasenfeldern?',
    },
  },
  {
    id: 'wk-zd-zwei-statt-eine',
    course: ZUSTAND,
    name: 'Zweite Phase in einem Einphasenfeld gesehen',
    wrongFormula: T`\alpha \;\to\; \alpha + \beta`,
    why: {
      detailed: 'Ob ein Feld eine oder zwei Phasen hat, erkennt man an seinen Nachbarn: Ein Feld mit zwei Phasen liegt immer zwischen seinen beiden Phasen, also zwischen zwei Feldern mit je einer davon oder zwischen einem solchen Feld und dem Rand des reinen Stoffs. Prüfe, ob das für das Feld gilt; in einem Mischkristall steckt der zweite Stoff im Gitter des ersten und bildet keine eigene Phase.',
      short: 'Ein Zweiphasenfeld liegt zwischen den beiden Einphasenfeldern seiner Phasen.',
    },
  },
  {
    id: 'wk-zd-seite',
    course: ZUSTAND,
    name: T`Linke und rechte Seite verwechselt ($\alpha$ und $\beta$)`,
    wrongFormula: T`S + \alpha \;\to\; S + \beta`,
    why: {
      detailed: T`Die Mischkristalle am linken Rand heißen $\alpha$: Der Stoff B ist im Gitter von A gelöst. Die am rechten Rand heißen $\beta$: A ist im Gitter von B gelöst. Ist ein Stoff im Festen gar nicht löslich, kristallisiert auf seiner Seite der reine Stoff. Welche Phase im Feld vorkommt, sagt also die Seite des Diagramms, an die das Feld grenzt.`,
      short: T`Links $\alpha$ (bzw. reines A), rechts $\beta$ (bzw. reines B).`,
    },
  },
  {
    id: 'wk-zd-waagrechte',
    course: ZUSTAND,
    name: 'Seite der eutektischen Waagrechten verwechselt',
    wrongFormula: T`T < T_E \;\to\; S + \alpha`,
    why: {
      detailed: T`Auf der eutektischen Waagrechten erstarrt die letzte Schmelze. Darüber ist noch Schmelze da, allein oder neben Kristallen; darunter ist alles fest, und es liegen nur feste Phasen nebeneinander vor.`,
      short: 'Unter der eutektischen Waagrechten gibt es keine Schmelze mehr.',
    },
  },
  {
    id: 'wk-zd-gemeinsame-schmelze',
    course: ZUSTAND,
    name: 'Gemeinsame Schmelze bei unmischbaren Stoffen',
    wrongFormula: T`S_\mathrm{A} + S_\mathrm{B} \;\to\; S`,
    why: {
      detailed: 'Stoffe, die auch flüssig unmischbar sind, bilden keine gemeinsame Schmelze: Sie verhalten sich wie Öl und Wasser. Jeder Stoff verhält sich deshalb beim Abkühlen so, als wäre der andere nicht da.',
      short: 'Unmischbare Stoffe bilden keine gemeinsame Schmelze.',
    },
  },
  {
    id: 'wk-zd-liquidus-solidus',
    course: ZUSTAND,
    name: 'Liquidus und Solidus vertauscht',
    wrongFormula: T`T_\text{Liq} \;\leftrightarrow\; T_\text{Sol}`,
    why: {
      detailed: 'Beim Abkühlen trifft die Senkrechte der Legierung zuerst die Liquidus: Dort beginnt die Erstarrung, die ersten Kristalle wachsen. Ganz fest ist die Legierung erst an der Solidus, die tiefer liegt (bei eutektischen Legierungen auf der eutektischen Waagrechten).',
      short: 'Die Erstarrung beginnt an der Liquidus (oben) und endet an der Solidus (unten).',
    },
  },
  {
    id: 'wk-zd-schmelzpunkt-rein',
    course: ZUSTAND,
    name: 'Schmelztemperatur des reinen Stoffs statt der Liquidus der Legierung',
    wrongFormula: T`T_\text{Liq}(c_0) = T_\mathrm{A}`,
    why: {
      detailed: 'Die Schmelztemperatur des reinen Stoffs gilt nur an seiner Achse. Für eine Legierung liest man die Temperatur dort ab, wo ihre Senkrechte die Liquidus schneidet.',
      short: 'Ablesen, wo die Senkrechte der Legierung die Liquidus schneidet, nicht an der Achse.',
    },
  },
  // ---------------------------------------------------------------- Typ erkennen (Name des falsch gewählten Typs)
  {
    id: 'wk-zd-typ-unmischbar',
    course: ZUSTAND,
    name: 'Für flüssig und fest unmischbar gehalten',
    wrongFormula: T`\text{Linse} \;\to\; \text{unmischbar}`,
    why: {
      detailed: 'Flüssig und fest unmischbar heißt: Das Diagramm hat nur zwei Waagrechten, je eine bei der Schmelztemperatur eines Stoffs, und beide reichen von Achse zu Achse. Gebogene Linien gibt es dabei nicht.',
      short: 'Unmischbar: nur zwei durchgehende Waagrechten, keine gebogenen Linien.',
    },
  },
  {
    id: 'wk-zd-typ-linse',
    course: ZUSTAND,
    name: 'Für vollständig mischbar (Linse) gehalten',
    wrongFormula: T`\text{V-förmige Liquidus} \;\to\; \text{Linse}`,
    why: {
      detailed: 'Vollständig mischbar heißt: Liquidus und Solidus bilden zusammen eine Linse zwischen den beiden Schmelztemperaturen, und es gibt keine Waagrechte. Unter der Linse liegt ein einziges Feld mit Mischkristallen über die ganze Breite.',
      short: 'Linse: zwei gebogene Linien, keine Waagrechte.',
    },
  },
  {
    id: 'wk-zd-typ-eutektisch',
    course: ZUSTAND,
    name: 'Für eutektisch, fest unmischbar gehalten',
    wrongFormula: T`\text{Solvuslinien} \;\to\; \text{fest unmischbar}`,
    why: {
      detailed: 'Eutektisch und fest unmischbar heißt: Die Liquidus fällt von beiden Seiten wie ein V zu einem tiefsten Punkt, und darunter reicht die eutektische Waagrechte von Achse zu Achse. Randfelder mit Mischkristallen und Solvuslinien gibt es dabei nicht.',
      short: 'Fest unmischbar: V-förmige Liquidus, Waagrechte von Achse zu Achse.',
    },
  },
  {
    id: 'wk-zd-typ-rand',
    course: ZUSTAND,
    name: 'Für eutektisch mit Randlöslichkeit gehalten',
    wrongFormula: T`\text{Waagrechte bis zur Achse} \;\to\; \text{Randlöslichkeit}`,
    why: {
      detailed: 'Eutektisch mit begrenzter Löslichkeit im Festen heißt: Die Liquidus fällt wie ein V zu einem tiefsten Punkt, die eutektische Waagrechte darunter endet aber vor den Achsen. Unter ihren Enden grenzen Solvuslinien schmale Randfelder mit Mischkristallen ab.',
      short: 'Randlöslichkeit: V-förmige Liquidus, Waagrechte endet vor den Achsen, Solvuslinien.',
    },
  },
  {
    id: 'wk-zd-typ-peritektisch',
    course: ZUSTAND,
    name: 'Für peritektisch gehalten',
    wrongFormula: T`\text{Waagrechte unter beiden Schmelztemperaturen} \;\to\; \text{peritektisch}`,
    why: {
      detailed: 'Peritektisch heißt: Die Waagrechte liegt zwischen den beiden Schmelztemperaturen, nicht unter beiden, und die Liquidus fällt ohne tiefsten Punkt vom einen Schmelzpunkt zum anderen.',
      short: 'Peritektisch: Waagrechte zwischen den Schmelztemperaturen, Liquidus ohne tiefsten Punkt.',
    },
  },
  // ---------------------------------------------------------------- Linie benennen (Name der falsch gewählten Linie)
  {
    id: 'wk-zd-linie-liquidus',
    course: ZUSTAND,
    name: 'Linie für die Liquidus gehalten',
    wrongFormula: T`\text{Solidus} \;\to\; \text{Liquidus}`,
    why: {
      detailed: 'Die Liquidus ist die oberste Linie des Diagramms: Über ihr ist alles flüssig, an ihr beginnen beim Abkühlen die ersten Kristalle zu wachsen. Sie beginnt an den Schmelztemperaturen der reinen Stoffe.',
      short: 'Liquidus: oberste Linie, darüber ist alles flüssig.',
    },
  },
  {
    id: 'wk-zd-linie-solidus',
    course: ZUSTAND,
    name: 'Linie für die Solidus gehalten',
    wrongFormula: T`\text{Solvus} \;\to\; \text{Solidus}`,
    why: {
      detailed: 'Die Solidus trennt die Felder mit Schmelze von den Feldern, in denen alles fest ist: Unter ihr ist die Legierung ganz erstarrt. Sie liegt unter der Liquidus und beginnt an der Schmelztemperatur eines reinen Stoffs.',
      short: 'Solidus: Grenze zwischen Feldern mit Schmelze und ganz festen Feldern.',
    },
  },
  {
    id: 'wk-zd-linie-solvus',
    course: ZUSTAND,
    name: 'Linie für die Solvus gehalten',
    wrongFormula: T`\text{Solidus} \;\to\; \text{Solvus}`,
    why: {
      detailed: 'Die Solvus liegt ganz im festen Bereich: Sie zeigt, wie viel ein Mischkristall vom zweiten Stoff höchstens lösen kann, und trennt ein Randfeld mit einer Kristallart vom Feld mit zwei Kristallarten. An Feldern mit Schmelze liegt sie nie.',
      short: 'Solvus: Grenze der Löslichkeit im Festen, ganz unter der Solidus.',
    },
  },
  {
    // Beschriften (Schritt 2c-2): eine gebogene Linie mit dem Namen der Waagrechten beschriftet
    id: 'wk-zd-linie-waagrechte',
    course: ZUSTAND,
    name: 'Gebogene Linie für die Waagrechte gehalten',
    wrongFormula: T`\text{Liquidus} \;\to\; \text{eutektische Waagrechte}`,
    why: {
      detailed: 'Die eutektische und die peritektische Waagrechte liegen bei einer einzigen Temperatur, weil auf ihnen drei Phasen im Gleichgewicht stehen: Dort bleibt die Temperatur beim Abkühlen stehen, bis die Umsetzung vorbei ist. Sie sind also wirklich waagrecht. Eine schräge oder gebogene Linie trennt dagegen zwei Felder über einen Bereich von Temperaturen.',
      short: 'Die eutektische bzw. peritektische Waagrechte ist wirklich waagrecht; eine gebogene Linie ist sie nie.',
    },
  },
  {
    id: 'wk-zd-eu-peri',
    course: ZUSTAND,
    name: 'Eutektikum und Peritektikum vertauscht',
    wrongFormula: T`S \to \alpha + \beta \;\leftrightarrow\; S + \alpha \to \beta`,
    why: {
      detailed: T`Auf der eutektischen Waagrechten zerfällt die Schmelze in zwei feste Phasen ($S \to \alpha + \beta$); sie liegt unter beiden Schmelztemperaturen. Auf der peritektischen Waagrechten bildet sich aus Schmelze und einer festen Phase eine neue feste Phase ($S + \alpha \to \beta$); sie liegt zwischen den beiden Schmelztemperaturen.`,
      short: 'Eutektisch: unter beiden Schmelztemperaturen; peritektisch: zwischen ihnen.',
    },
  },
  // ---------------------------------------------------------------- Konode
  {
    id: 'wk-zd-konode-vertauscht',
    course: ZUSTAND,
    name: 'Enden der Konode vertauscht',
    wrongFormula: T`c_S \;\leftrightarrow\; c_\alpha`,
    why: {
      detailed: T`Die Konode reicht waagrecht von Grenze zu Grenze des Felds. Die Schmelze liegt an dem Ende auf der Liquidus, die Kristalle an dem Ende auf der Solidus bzw. Solvus (bei einem im Festen unlöslichen Stoff auf seiner Achse). In einem Feld mit zwei Kristallarten liegt die Phase der linken Seite ($\alpha$ bzw. A) am linken Ende, die der rechten Seite am rechten.`,
      short: 'Schmelze auf der Liquidus, Kristalle auf Solidus, Solvus oder Achse; links die Phase der linken Seite.',
    },
  },
  {
    id: 'wk-zd-konode-legierung',
    course: ZUSTAND,
    name: 'Zusammensetzung der Legierung statt der Phase genommen',
    wrongFormula: T`c_S = c_0`,
    why: {
      detailed: T`Im Zweiphasenfeld haben die beiden Phasen andere Zusammensetzungen als die Legierung als Ganzes: Die eine ist reicher an B, die andere ärmer. Ihre Zusammensetzungen liest man an den Enden der Konode ab, die Legierung liegt dazwischen. So haben auch die ersten Kristalle beim Abkühlen nicht die Zusammensetzung der Legierung.`,
      short: T`Die Phasen liegen an den Enden der Konode, nicht bei $c_0$.`,
    },
  },
  // ---------------------------------------------------------------- Kurznamen
  {
    id: 'wk-zd-kurzname-anteil',
    course: ZUSTAND,
    name: 'Zahl im Kurznamen dem Grundmetall zugeordnet',
    wrongFormula: T`\mathrm{CuNi25} \;\to\; 25\,\%\ \mathrm{Cu}`,
    why: {
      detailed: 'Im Kurznamen steht zuerst das Grundmetall, dann das zweite Element mit seinem Anteil: Die Zahl gehört zum Element direkt vor ihr. Das Grundmetall ist der Rest bis 100 %.',
      short: 'Die Zahl gehört zum Element direkt davor, das Grundmetall ist der Rest.',
    },
  },
  {
    id: 'wk-zd-kurzname-atom',
    course: ZUSTAND,
    name: 'Zahl im Kurznamen als Atomprozent gelesen',
    wrongFormula: T`\mathrm{CuNi25} \;\to\; 25\ \text{At.-}\%\ \mathrm{Ni}`,
    why: {
      detailed: 'Die Zahl im Kurznamen ist ein Massenanteil in Gewichtsprozent, wie die Achse der Zustandsdiagramme. Atomprozent zählen dagegen Atome; weil die Atome verschieden schwer sind, ergibt das eine andere Zahl.',
      short: 'Kurznamen nennen Gewichtsprozent, nicht Atomprozent.',
    },
  },
  // ---------------------------------------------------------------- Abkühlkurve aus dem Diagramm
  {
    id: 'wk-zd-ak-halt-im-intervall',
    course: ZUSTAND,
    name: 'Haltepunkt, obwohl die Legierung über einen Bereich erstarrt',
    wrongFormula: T`\text{Knick} \to \text{Knick} \;\;\to\;\; \text{Haltepunkt}`,
    why: {
      detailed: 'Zwischen Liquidus und Solidus erstarrt eine Legierung über einen Temperaturbereich: Die frei werdende Wärme bremst das Abkühlen, die Kurve wird flacher, aber die Temperatur bleibt nicht stehen. Wo die Senkrechte eine gebogene Linie schneidet, knickt die Kurve deshalb nur ab. Beim Erstarren bleibt die Temperatur bei reinen Stoffen und auf einer Waagrechten des Diagramms stehen.',
      short: 'An einer gebogenen Linie knickt die Kurve nur ab; stehen bleibt sie beim Erstarren auf einer Waagrechten.',
    },
  },
  {
    id: 'wk-zd-ak-primaer-vergessen',
    course: ZUSTAND,
    name: 'Beginn der Erstarrung an der Liquidus übersehen',
    wrongFormula: T`\text{Knick} \to \text{Haltepunkt} \;\;\to\;\; \text{Haltepunkt}`,
    why: {
      detailed: 'Schneidet die Senkrechte der Legierung zuerst die Liquidus, beginnen dort die ersten Kristalle zu wachsen, und die Kurve knickt ab. Ein Haltepunkt folgt erst auf einer Waagrechten, auf der der Rest bei einer festen Temperatur umgesetzt wird.',
      short: 'An der Liquidus beginnt die Erstarrung mit einem Knick.',
    },
  },
  {
    id: 'wk-zd-ak-eutektisch-mit-knick',
    course: ZUSTAND,
    name: 'Eutektische Legierung mit Knick vor dem Haltepunkt',
    wrongFormula: T`c_0 = c_E \;\to\; \text{Knick} \to \text{Haltepunkt}`,
    why: {
      detailed: 'Ein Knick zu Beginn zeigt Primärkristalle, die an der Liquidus zu wachsen beginnen. Eine Legierung mit genau der eutektischen Zusammensetzung trifft die Liquidus aber erst im eutektischen Punkt, also auf der Waagrechten: Primärkristalle gibt es bei ihr nicht.',
      short: 'Bei eutektischer Zusammensetzung wachsen keine Primärkristalle.',
    },
  },
  {
    id: 'wk-zd-ak-solvus-vergessen',
    course: ZUSTAND,
    name: 'Ausscheidung an der Solvus übersehen',
    wrongFormula: T`\text{Knick} \to \text{Knick} \to \text{schwacher Knick} \;\;\to\;\; \text{Knick} \to \text{Knick}`,
    why: {
      detailed: 'Die Löslichkeit eines Mischkristalls sinkt beim Abkühlen. Schneidet die Senkrechte der Legierung unter der Solidus noch eine Solvus, beginnt dort eine zweite Phase sich aus dem Mischkristall auszuscheiden. Dabei wird nur wenig Wärme frei: Die Kurve zeigt einen schwachen Knick.',
      short: 'An der Solvus beginnt eine Ausscheidung: schwacher Knick.',
    },
  },
  {
    id: 'wk-zd-ak-solvus-erfunden',
    course: ZUSTAND,
    name: 'Ausscheidung, obwohl die Senkrechte keine Solvus schneidet',
    wrongFormula: T`\text{Knick} \to \text{Haltepunkt} \;\;\to\;\; \text{Knick} \to \text{Haltepunkt} \to \text{schwacher Knick}`,
    why: {
      detailed: 'Ein schwacher Knick zeigt den Beginn einer Ausscheidung. Er entsteht nur dort, wo die Senkrechte der Legierung beim Abkühlen eine Solvus schneidet, also aus einem Randfeld in ein Feld mit zwei Kristallarten tritt. Bleibt sie bis zum Schluss in einem Feld, gibt es keinen weiteren Knick; Diagramme ohne Solvus (Linse, im Festen unmischbar) haben nie einen.',
      short: 'Schwacher Knick nur, wo die Senkrechte eine Solvus schneidet.',
    },
  },
  {
    id: 'wk-zd-ak-eutektikum-ohne-waagrechte',
    course: ZUSTAND,
    name: 'Eutektikum, obwohl die Senkrechte die Waagrechte nicht trifft',
    wrongFormula: T`c_0 < c_{\alpha,\max} \;\to\; \text{Haltepunkt bei } T_E`,
    why: {
      detailed: 'Ein Eutektikum bildet sich nur, wenn die Senkrechte der Legierung die eutektische Waagrechte trifft. Liegt die Legierung so weit am Rand, dass die Waagrechte vorher endet, ist sie an der Solidus schon ganz zu Mischkristallen erstarrt, bevor die eutektische Temperatur erreicht ist: kein Haltepunkt.',
      short: 'Trifft die Senkrechte die eutektische Waagrechte nicht, gibt es kein Eutektikum.',
    },
  },
  {
    id: 'wk-zd-ak-waagrechte-uebersehen',
    course: ZUSTAND,
    name: 'Haltepunkt auf der Waagrechten übersehen',
    wrongFormula: T`\text{Knick} \to \text{Haltepunkt} \;\;\to\;\; \text{Knick} \to \text{Knick}`,
    why: {
      detailed: 'Trifft die Senkrechte der Legierung eine eutektische oder peritektische Waagrechte, wird dort die Restschmelze bei einer festen Temperatur umgesetzt. Solange das dauert, bleibt die Temperatur gleich: Die Kurve zeigt einen Haltepunkt, keinen Knick.',
      short: 'Auf einer Waagrechten bleibt die Temperatur stehen: Haltepunkt.',
    },
  },
  // ---------------------------------------------------------------- Erstarrungsintervall (Schritt 2b-2)
  {
    id: 'wk-zd-ende-liquidus',
    course: ZUSTAND,
    name: 'Liquidus als Ende der Erstarrung genommen',
    wrongFormula: T`T_\text{Sol} \;\to\; T_\text{Liq}`,
    why: {
      detailed: 'An der Liquidus beginnt die Erstarrung erst: Dort wachsen beim Abkühlen die ersten Kristalle, und darunter ist noch Schmelze da. Gesucht ist die Linie, unter der keine Schmelze mehr vorliegt.',
      short: 'An der Liquidus beginnt die Erstarrung erst.',
    },
  },
  {
    id: 'wk-zd-ende-solvus',
    course: ZUSTAND,
    name: 'Solvus als Ende der Erstarrung genommen',
    wrongFormula: T`T_\text{Sol} \;\to\; T_\text{Solvus}`,
    why: {
      detailed: 'Die Solvus liegt ganz im Festen: Wo die Senkrechte sie schneidet, ist keine Schmelze mehr da, und aus dem festen Mischkristall beginnt sich eine zweite Kristallart auszuscheiden. Die Erstarrung endet weiter oben, dort, wo unter der Linie keine Schmelze mehr vorliegt.',
      short: 'An der Solvus ist die Legierung schon fest; dort beginnt nur eine Ausscheidung.',
    },
  },
  {
    id: 'wk-zd-ende-waagrechte',
    course: ZUSTAND,
    name: 'Waagrechte als Ende genommen, obwohl dort nicht die letzte Schmelze erstarrt',
    wrongFormula: T`T_\text{Sol} \;\to\; T_E \text{ bzw. } T_P`,
    why: {
      detailed: 'Eine Waagrechte beendet die Erstarrung nur, wenn die Senkrechte der Legierung sie trifft und darunter keine Schmelze mehr übrig ist. Prüfe beides: Reicht die Waagrechte bis zur Legierung? Und liegt unter ihr noch ein Feld mit Schmelze (beim Peritektikum möglich)?',
      short: 'Die Waagrechte zählt nur, wenn die Senkrechte sie trifft und darunter keine Schmelze mehr ist.',
    },
  },
  {
    id: 'wk-zd-intervall-kelvin',
    course: ZUSTAND,
    name: 'Temperaturdifferenz wie eine Temperatur in Kelvin umgerechnet',
    wrongFormula: T`\Delta T = 200\,^\circ\mathrm{C} \;\to\; 473\,\mathrm{K}`,
    why: {
      detailed: T`Kelvin und Grad Celsius haben gleich große Schritte, die Skalen sind nur verschoben. Eine einzelne Temperatur rechnet man mit $+\,273{,}15$ um, eine Differenz bleibt dabei gleich: Die Verschiebung hebt sich beim Abziehen auf.`,
      short: 'Eine Temperaturdifferenz ist in Kelvin genauso groß wie in Grad Celsius.',
    },
  },
  {
    id: 'wk-zd-intervall-null',
    course: ZUSTAND,
    name: 'Wegen des Haltepunkts kein Erstarrungsintervall angenommen',
    wrongFormula: T`\text{Knick} \to \text{Haltepunkt} \;\;\to\;\; \Delta T = 0\,\mathrm{K}`,
    why: {
      detailed: 'Null ist das Erstarrungsintervall nur, wenn die ganze Schmelze bei einer einzigen Temperatur erstarrt, wie beim reinen Stoff oder bei genau eutektischer Zusammensetzung. Beginnt die Erstarrung schon vorher an der Liquidus, reicht das Intervall von dort bis zum Ende der Erstarrung, auch wenn am Ende ein Haltepunkt steht.',
      short: 'Begann die Erstarrung schon an der Liquidus, gibt es ein Intervall, auch wenn am Ende ein Haltepunkt steht.',
    },
  },
  {
    id: 'wk-zd-intervall-temperatur',
    course: ZUSTAND,
    name: 'Eine Temperatur statt der Differenz genommen',
    wrongFormula: T`\Delta T \;\to\; T_\text{Liq} \text{ oder } T_\text{Sol}`,
    why: {
      detailed: 'Das Erstarrungsintervall ist kein Zeitpunkt und keine einzelne Temperatur, sondern der Abstand zwischen Beginn und Ende der Erstarrung. Man braucht beide Temperaturen und zieht die untere von der oberen ab.',
      short: 'Das Intervall ist ein Abstand zweier Temperaturen.',
    },
  },
  // ---------------------------------------------------------------- Im Bild antippen (Schritt 2c-1)
  {
    id: 'wk-zd-feld-verwechselt',
    course: ZUSTAND,
    name: 'Feld im unbeschrifteten Diagramm verwechselt',
    wrongFormula: T`S + \alpha \;\to\; \text{Feld von } \beta`,
    why: {
      detailed: 'Lies ein Diagramm ohne Namen von oben nach unten: Über der Liquidus ist alles flüssig, unter der Solidus alles fest, dazwischen liegen Schmelze und Kristalle nebeneinander. Ein Feld mit zwei Phasen liegt zwischen seinen beiden Phasen: zwischen zwei Einphasenfeldern oder zwischen einem Einphasenfeld und dem Rand des reinen Stoffs. Gibt es zwei Arten von Kristallen, liegen die mit viel A am linken Rand (α oder reines A), die mit viel B am rechten (β oder reines B).',
      short: 'Von oben nach unten: flüssig, Schmelze und Kristalle, fest; ein Zweiphasenfeld liegt zwischen seinen beiden Phasen.',
    },
  },
  {
    id: 'wk-zd-ak-abschnitt',
    course: ZUSTAND,
    name: 'Abschnitt der Abkühlkurve verwechselt',
    wrongFormula: T`\text{Haltepunkt} \;\to\; \text{Abschnitt davor}`,
    why: {
      detailed: 'Kurve und Diagramm gehören zusammen: Jeder Knick und jeder Haltepunkt liegt auf der Höhe, auf der die Senkrechte der Legierung eine Linie des Diagramms trifft. Ein Abschnitt dazwischen gehört zu dem Feld, durch das die Senkrechte gerade läuft. Waagrecht ist die Kurve nur, solange auf einer Waagrechten des Diagramms drei Phasen im Gleichgewicht sind; dort wird etwas bei fester Temperatur umgesetzt.',
      short: 'Jeder Abschnitt gehört zu dem Feld, durch das die Senkrechte gerade läuft; waagrecht nur auf einer Waagrechten.',
    },
  },
]
