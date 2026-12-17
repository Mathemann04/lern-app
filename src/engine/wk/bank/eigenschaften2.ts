import type { Question } from '../../quiz/types.ts'
import {
  AL_FE_ALPHA,
  AUSDEHNUNG_KLASSEN,
  AUSDEHNUNG_KUNSTSTOFF,
  DICHTE_KARTE,
  DICHTE_KLASSEN,
  DICHTE_METALLE,
  DICHTE_WASSER,
  DICHTE_WOLFRAM,
  AUSDEHNUNG_KARTE,
  ELEKTRISCH_KARTE,
  ERGAENZUNG,
  GRUPPEN_KARTE,
  HEAT_FROM,
  HEAT_TO,
  KAPITEL,
  LEITUNG_ISOLATOR,
  LEITUNG_METALLE,
  MECH_KARTE,
  DICHTE_ORDNEN_ALLE,
  WAERME_ORDNEN_KLASSEN,
  T,
  W_MG_DIFFERENCE,
  W_MG_RATIO,
  WAERME_KARTE,
  WAERME_KLASSEN,
  WAERME_STAHL,
  kw,
  match,
  multiAt,
  order,
  single,
  why,
} from './eigenschaftenShared.ts'

// Wissensfragen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-1), Stufe Vertiefung: Nummern 201–225. Aufbau und Regeln
// wie in eigenschaften.ts; Ergänzungen (über das Skript hinaus) nur hier und im Klausurniveau, mit ref „Ergänzung“.

const HEAT_DELTA = HEAT_TO - HEAT_FROM

// ================================================================ Gruppen von Eigenschaften

const GR_ZAHNRAD = single({
  id: 'wk-ek-gr-zahnrad',
  no: 201,
  level: 2,
  fact: 'ek-gr-zahnrad',
  part: 'gruppen',
  title: 'Was ein Zahnrad braucht',
  prompt: 'Die Zähne eines Zahnrads reiben ständig aneinander, und beim Anfahren bekommt es harte Stöße. Was braucht es?',
  correct: { id: 'r', text: 'Eine harte Randschicht und einen zähen Kern' },
  wrong: [
    { id: 'f1', text: 'Durchgehend so viel Härte wie möglich, auch im Kern', misconception: 'wk-mis-ek-hart-oder-zaeh', why: why('Ganz durchgehärtet wäre das Zahnrad spröde. Bei einem harten Stoß könnte es brechen, statt die Energie aufzunehmen.', 'Ganz hart heißt spröde.') },
    { id: 'f2', text: 'Durchgehend Zähigkeit, denn die hilft auch gegen Verschleiß', misconception: 'wk-mis-ek-verschleiss-zaehigkeit' },
    { id: 'f3', text: 'Einen zähen Rand und einen harten Kern', misconception: 'wk-mis-ek-hart-oder-zaeh', why: why('Der Verschleiß greift an der Oberfläche an, dort wo die Zähne aneinander reiben. Was braucht diese Stelle, und was der Rest?', 'Wo greift der Verschleiß an?') },
    { id: 'f4', text: 'Entweder Härte oder Zähigkeit, denn beides zusammen geht nicht', misconception: 'wk-mis-ek-hart-oder-zaeh', why: why(T`Beides zusammen geht sehr wohl, wenn ein Bauteil nicht überall dieselben Eigenschaften hat. Überlege, wo Verschleiß angreift und wo ein Stoß wirkt.`, T`Ein Bauteil muss nicht überall gleich sein.`) },
  ],
  hint: 'Gegen Verschleiß hilft Härte, gegen Stöße Zähigkeit. Wo im Zahnrad wird was gebraucht?',
  explanation: {
    detailed: 'Gegen den Verschleiß an der Oberfläche hilft Härte, gegen Stöße Zähigkeit. Beides lässt sich in einem Bauteil vereinen: Das Zahnrad bekommt eine harte Randschicht und behält einen zähen Kern. Wie tief der Rand gehärtet ist, heißt Einhärtungstiefe.',
    short: 'Harter Rand, zäher Kern.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_VERSAGEN = single({
  id: 'wk-ek-gr-versagen',
  no: 202,
  level: 2,
  fact: 'ek-gr-versagen',
  part: 'gruppen',
  title: 'Zwei Festigkeitswerte',
  prompt: T`Warum gelten die Streckgrenze $R_e$ und die Zugfestigkeit $R_m$ beide als Festigkeitswerte?`,
  correct: { id: 'r', text: 'Ein Bauteil versagt schon, wenn es sich bleibend verformt, nicht erst beim Bruch' },
  wrong: [
    { id: 'f1', text: 'Festigkeit meint nur die Spannung beim Bruch, und die liegt dazwischen', misconception: 'wk-mis-ek-festigkeit-bruch', why: why(T`Die Zugfestigkeit $R_m$ ist die größte Spannung der Kurve, nicht die Spannung beim Bruch, und die Streckgrenze $R_e$ liegt noch davor. Überlege, was beide Werte für ein Bauteil bedeuten.`, T`Die Zugfestigkeit ist nicht die Spannung beim Bruch.`) },
    { id: 'f2', text: T`$R_e$ gibt die Härte an und $R_m$ die Festigkeit`, misconception: 'wk-mis-ek-haerte-festigkeit', why: why('Härte ist der Widerstand gegen das Eindringen eines Körpers und wird anders gemessen. Beide Kennwerte stammen aus dem Zugversuch und sind Spannungen.', 'Härte wird anders gemessen.') },
    { id: 'f3', text: T`$R_e$ misst die Zähigkeit und $R_m$ die Festigkeit`, misconception: 'wk-mis-ek-begriffe-mechanisch', why: why('Zähigkeit ist eine Energie bis zum Bruch, keine Spannung. Beide Kennwerte sind Spannungen; überlege, welche zwei Arten des Versagens es gibt.', 'Zähigkeit ist keine Spannung.') },
    { id: 'f4', text: T`Bei Stahl sind $R_e$ und $R_m$ immer gleich groß, also ist es egal`, misconception: 'wk-mis-ek-festigkeit-bruch', why: why(T`$R_e$ liegt immer unter $R_m$: Erst beginnt das Fließen, später wird das Maximum erreicht. Überlege, warum schon das Fließen ein Versagen sein kann.`, T`$R_e$ liegt unter $R_m$.`) },
  ],
  hint: 'Wann ist ein Bauteil unbrauchbar: nur wenn es bricht, oder schon früher?',
  explanation: {
    detailed: T`Festigkeit ist die höchste Spannung vor dem Versagen. Versagen heißt aber Bruch oder bleibende Verformung: Ein verbogenes Teil ist oft schon unbrauchbar. Deshalb ist die Streckgrenze $R_e$ (Beginn der bleibenden Verformung) ebenso ein Festigkeitswert wie die Zugfestigkeit $R_m$ (Maximum).`,
    short: 'Versagen heißt Bruch oder bleibende Verformung.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_STOSS = single({
  id: 'wk-ek-gr-stoss',
  no: 203,
  level: 2,
  fact: 'ek-gr-stoss',
  part: 'gruppen',
  title: 'Stöße aushalten',
  prompt: 'Ein Bauteil soll Stöße aushalten, ohne zu zerbrechen. Auf welche Eigenschaft kommt es vor allem an?',
  correct: { id: 'r', text: 'Auf die Zähigkeit, also viel Energieaufnahme vor dem Bruch' },
  wrong: [
    { id: 'f1', text: 'Auf einen großen E-Modul, also eine hohe Steifigkeit', misconception: 'wk-mis-ek-steif-zaeh' },
    { id: 'f2', text: 'Auf eine möglichst große Härte der ganzen Oberfläche', misconception: 'wk-mis-ek-zaehigkeit-haerte' },
    { id: 'f3', text: 'Darauf, dass es die Energie ganz elastisch speichert', misconception: 'wk-mis-ek-zaeh-elastisch', why: why(T`Elastisch kann ein Werkstoff nur wenig Energie speichern; bei einem harten Stoß geht die Verformung darüber hinaus. Entscheidend ist, was danach bis zum Bruch geschieht.`, T`Elastisch speichert ein Werkstoff nur wenig Energie.`) },
    { id: 'f4', text: 'Auf eine kleine Dichte, denn leichte Teile sind zäher', misconception: 'wk-mis-ek-dichte-festigkeit', why: why('Die Dichte sagt, wie schwer ein Teil wird, nicht wie es sich bei einem Stoß verhält. Ein Stoß bringt Energie in das Bauteil: Was muss es damit tun können?', 'Die Dichte sagt nichts über Stöße.') },
  ],
  hint: 'Ein Stoß bringt in kurzer Zeit viel Energie in das Bauteil. Was muss das Bauteil mit dieser Energie tun, ohne zu brechen?',
  explanation: {
    detailed: 'Ein zäher Werkstoff nimmt bis zum Bruch viel Energie durch bleibende Verformung auf; er verbiegt sich, statt zu zerspringen. Steifigkeit und Härte helfen dabei nicht: Keramik ist steif und hart, aber spröde. Elastisch gespeicherte Energie ist nur ein kleiner Teil.',
    short: 'Zähigkeit.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_VERFAHREN = match({
  id: 'wk-ek-gr-verfahren',
  no: 204,
  level: 2,
  fact: 'ek-gr-verfahren',
  part: 'gruppen',
  title: 'Fertigung und Eigenschaft',
  prompt: 'Ordne jeder Beobachtung die Eigenschaft zu, die sie zeigt.',
  pairs: [
    { id: 'giessen', left: 'Die Schmelze füllt jede Ecke der Form', right: 'Gießbarkeit' },
    { id: 'zerspanen', left: 'Beim Bohren und Fräsen entsteht eine glatte Oberfläche', right: 'Zerspanbarkeit' },
    { id: 'umformen', left: 'Ein Blech lässt sich ohne Risse zu einem Napf tiefziehen', right: 'Umformbarkeit' },
    { id: 'schweissen', left: 'Zwei Bleche verbinden sich an einer örtlich geschmolzenen Naht fest', right: 'Schweißbarkeit' },
    { id: 'rost', left: 'Ein Rohr bleibt im Freien jahrelang ohne Rost', right: 'Korrosionsbeständigkeit' },
  ],
  traps: [
    { pair: 'umformen', right: 'Gießbarkeit', misconception: 'wk-mis-ek-umformen-schmelzen' },
    { pair: 'zerspanen', right: 'Umformbarkeit', misconception: 'wk-mis-ek-verfahren-verwechselt' },
    {
      pair: 'schweissen',
      right: 'Gießbarkeit',
      misconception: 'wk-mis-ek-umformen-schmelzen',
      why: why('Beim Gießen füllt eine Schmelze eine ganze Form. Hier schmilzt der Werkstoff nur örtlich an einer Naht, um zwei Teile zu verbinden.', 'Hier schmilzt nur die Naht.'),
    },
  ],
  hint: 'Gießen arbeitet mit einer Schmelze in einer Form, Zerspanen trennt Späne ab, Umformen bringt festen Werkstoff in eine neue Form, Schweißen fügt durch örtliches Aufschmelzen.',
  explanation: {
    detailed: 'Gießbarkeit: Die Schmelze füllt die Form. Zerspanbarkeit: Bohren und Fräsen geben eine gute Oberfläche. Umformbarkeit: Der feste Werkstoff lässt sich plastisch in eine neue Form bringen. Schweißbarkeit: Teile verbinden sich durch örtliches Aufschmelzen. Die Korrosionsbeständigkeit gehört dagegen zu den chemisch-technologischen Eigenschaften.',
    short: 'Gießen, Zerspanen, Umformen, Schweißen.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_GELAENDER = single({
  id: 'wk-ek-gr-gelaender',
  no: 205,
  level: 2,
  fact: 'ek-gr-gelaender',
  part: 'gruppen',
  title: 'Geländer am Meer',
  prompt: 'Für ein Geländer an der Küste hat ein Werkstoff die nötige Festigkeit. Was folgt daraus?',
  correct: { id: 'r', text: 'Er kann trotzdem ungeeignet sein, etwa wenn er in salziger Luft rostet' },
  wrong: [
    { id: 'f1', text: 'Er ist damit geeignet, denn mehr braucht ein Geländer nicht', misconception: 'wk-mis-ek-eine-eigenschaft', why: why(T`Die Festigkeit sagt nur, ob das Geländer die Last trägt. Ob es für seinen Platz geeignet ist, hängt nicht an dieser einen Eigenschaft.`, T`Die Festigkeit sagt nur etwas über die Last.`) },
    { id: 'f2', text: 'Er rostet sicher nicht, weil feste Werkstoffe auch beständig sind', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Festigkeit ist eine mechanisch-technologische Eigenschaft, Beständigkeit gegen Rost eine chemisch-technologische. Die eine sagt nichts über die andere.', 'Festigkeit sagt nichts über Rost.') },
    { id: 'f3', text: 'Er ist geeignet, sobald er außerdem noch hart ist', misconception: 'wk-mis-ek-eine-eigenschaft', why: why('Auch zwei passende Eigenschaften reichen nicht, wenn eine wichtige Anforderung fehlt. Was setzt einem Geländer an der Küste besonders zu?', 'Was setzt einem Geländer an der Küste zu?') },
    { id: 'f4', text: 'Er ist ungeeignet, weil feste Werkstoffe immer schwer sind', misconception: 'wk-mis-ek-dichte-festigkeit' },
  ],
  hint: 'Was setzt einem Geländer an der Küste zu, außer der Last?',
  explanation: {
    detailed: 'Erst alle Eigenschaften zusammen entscheiden über die Eignung. Ein fester Werkstoff kann an der Küste trotzdem ungeeignet sein, wenn er in der salzigen Luft rostet; dann zählt auch die Korrosionsbeständigkeit.',
    short: 'Alle Eigenschaften zusammen entscheiden.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_MECHANISCH = multiAt(2)({
  id: 'wk-ek-gr-mechanisch',
  no: 206,
  fact: 'ek-gr-mechanisch',
  part: 'gruppen',
  title: 'Mechanische Begriffe',
  prompt: 'Welche Aussagen über mechanisch-technologische Eigenschaften stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Festigkeit ist die höchste Spannung vor dem Versagen.',
    'Härte ist der Widerstand gegen das Eindringen eines härteren Körpers.',
    'Elastische Verformung geht beim Entlasten ganz zurück.',
    'Zähigkeit ist die Energie, die bis zum Bruch durch bleibende Verformung aufgenommen wird.',
  ],
  wrong: [
    { id: 'f1', text: 'Härte und Festigkeit sind dasselbe.', misconception: 'wk-mis-ek-haerte-festigkeit' },
    { id: 'f2', text: 'Festigkeit, Härte und Zähigkeit sind nur verschiedene Wörter für dasselbe.', misconception: 'wk-mis-ek-begriffe-mechanisch' },
    { id: 'f3', text: 'Gegen Verschleiß hilft vor allem eine hohe Zähigkeit.', misconception: 'wk-mis-ek-verschleiss-zaehigkeit' },
    { id: 'f4', text: 'Elastische Verformung bleibt nach dem Entlasten erhalten.', misconception: 'wk-mis-ek-elastisch-bleibend' },
  ],
  hint: 'Festigkeit ist eine Spannung, Härte ein Widerstand gegen Eindringen, Elastizität ein Zurückgehen, Zähigkeit eine Energie.',
  explanation: {
    detailed: 'Festigkeit: höchste Spannung vor dem Versagen. Härte: Widerstand gegen das Eindringen eines härteren Körpers, wichtig gegen Verschleiß. Elastizität: Die Verformung geht beim Entlasten ganz zurück. Zähigkeit: Energie bis zum Bruch durch bleibende Verformung. Vier verschiedene Eigenschaften.',
    short: 'Vier verschiedene Eigenschaften.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_ROHR = single({
  id: 'wk-ek-gr-rohr',
  no: 207,
  level: 2,
  fact: 'ek-gr-rohr',
  part: 'gruppen',
  title: 'Zwei Rohre im Freien',
  prompt: 'Ein Rohr aus einfachem Stahl ist nach Jahren im Freien durchgerostet, ein gleiches Rohr aus Edelstahl daneben nicht. Welche Eigenschaft unterscheidet die beiden hier?',
  correct: { id: 'r', text: 'Die Korrosionsbeständigkeit, eine chemisch-technologische Eigenschaft' },
  wrong: [
    { id: 'f1', text: 'Die Korrosionsbeständigkeit, eine physikalische Eigenschaft', misconception: 'wk-mis-ek-chemisch-physikalisch' },
    { id: 'f2', text: 'Die Wärmeleitfähigkeit, eine physikalische Eigenschaft', misconception: 'wk-mis-ek-chemisch-physikalisch', why: why('Edelstahl leitet Wärme tatsächlich schlechter, aber das erklärt keinen Rost. Rosten ist eine Reaktion mit Wasser und Sauerstoff aus der Umgebung.', 'Rosten ist eine Reaktion mit der Umgebung.') },
    { id: 'f3', text: 'Die Festigkeit, eine mechanisch-technologische Eigenschaft', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Die Rohre sind nicht unter einer Last versagt, sondern durchgerostet. Rosten ist eine Reaktion mit der Umgebung.', 'Hier hat keine Last das Rohr zerstört.') },
    { id: 'f4', text: 'Die Schweißbarkeit, eine fertigungstechnische Eigenschaft', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Schweißbarkeit betrifft die Herstellung. Die Rohre unterscheiden sich darin, wie sie über Jahre mit der Umgebung reagieren.', 'Hier geht es nicht um die Herstellung.') },
  ],
  hint: 'Rosten ist eine Reaktion mit Wasser und Sauerstoff. Welche Gruppe fragt nach dem Verhalten unter Einfluss der Umgebung?',
  explanation: {
    detailed: 'Das einfache Stahlrohr reagiert mit Wasser und Sauerstoff und rostet, das Edelstahlrohr widersteht dem dank Chrom. Wie ein Werkstoff unter dem Einfluss der Umgebung reagiert, beschreiben die chemisch-technologischen Eigenschaften, hier die Korrosionsbeständigkeit.',
    short: 'Korrosionsbeständigkeit, chemisch-technologisch.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

// ================================================================ Dichte

const DI_WUERFEL = single({
  id: 'wk-ek-di-wuerfel',
  no: 208,
  level: 2,
  fact: 'ek-di-wuerfel',
  part: 'dichte',
  title: 'Zwei Würfel',
  prompt: T`Zwei gleich große Würfel: einer aus Wolfram ($${kw('dichte', 'W')}\,\mathrm{g/cm^3}$), einer aus Magnesium ($${kw('dichte', 'Mg')}\,\mathrm{g/cm^3}$). Wievielmal so schwer ist der Wolframwürfel?`,
  correct: { id: 'r', text: `Er ist etwa ${W_MG_RATIO}-mal so schwer` },
  wrong: [
    { id: 'f1', text: `Er ist etwa ${W_MG_DIFFERENCE}-mal so schwer`, misconception: 'wk-mis-ek-differenz-verhaeltnis' },
    { id: 'f2', text: `Der Magnesiumwürfel ist ${W_MG_RATIO}-mal so schwer`, misconception: 'wk-mis-ek-masse-kehrwert' },
    { id: 'f3', text: 'Das hängt von der Größe der Würfel ab', misconception: 'wk-mis-ek-dichte-groesse', why: why('Bei gleich großen Würfeln kürzt sich das Volumen heraus. Für das Verhältnis der Massen zählen nur die Dichten.', 'Das Volumen kürzt sich heraus.') },
    { id: 'f4', text: 'Beide sind gleich schwer, weil sie gleich groß sind', misconception: 'wk-mis-ek-dichte-groesse', why: why(T`Gleiches Volumen heißt nicht gleiche Masse: Masse ist Dichte mal Volumen, $m = \rho\,V$.`, 'Masse ist Dichte mal Volumen.') },
  ],
  hint: T`Masse ist Dichte mal Volumen: $m = \rho\,V$. Was bleibt vom Verhältnis der Massen, wenn das Volumen gleich ist?`,
  explanation: {
    detailed: T`Wegen $m = \rho\,V$ und gleichem Volumen ist das Verhältnis der Massen das Verhältnis der Dichten: $\frac{${kw('dichte', 'W')}}{${kw('dichte', 'Mg')}} \approx ${W_MG_RATIO}$. Der Wolframwürfel ist etwa ${W_MG_RATIO}-mal so schwer. Der Unterschied der Dichten (etwa ${W_MG_DIFFERENCE}) ist kein Verhältnis.`,
    short: `Etwa ${W_MG_RATIO}-mal so schwer.`,
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_WOLFRAM,
})

const DI_LEICHTBAU = single({
  id: 'wk-ek-di-leichtbau',
  no: 209,
  level: 2,
  fact: 'ek-di-leichtbau',
  part: 'dichte',
  title: 'Leichtbau im Flugzeug',
  prompt: 'Warum baut man Flugzeuge zu großen Teilen aus Aluminium, Titan und Faserverbund statt aus Stahl?',
  correct: { id: 'r', text: 'Sie sind viel weniger dicht als Stahl und sparen so Masse' },
  wrong: [
    { id: 'f1', text: 'Titan ist ein Schwermetall und macht den Rumpf stabil', misconception: 'wk-mis-ek-titan-schwer' },
    { id: 'f2', text: 'Leichte Werkstoffe sind grundsätzlich fester als schwere', misconception: 'wk-mis-ek-dichte-festigkeit' },
    { id: 'f3', text: 'Sie schwimmen, falls das Flugzeug auf Wasser landen muss', misconception: 'wk-mis-ek-leichtmetall-schwimmt' },
    { id: 'f4', text: 'Allein die Dichte zählt, andere Eigenschaften sind dort egal', misconception: 'wk-mis-ek-eine-eigenschaft' },
  ],
  hint: 'Jedes Kilogramm, das ein Flugzeug mitträgt, kostet Treibstoff.',
  explanation: {
    detailed: T`Aluminium ($${kw('dichte', 'Al')}$) und Titan ($${kw('dichte', 'Ti')}\,\mathrm{g/cm^3}$) sind Leichtmetalle, Faserverbund ist noch leichter; Stahl liegt bei knapp $8\,\mathrm{g/cm^3}$. Weniger Masse spart Treibstoff. Fest genug müssen die Werkstoffe trotzdem sein: Erst alle Eigenschaften zusammen entscheiden.`,
    short: 'Kleine Dichte spart Masse.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_METALLE,
})

const DI_ORDNEN_ALLE = order({
  id: 'wk-ek-di-ordnen-alle',
  no: 210,
  level: 2,
  fact: 'ek-di-ordnen-alle',
  part: 'dichte',
  title: 'Werkstoffe nach der Dichte',
  prompt: 'Ordne die Werkstoffe nach ihrer Dichte, die größte zuerst.',
  items: [
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'keramik', text: 'Aluminiumoxid-Keramik' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'pvc', text: 'PVC' },
    { id: 'pe', text: 'Polyethylen (PE)' },
  ],
  first: 'größte Dichte',
  last: 'kleinste Dichte',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-dichte', why: why('Du hast von der kleinsten zur größten Dichte geordnet. Gefragt ist die größte zuerst.', 'Die größte Dichte gehört nach oben.') },
    { kind: 'swap', before: 'keramik', after: 'eisen', misconception: 'wk-mis-ek-keramik-schwer', why: why('Keramik ist sehr hart, aber Härte und Dichte sind verschiedene Eigenschaften. Vergleiche die Dichten von Keramik und Eisen.', 'Hart heißt nicht dicht.') },
    { kind: 'swap', before: 'pe', after: 'pvc', misconception: 'wk-mis-ek-reihe-dichte', why: why('Kunststoffe liegen alle ungefähr bei Wasser, aber nicht gleich: Einer der beiden schwimmt, der andere sinkt.', 'Einer schwimmt, der andere sinkt.') },
  ],
  hint: T`Schwermetalle liegen über $5\,\mathrm{g/cm^3}$, technische Keramik meist bei $3$ bis $4\,\mathrm{g/cm^3}$, Kunststoffe ungefähr bei Wasser. Wo liegt Aluminium?`,
  explanation: {
    detailed: T`Kupfer ($${kw('dichte', 'Cu')}$), Eisen ($${kw('dichte', 'Fe')}$), Aluminiumoxid (etwa $${kw('dichte', 'al2o3')}$), Aluminium ($${kw('dichte', 'Al')}$), PVC (etwa $${kw('dichte', 'pvc')}$), PE (etwa $${kw('dichte', 'pe')}$), alles in $\mathrm{g/cm^3}$. Die Keramik liegt zwischen den Schwermetallen und Aluminium.`,
    short: 'Kupfer, Eisen, Keramik, Aluminium, PVC, PE.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_ORDNEN_ALLE,
})

const DI_SORTIEREN = single({
  id: 'wk-ek-di-sortieren',
  no: 211,
  level: 2,
  fact: 'ek-di-sortieren',
  part: 'dichte',
  title: 'Kunststoffe trennen',
  prompt: 'Beim Recycling wird ein Gemisch aus kleinen Schnipseln von PE und PVC in ein Becken mit Wasser geschüttet. Was passiert?',
  correct: { id: 'r', text: 'Das PE schwimmt oben, das PVC sinkt ab' },
  wrong: [
    { id: 'f1', text: 'Beide schwimmen, weil alle Kunststoffe leichter als Wasser sind', misconception: 'wk-mis-ek-kunststoff-schwimmt' },
    { id: 'f2', text: 'Beide sinken, weil alle Kunststoffe schwerer als Wasser sind', misconception: 'wk-mis-ek-kunststoff-schwimmt', why: why('Kunststoffe liegen ungefähr bei Wasser, manche darunter, manche darüber. Vergleiche die Dichten der beiden einzeln mit Wasser.', 'Manche liegen unter, manche über Wasser.') },
    { id: 'f3', text: 'Das PVC schwimmt oben, das PE sinkt ab', misconception: 'wk-mis-ek-reihe-dichte', why: why('Prüfe, welcher der beiden Kunststoffe die kleinere Dichte hat. Nur was leichter als Wasser ist, schwimmt.', 'Welcher ist leichter als Wasser?') },
    { id: 'f4', text: 'Große Schnipsel sinken, kleine schwimmen, egal aus welchem Stoff', misconception: 'wk-mis-ek-dichte-groesse' },
  ],
  hint: T`Wasser hat knapp $1\,\mathrm{g/cm^3}$. Liegen PE und PVC darüber oder darunter?`,
  explanation: {
    detailed: T`PE hat etwa $${kw('dichte', 'pe')}\,\mathrm{g/cm^3}$ und schwimmt, PVC etwa $${kw('dichte', 'pvc')}\,\mathrm{g/cm^3}$ und sinkt. So trennt man beim Recycling Kunststoffe nach ihrer Dichte (Schwimm-Sink-Verfahren). Die Größe der Schnipsel spielt keine Rolle.`,
    short: 'PE schwimmt, PVC sinkt.',
  },
  cards: DICHTE_KARTE,
  ref: ERGAENZUNG,
  resultFigure: DICHTE_WASSER,
})

const DI_AUSSAGEN = multiAt(2)({
  id: 'wk-ek-di-aussagen',
  no: 212,
  fact: 'ek-di-aussagen',
  part: 'dichte',
  title: 'Aussagen zur Dichte',
  prompt: 'Welche Aussagen zur Dichte stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Bei gleichem Volumen verhalten sich die Massen wie die Dichten.',
    'Titan zählt zu den Leichtmetallen.',
    'Ein massiver Körper schwimmt, wenn seine Dichte kleiner ist als die von Wasser.',
    'Ein großes und ein kleines Stück Aluminium haben dieselbe Dichte.',
  ],
  wrong: [
    { id: 'f1', text: 'Ein großes Stück Aluminium hat eine größere Dichte als ein kleines.', misconception: 'wk-mis-ek-dichte-groesse' },
    { id: 'f2', text: 'Wer die größere Dichte hat, ist auch fester.', misconception: 'wk-mis-ek-dichte-festigkeit' },
    { id: 'f3', text: 'Bei gleichem Volumen ist das Teil mit der kleineren Dichte schwerer.', misconception: 'wk-mis-ek-masse-kehrwert' },
    { id: 'f4', text: 'Technische Keramik ist dichter als Stahl.', misconception: 'wk-mis-ek-keramik-schwer' },
  ],
  hint: T`Die Dichte ist Masse durch Volumen: $\rho = \frac{m}{V}$. Hängt dieser Quotient von der Größe des Stücks ab?`,
  explanation: {
    detailed: T`$\rho = \frac{m}{V}$ ist eine Eigenschaft des Stoffs, unabhängig von der Größe des Stücks. Bei gleichem Volumen ist das Teil mit der größeren Dichte schwerer, im selben Verhältnis. Titan liegt unter $5\,\mathrm{g/cm^3}$ und ist ein Leichtmetall. Keramik ist weniger dicht als Stahl, und mit der Festigkeit hat die Dichte nichts zu tun.`,
    short: 'Dichte ist eine Stoffgröße.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_KLASSEN,
})

// ================================================================ Wärmeausdehnung

const WA_LAENGE = single({
  id: 'wk-ek-wa-laenge',
  no: 213,
  level: 2,
  fact: 'ek-wa-laenge',
  part: 'ausdehnung',
  title: 'Doppelt so lang',
  prompt: 'Zwei Stäbe aus demselben Werkstoff, einer doppelt so lang wie der andere, werden gleich stark erwärmt. Wie verhalten sich ihre Verlängerungen?',
  correct: { id: 'r', text: 'Der lange verlängert sich doppelt so viel wie der kurze' },
  wrong: [
    { id: 'f1', text: 'Beide verlängern sich gleich viel, der Werkstoff ist ja derselbe', misconception: 'wk-mis-ek-laenge-egal', why: why(T`Der Werkstoff ist zwar derselbe, aber $\alpha$ gibt die Verlängerung je Länge an, nicht für den ganzen Stab. Wie hängt $\Delta l$ von $l_0$ ab?`, T`$\alpha$ gilt je Länge, nicht für den ganzen Stab.`) },
    { id: 'f2', text: 'Der lange verlängert sich viermal so viel wie der kurze', misconception: 'wk-mis-ek-laenge-egal', why: why(T`In $\Delta l = l_0\,\alpha\,\Delta T$ steht die Anfangslänge einfach, nicht im Quadrat.`, T`$l_0$ steht nicht im Quadrat.`) },
    { id: 'f3', text: 'Der kurze verlängert sich mehr, weil er schneller durchwärmt', misconception: 'wk-mis-ek-laenge-egal', why: why('Beide Stäbe werden gleich stark erwärmt, am Ende haben sie dieselbe Temperatur. Dann zählt nur noch, wie viel Stab sich verlängern kann.', 'Am Ende sind beide gleich warm.') },
    { id: 'f4', text: 'Der lange verlängert sich nur halb so viel wie der kurze', misconception: 'wk-mis-ek-laenge-egal', why: why('Jedes Stück eines Stabs verlängert sich gleich stark. Hat der lange Stab mehr oder weniger solche Stücke?', 'Wie viele Stücke hat der lange Stab?') },
  ],
  hint: T`$\Delta l = l_0\,\alpha\,\Delta T$: Was ändert sich, wenn nur $l_0$ doppelt so groß ist?`,
  explanation: {
    detailed: T`Nach $\Delta l = l_0\,\alpha\,\Delta T$ wächst die Verlängerung mit der Anfangslänge: doppelte Länge, doppelte Verlängerung. Anschaulich verlängert sich jedes Stück gleich, und der lange Stab hat doppelt so viele Stücke.`,
    short: 'Doppelt so viel.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
})

const WA_KELVIN = single({
  id: 'wk-ek-wa-kelvin',
  no: 214,
  level: 2,
  fact: 'ek-wa-kelvin',
  part: 'ausdehnung',
  title: 'Temperaturänderung einsetzen',
  prompt: T`Ein Stab wird von $${HEAT_FROM}\,^\circ\mathrm{C}$ auf $${HEAT_TO}\,^\circ\mathrm{C}$ erwärmt. Was setzt du in $\Delta l = l_0\,\alpha\,\Delta T$ für $\Delta T$ ein?`,
  correct: { id: 'r', text: T`$${HEAT_DELTA}\,\mathrm{K}$` },
  wrong: [
    { id: 'f1', text: T`$${HEAT_DELTA + 273}\,\mathrm{K}$`, misconception: 'wk-mis-ek-kelvin-plus' },
    { id: 'f2', text: T`$${HEAT_TO}\,\mathrm{K}$`, misconception: 'wk-mis-ek-temperatur-statt-differenz' },
    { id: 'f3', text: T`$-${HEAT_DELTA}\,\mathrm{K}$`, misconception: 'wk-mis-ek-vorzeichen' },
    { id: 'f4', text: T`$${HEAT_TO + 273}\,\mathrm{K}$`, misconception: 'wk-mis-ek-kelvin-plus', why: why('Das wäre die Endtemperatur in Kelvin. In der Formel steht aber die Änderung der Temperatur, also Endtemperatur minus Anfangstemperatur.', 'Gefragt ist die Änderung.') },
  ],
  hint: 'Gefragt ist die Änderung der Temperatur. Wie groß ist ein Schritt von einem Grad Celsius in Kelvin?',
  explanation: {
    detailed: T`$\Delta T = ${HEAT_TO}\,^\circ\mathrm{C} - ${HEAT_FROM}\,^\circ\mathrm{C} = ${HEAT_DELTA}\,\mathrm{K}$. Kelvin und Grad Celsius haben gleich große Schritte; die Verschiebung um $273{,}15$ fällt bei einem Unterschied heraus. Beim Erwärmen ist $\Delta T$ positiv.`,
    short: T`$\Delta T = ${HEAT_DELTA}\,\mathrm{K}$.`,
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
})

const WA_INVAR = single({
  id: 'wk-ek-wa-invar',
  no: 215,
  level: 2,
  fact: 'ek-wa-invar',
  part: 'ausdehnung',
  title: 'Wofür Invar?',
  prompt: 'Wofür nimmt man Invar, eine Legierung aus Eisen und Nickel?',
  correct: { id: 'r', text: 'Für Teile, die ihre Länge bei Wärme kaum ändern dürfen' },
  wrong: [
    { id: 'f1', text: 'Für Teile, die sich bei Wärme besonders stark ausdehnen sollen', misconception: 'wk-mis-ek-reihe-ausdehnung', why: why('Invar ist für eine besondere Eigenschaft bei Wärme bekannt, aber nicht für eine starke Ausdehnung. Vergleiche seinen Ausdehnungskoeffizienten mit dem von Eisen.', 'Invar dehnt sich nicht besonders stark aus.') },
    { id: 'f2', text: 'Für Kochtöpfe, weil es Wärme besonders gut leitet', misconception: 'wk-mis-ek-reihe-waerme', why: why('Legierungen wie Invar leiten Wärme eher schlecht. Bekannt ist Invar für eine ganz andere Eigenschaft.', 'Invar ist nicht für die Wärmeleitung bekannt.') },
    { id: 'f3', text: 'Für Freileitungen, weil es Strom besonders gut leitet', misconception: 'wk-mis-ek-reihe-leitfaehigkeit', why: why('Legierungen wie Invar leiten Strom viel schlechter als reines Kupfer oder Aluminium. Bekannt ist Invar für eine ganz andere Eigenschaft.', 'Invar ist kein guter Leiter.') },
    { id: 'f4', text: 'Für Leichtbau, weil Nickel die Dichte stark senkt', misconception: 'wk-mis-ek-reihe-dichte', why: why('Eisen und Nickel sind beide Schwermetalle; ihre Legierung ist nicht leicht. Bekannt ist Invar für eine ganz andere Eigenschaft.', 'Eisen und Nickel sind Schwermetalle.') },
  ],
  hint: 'Der Name kommt von „invariabel“, unveränderlich.',
  explanation: {
    detailed: T`Invar dehnt sich bei Wärme fast gar nicht aus ($\alpha$ etwa $${kw('ausdehnung', 'invar')} \cdot 10^{-6}/\mathrm{K}$, Eisen $${kw('ausdehnung', 'Fe')} \cdot 10^{-6}/\mathrm{K}$). Man nimmt es für Messbänder, Uhren und genaue Geräte, die bei jeder Temperatur dieselbe Länge behalten sollen.`,
    short: 'Für Teile, die ihre Länge behalten sollen.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
  resultFigure: AUSDEHNUNG_KLASSEN,
})

const WA_ROHRE = single({
  id: 'wk-ek-wa-rohre',
  no: 216,
  level: 2,
  fact: 'ek-wa-rohre',
  part: 'ausdehnung',
  title: 'Rohr aus PVC und Aluminium',
  prompt: 'Ein Rohr aus PVC und ein gleich langes Rohr aus Aluminium werden gleich stark erwärmt. Was gilt?',
  correct: { id: 'r', text: 'Das PVC-Rohr wird deutlich länger als das Aluminiumrohr' },
  wrong: [
    { id: 'f1', text: 'Das Aluminiumrohr wird länger, Metalle dehnen sich am stärksten', misconception: 'wk-mis-ek-kunststoff-wenig', why: why(T`Metalle dehnen sich nicht am stärksten aus. Vergleiche die Ausdehnungskoeffizienten von Metall und Kunststoff.`, T`Metalle dehnen sich nicht am stärksten aus.`) },
    { id: 'f2', text: 'Beide werden gleich viel länger, die Länge ist ja gleich', misconception: 'wk-mis-ek-kunststoff-wenig', why: why(T`Gleiche Länge und gleiche Erwärmung reichen nicht: In $\Delta l = l_0\,\alpha\,\Delta T$ steht auch der Ausdehnungskoeffizient des Werkstoffs.`, T`Auch $\alpha$ zählt.`) },
    { id: 'f3', text: 'Das PVC-Rohr wird kürzer, Kunststoff zieht sich bei Wärme zusammen', misconception: 'wk-mis-ek-kalt-dehnt', why: why('Auch Kunststoff wird beim Erwärmen länger, weil seine Teilchen stärker schwingen. Die Frage ist, wie stark im Vergleich zu Aluminium.', 'Auch Kunststoff wird länger.') },
    { id: 'f4', text: 'Das Aluminiumrohr wird länger, weil es die Wärme besser leitet', misconception: 'wk-mis-ek-kunststoff-wenig', why: why('Die Wärmeleitung entscheidet nur, wie schnell das Rohr warm wird. Sind beide gleich warm, zählt allein der Ausdehnungskoeffizient.', 'Wärmeleitung ist hier nicht entscheidend.') },
  ],
  hint: 'Wie stark dehnen sich Kunststoffe im Vergleich zu Metallen aus?',
  explanation: {
    detailed: T`PVC hat einen viel größeren Ausdehnungskoeffizienten (etwa $${kw('ausdehnung', 'pvc')} \cdot 10^{-6}/\mathrm{K}$) als Aluminium ($${kw('ausdehnung', 'Al')} \cdot 10^{-6}/\mathrm{K}$), obwohl Aluminium unter den Metallen schon stark dehnt. Bei gleicher Länge und Erwärmung wird das PVC-Rohr deshalb deutlich länger.`,
    short: 'Das PVC-Rohr wird deutlich länger.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
  resultFigure: AUSDEHNUNG_KUNSTSTOFF,
})

const WA_ALLTAG = multiAt(2)({
  id: 'wk-ek-wa-alltag',
  no: 217,
  fact: 'ek-wa-alltag',
  part: 'ausdehnung',
  title: 'Ausdehnung im Alltag',
  prompt: 'Welche Aussagen zur Wärmeausdehnung stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Freileitungen hängen im Sommer tiefer durch als im Winter.',
    'Gleise können sich an heißen Tagen seitlich verbiegen.',
    'Kunststoffrohre brauchen mehr Platz zum Ausdehnen als Metallrohre.',
    `Aluminium dehnt sich etwa ${AL_FE_ALPHA === 2 ? 'doppelt' : `${AL_FE_ALPHA}-mal`} so stark aus wie Eisen.`,
  ],
  wrong: [
    { id: 'f1', text: 'Freileitungen hängen im Winter am tiefsten durch.', misconception: 'wk-mis-ek-durchhang-winter' },
    { id: 'f2', text: 'Ein Metallteil wird beim Abkühlen länger.', misconception: 'wk-mis-ek-kalt-dehnt' },
    { id: 'f3', text: 'Keramik dehnt sich beim Erwärmen meist stärker aus als Metalle.', misconception: 'wk-mis-ek-keramik-viel' },
    { id: 'f4', text: 'Beim Erwärmen werden die Atome selbst größer.', misconception: 'wk-mis-ek-atome-wachsen' },
  ],
  hint: 'Wärme lässt die Atome stärker schwingen. Was heißt das für die Länge eines Drahts, einer Schiene, eines Rohrs?',
  explanation: {
    detailed: 'Wärme verlängert: Freileitungen hängen im Sommer tiefer, Gleise können sich verbiegen. Kunststoffe dehnen sich viel stärker als Metalle, Keramik meist schwächer. Unter den Metallen dehnt sich Aluminium etwa doppelt so stark wie Eisen. Die Atome selbst wachsen nicht, sie brauchen nur mehr Abstand.',
    short: 'Wärme verlängert, Kunststoff am stärksten.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
  resultFigure: AUSDEHNUNG_KLASSEN,
})

// ================================================================ Elektrische Leitfähigkeit

const EL_QUERSCHNITT = single({
  id: 'wk-ek-el-querschnitt',
  no: 218,
  level: 2,
  fact: 'ek-el-querschnitt',
  part: 'elektrisch',
  title: 'Aluminium statt Kupfer',
  prompt: 'Eine Kupferleitung soll durch eine Aluminiumleitung gleicher Länge mit gleichem Widerstand ersetzt werden. Was gilt für ihren Querschnitt?',
  correct: { id: 'r', text: 'Er muss größer sein, weil Aluminium schlechter leitet' },
  wrong: [
    { id: 'f1', text: 'Er darf kleiner sein, weil Aluminium viel leichter ist', misconception: 'wk-mis-ek-al-weniger-querschnitt', why: why(T`Für den Widerstand zählt nicht, wie leicht ein Metall ist, sondern wie gut es leitet: $R = \rho_\text{el}\,\frac{l}{A}$. Vergleiche $\rho_\text{el}$ von Kupfer und Aluminium.`, T`Für den Widerstand zählt $\rho_\text{el}$, nicht die Dichte.`) },
    { id: 'f2', text: 'Er darf kleiner sein, weil Aluminium besser leitet', misconception: 'wk-mis-ek-reihe-leitfaehigkeit', why: why('Vergleiche die Leitfähigkeiten: Kupfer ist der bessere Leiter. Was braucht dann der schlechtere Leiter für denselben Widerstand?', 'Welches Metall leitet besser?') },
    { id: 'f3', text: 'Er bleibt gleich, weil beide Metalle gute Leiter sind', misconception: 'wk-mis-ek-reihe-leitfaehigkeit', why: why(T`Beide leiten gut, aber nicht gleich gut. In $R = \rho_\text{el}\,\frac{l}{A}$ steht der spezifische Widerstand; ist er größer, muss etwas anderes ausgleichen.`, 'Gut ist nicht gleich gut.') },
    { id: 'f4', text: 'Er muss größer sein, weil Aluminium leichter ist', misconception: 'wk-mis-ek-rho-verwechselt', why: why(T`Für den Widerstand zählt der spezifische Widerstand $\rho_\text{el}$, nicht die Dichte $\rho$. Größer muss der Querschnitt sein, aber aus einem anderen Grund.`, T`Es zählt $\rho_\text{el}$, nicht $\rho$.`) },
  ],
  hint: T`$R = \rho_\text{el}\,\frac{l}{A}$. Welches Metall hat den größeren spezifischen Widerstand, und wie gleicht man das aus?`,
  explanation: {
    detailed: T`Aluminium hat einen größeren spezifischen Widerstand als Kupfer. Damit $R = \rho_\text{el}\,\frac{l}{A}$ bei gleicher Länge gleich bleibt, muss der Querschnitt $A$ im selben Verhältnis wachsen. Trotzdem wird die Leitung leichter, weil Aluminium viel weniger dicht ist.`,
    short: 'Größer, Aluminium leitet schlechter.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_METALLE,
})

const EL_FREILEITUNG = single({
  id: 'wk-ek-el-freileitung',
  no: 219,
  level: 2,
  fact: 'ek-el-freileitung',
  part: 'elektrisch',
  title: 'Freileitung aus Aluminium',
  prompt: 'Warum nimmt man für Hochspannungs-Freileitungen Aluminium statt Kupfer?',
  correct: { id: 'r', text: 'Bei gleichem Widerstand ist die Leitung nur etwa halb so schwer' },
  wrong: [
    { id: 'f1', text: 'Aluminium leitet Strom besser als Kupfer', misconception: 'wk-mis-ek-reihe-leitfaehigkeit', why: why('Vergleiche die Leitfähigkeiten: Kupfer ist der bessere Leiter. Der Vorteil von Aluminium liegt woanders.', 'Kupfer leitet besser.') },
    { id: 'f2', text: 'Aluminium braucht für denselben Widerstand weniger Querschnitt', misconception: 'wk-mis-ek-al-weniger-querschnitt' },
    { id: 'f3', text: 'Aluminium dehnt sich bei Wärme weniger aus als Kupfer', misconception: 'wk-mis-ek-reihe-ausdehnung', why: why('Vergleiche die Ausdehnungskoeffizienten: Hier hat Aluminium keinen Vorteil. Für lange Leitungen zwischen Masten zählt etwas anderes.', 'Bei der Ausdehnung hat Aluminium keinen Vorteil.') },
    { id: 'f4', text: 'Die Leitung wird so leicht, wie es die Dichten allein sagen, also ein Drittel', misconception: 'wk-mis-ek-querschnitt-vergessen' },
  ],
  hint: 'Aluminium braucht mehr Querschnitt, ist aber viel weniger dicht. Was gewinnt?',
  explanation: {
    detailed: 'Aluminium leitet schlechter als Kupfer und braucht für denselben Widerstand mehr Querschnitt. Weil es aber viel weniger dicht ist, wird die Leitung insgesamt nur etwa halb so schwer. Das spart Masten und Kosten.',
    short: 'Etwa halb so schwer.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_METALLE,
})

const EL_WIDERSTAND = multiAt(2)({
  id: 'wk-ek-el-widerstand',
  no: 220,
  fact: 'ek-el-widerstand',
  part: 'elektrisch',
  title: 'Widerstand eines Drahts',
  prompt: T`Für den Widerstand eines Drahts gilt $R = \rho_\text{el}\,\frac{l}{A}$. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.`,
  correct: [
    'Ein doppelt so langer Draht hat den doppelten Widerstand.',
    'Ein Draht mit doppeltem Querschnitt hat den halben Widerstand.',
    'Ein Draht aus Kupfer hat einen kleineren Widerstand als ein gleicher aus Eisen.',
  ],
  wrong: [
    { id: 'f1', text: 'Ein dickerer Draht hat einen größeren Widerstand.', misconception: 'wk-mis-ek-dick-widerstand' },
    { id: 'f2', text: 'Ein längerer Draht hat einen kleineren Widerstand.', misconception: 'wk-mis-ek-lang-widerstand' },
    { id: 'f3', text: 'Ein großer spezifischer Widerstand bedeutet gute Leitung.', misconception: 'wk-mis-ek-widerstand-leitet' },
    { id: 'f4', text: T`Der spezifische Widerstand $\rho_\text{el}$ ist die Dichte des Metalls.`, misconception: 'wk-mis-ek-rho-verwechselt' },
  ],
  hint: T`Lies die Formel: Was steht im Zähler, was im Nenner?`,
  explanation: {
    detailed: T`In $R = \rho_\text{el}\,\frac{l}{A}$ stehen Länge und spezifischer Widerstand im Zähler, der Querschnitt im Nenner: längerer Draht, mehr Widerstand; dickerer Draht, weniger Widerstand. Kupfer hat den kleineren spezifischen Widerstand als Eisen. $\rho_\text{el}$ ist keine Dichte.`,
    short: 'Länge im Zähler, Querschnitt im Nenner.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
})

const EL_ISOLATOR = single({
  id: 'wk-ek-el-isolator',
  no: 221,
  level: 2,
  fact: 'ek-el-isolator',
  part: 'elektrisch',
  title: 'Wie gut leitet PVC?',
  prompt: 'Wie viel schlechter leitet ein Kunststoff wie PVC den Strom als Kupfer?',
  correct: { id: 'r', text: 'Um viele Zehnerpotenzen, PVC ist ein Isolator' },
  wrong: [
    { id: 'f1', text: 'Etwa halb so gut, weil PVC viel weniger dicht ist', misconception: 'wk-mis-ek-isolator-etwas', why: why(T`Die Dichte sagt nichts darüber, wie gut ein Stoff Strom leitet. Überlege, was in einem Metall den Strom trägt und ob es das in PVC gibt.`, T`Die Dichte sagt nichts über die Leitfähigkeit.`) },
    { id: 'f2', text: 'Etwa zehnmal schlechter, so wie Eisen gegen Kupfer', misconception: 'wk-mis-ek-isolator-etwas', why: why('Zwischen Eisen und Kupfer liegt etwa ein Faktor sechs; das sind beides Metalle. Zwischen Metallen und Kunststoffen liegt ein ganz anderer Abstand.', 'Metalle untereinander liegen viel näher.') },
    { id: 'f3', text: 'Gar nicht schlechter, nur Wärme leitet PVC schlechter', misconception: 'wk-mis-ek-isolator-etwas', why: why(T`PVC leitet auch den Strom schlechter als Kupfer: Es hat kaum freie Elektronen, die Ladung tragen könnten. Überlege, wie groß der Unterschied dann sein muss.`, T`Auch Strom leitet PVC schlechter.`) },
    { id: 'f4', text: 'Etwa so gut wie Titan, dem schlechtesten Metall der Liste', misconception: 'wk-mis-ek-isolator-etwas', why: why('Auch Titan leitet als Metall noch über seine freien Elektronen. Kunststoff hat solche Elektronen kaum.', 'Auch Titan ist ein Metall.') },
  ],
  hint: 'Woraus macht man die Ummantelung eines Kabels?',
  explanation: {
    detailed: 'Metalle leiten über ihre freien Elektronen, Kunststoffe und Keramik haben kaum welche. Zwischen ihnen liegen viele Zehnerpotenzen; deshalb sind Kabel mit Kunststoff ummantelt und Griffe für Elektriker aus Kunststoff. Im Bild ist der Balken eines Isolators zu kurz, um ihn zu sehen.',
    short: 'Um viele Zehnerpotenzen.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_ISOLATOR,
})

// ================================================================ Wärmeleitfähigkeit

const WL_KALT = single({
  id: 'wk-ek-wl-kalt',
  no: 222,
  level: 2,
  fact: 'ek-wl-kalt',
  part: 'waerme',
  title: 'Warum Metall kalt wirkt',
  prompt: 'Ein Geländer aus Metall und eines aus Holz stehen seit Stunden in derselben kühlen Luft. Das Metall fühlt sich kälter an. Warum?',
  correct: { id: 'r', text: 'Es leitet die Wärme der Hand schneller ab' },
  wrong: [
    { id: 'f1', text: 'Es ist wirklich kälter als das Holz', misconception: 'wk-mis-ek-metall-kaelter', why: why(T`Nach Stunden in derselben Luft haben beide Geländer dieselbe Temperatur. Die Hand misst nicht die Temperatur des Geländers.`, T`Beide haben die Temperatur der Luft.`) },
    { id: 'f2', text: 'Metall speichert die Kälte der Nacht länger', misconception: 'wk-mis-ek-metall-kaelter', why: why('Nach Stunden in derselben Luft haben beide Geländer deren Temperatur. Kälte ist auch kein Stoff, den man speichern kann.', 'Beide haben die Temperatur der Luft.') },
    { id: 'f3', text: 'Holz erzeugt selbst ein wenig Wärme', misconception: 'wk-mis-ek-metall-kaelter', why: why('Trockenes Holz erzeugt keine Wärme. Beide Geländer haben die Temperatur der Luft; der Unterschied liegt darin, was sie mit der Wärme der Hand machen.', 'Holz erzeugt keine Wärme.') },
    { id: 'f4', text: 'Metall leitet Wärme schlecht und hält die Kälte fest', misconception: 'wk-mis-ek-reihe-waerme', why: why('Metalle gehören zu den besten Wärmeleitern, Holz zu den schlechtesten. Überlege, wohin die Wärme deiner Hand fließt.', 'Metalle leiten Wärme sehr gut.') },
  ],
  hint: 'Beide Geländer haben die Temperatur der Luft. Was spürt die Hand eigentlich, wenn sich etwas kalt anfühlt?',
  explanation: {
    detailed: 'Beide Geländer haben dieselbe Temperatur. Die Hand fühlt aber nicht die Temperatur, sondern wie schnell sie Wärme verliert: Metall leitet die Wärme schnell von der Haut weg, Holz kaum. Darum wirkt Metall kälter.',
    short: 'Metall leitet die Wärme schneller ab.',
  },
  cards: WAERME_KARTE,
  ref: ERGAENZUNG,
  resultFigure: WAERME_KLASSEN,
})

const WL_WAND = single({
  id: 'wk-ek-wl-wand',
  no: 223,
  level: 2,
  fact: 'ek-wl-wand',
  part: 'waerme',
  title: 'Weniger Wärmeverlust',
  prompt: T`Durch eine Wand fließt Wärme von innen nach außen: $Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t$. Was verringert den Wärmestrom?`,
  correct: { id: 'r', text: 'Eine dickere Wand aus einem schlechter leitenden Stoff' },
  wrong: [
    { id: 'f1', text: 'Eine dünnere Wand, weil die Wärme dann schneller hindurch ist', misconception: 'wk-mis-ek-dicke-wand' },
    { id: 'f2', text: 'Eine dünnere Wand aus einem besser leitenden Stoff', misconception: 'wk-mis-ek-dicke-wand', why: why(T`Beides vergrößert den Wärmestrom: $\lambda$ steht im Zähler, die Dicke $\Delta x$ im Nenner.`, T`$\lambda$ oben, $\Delta x$ unten.`) },
    { id: 'f3', text: 'Ein größerer Temperaturunterschied zwischen innen und außen', misconception: 'wk-mis-ek-temperatur-statt-differenz', why: why(T`Der Temperaturunterschied $\Delta T$ steht im Zähler: Je größer er ist, desto mehr Wärme fließt.`, T`$\Delta T$ steht im Zähler.`) },
    { id: 'f4', text: 'Eine dickere Wand aus Metall, weil Metall dicht ist', misconception: 'wk-mis-ek-reihe-waerme', why: why('Metalle leiten Wärme sehr gut; mit der Dichte hat das nichts zu tun. Für eine Wand, die wenig Wärme durchlässt, braucht man das Gegenteil.', 'Metalle leiten Wärme sehr gut.') },
  ],
  hint: T`Was steht in $Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t$ im Zähler, was im Nenner?`,
  explanation: {
    detailed: T`Im Wärmestrom stehen $\lambda$, die Fläche $A$ und der Temperaturunterschied $\Delta T$ im Zähler, die Dicke $\Delta x$ im Nenner. Weniger Wärme fließt also durch eine dickere Wand aus einem Stoff mit kleinem $\lambda$, etwa einem Dämmstoff.`,
    short: T`Größeres $\Delta x$, kleineres $\lambda$.`,
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
})

const WL_EDELSTAHL = single({
  id: 'wk-ek-wl-edelstahl',
  no: 224,
  level: 2,
  fact: 'ek-wl-edelstahl',
  part: 'waerme',
  title: 'Edelstahl und Eisen',
  prompt: 'Wie gut leitet Edelstahl (X5CrNi18-10) Wärme im Vergleich zu reinem Eisen?',
  correct: { id: 'r', text: 'Viel schlechter, nicht einmal ein Fünftel so gut' },
  wrong: [
    { id: 'f1', text: 'Etwa gleich gut, es besteht ja vor allem aus Eisen', misconception: 'wk-mis-ek-edelstahl-eisen', why: why(T`Dass Edelstahl vor allem aus Eisen besteht, heißt nicht, dass er Wärme wie Eisen leitet: Schon einige Prozent anderer Elemente verändern die Wärmeleitung stark. Vergleiche die Werte der Tabelle.`, T`Legierungselemente verändern die Wärmeleitung.`) },
    { id: 'f2', text: 'Besser, weil Chrom und Nickel gute Wärmeleiter sind', misconception: 'wk-mis-ek-edelstahl-eisen', why: why('Legierungselemente stören die Wärmeleitung des Eisens, auch wenn sie selbst Metalle sind. Edelstahl ist für Töpfe gerade wegen etwas anderem beliebt.', 'Legierungselemente stören die Wärmeleitung.') },
    { id: 'f3', text: 'Viel besser, etwa fünfmal so gut wie Eisen', misconception: 'wk-mis-ek-edelstahl-eisen', why: why('Edelstahl leitet Wärme nicht besser als reines Eisen: Legierungselemente wie Chrom und Nickel verbessern die Wärmeleitung nicht. Vergleiche die Werte der Tabelle.', 'Legierungselemente verbessern die Wärmeleitung nicht.') },
    { id: 'f4', text: 'Gar nicht, Edelstahl isoliert wie ein Kunststoff', misconception: 'wk-mis-ek-isolator-waerme', why: why('Edelstahl ist ein Metall und leitet Wärme weit besser als jeder Kunststoff, nur eben schlechter als reines Eisen.', 'Edelstahl ist ein Metall.') },
  ],
  hint: 'Edelstahl enthält viel Chrom und Nickel. Wie wirken Legierungselemente auf die Wärmeleitung?',
  explanation: {
    detailed: T`Edelstahl leitet Wärme mit etwa $${kw('waerme', 'edelstahl')}\,\mathrm{W/(m\,K)}$, reines Eisen mit $${kw('waerme', 'Fe')}\,\mathrm{W/(m\,K)}$: nicht einmal ein Fünftel. Chrom und Nickel stören die Wärmeleitung stark. Deshalb bekommen Töpfe aus Edelstahl oft einen Boden mit Kupfer oder Aluminium.`,
    short: 'Viel schlechter, unter einem Fünftel.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_STAHL,
})

const WL_ORDNEN_KLASSEN = order({
  id: 'wk-ek-wl-ordnen-klassen',
  no: 225,
  level: 2,
  fact: 'ek-wl-ordnen-klassen',
  part: 'waerme',
  title: 'Wärmeleiter quer durch',
  prompt: 'Ordne die Werkstoffe nach ihrer Wärmeleitfähigkeit, den besten Wärmeleiter zuerst.',
  items: [
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'keramik', text: 'Aluminiumoxid-Keramik' },
    { id: 'glas', text: 'Fensterglas' },
    { id: 'pe', text: 'Polyethylen (PE)' },
  ],
  first: 'leitet Wärme am besten',
  last: 'leitet Wärme am schlechtesten',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-waerme', why: why('Du hast genau umgekehrt geordnet. Gefragt ist der beste Wärmeleiter zuerst.', 'Der beste Wärmeleiter gehört nach oben.') },
    { kind: 'swap', before: 'keramik', after: 'eisen', misconception: 'wk-mis-ek-reihe-waerme', why: why('Keramik verträgt hohe Temperaturen, das heißt aber nicht, dass sie Wärme gut leitet. Vergleiche ihren Wert mit dem von Eisen.', 'Hitzefest heißt nicht gut leitend.') },
    { kind: 'swap', before: 'pe', after: 'glas', misconception: 'wk-mis-ek-isolator-waerme', why: why('Glas und Kunststoff leiten beide schlecht, aber nicht gleich schlecht. Vergleiche ihre Wärmeleitfähigkeiten.', 'Vergleiche Glas und Kunststoff.') },
  ],
  hint: 'Bei den Metallen hilft die Reihenfolge der elektrischen Leitfähigkeit. In Keramik, Glas und Kunststoff tragen Schwingungen der Atome die Wärme, je nach Stoff besser oder schlechter.',
  explanation: {
    detailed: T`Wärmeleitfähigkeit in $\mathrm{W/(m\,K)}$: Kupfer ($${kw('waerme', 'Cu')}$), Aluminium ($${kw('waerme', 'Al')}$), Eisen ($${kw('waerme', 'Fe')}$), Aluminiumoxid (etwa $${kw('waerme', 'al2o3')}$), Fensterglas (etwa $${kw('waerme', 'glas')}$), PE (etwa $${kw('waerme', 'pe')}$).`,
    short: 'Kupfer, Aluminium, Eisen, Keramik, Glas, PE.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_ORDNEN_KLASSEN,
})

export const EIGENSCHAFTEN_QUESTIONS_2: readonly Question[] = [
  GR_ZAHNRAD,
  GR_VERSAGEN,
  GR_STOSS,
  GR_VERFAHREN,
  GR_GELAENDER,
  GR_MECHANISCH,
  GR_ROHR,
  DI_WUERFEL,
  DI_LEICHTBAU,
  DI_ORDNEN_ALLE,
  DI_SORTIEREN,
  DI_AUSSAGEN,
  WA_LAENGE,
  WA_KELVIN,
  WA_INVAR,
  WA_ROHRE,
  WA_ALLTAG,
  EL_QUERSCHNITT,
  EL_FREILEITUNG,
  EL_WIDERSTAND,
  EL_ISOLATOR,
  WL_KALT,
  WL_WAND,
  WL_EDELSTAHL,
  WL_ORDNEN_KLASSEN,
]
