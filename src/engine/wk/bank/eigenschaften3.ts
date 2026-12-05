import type { Question } from '../../quiz/types.ts'
import {
  AUSDEHNUNG_KARTE,
  AUSDEHNUNG_KLASSEN,
  CU_AL_DENSITY,
  CU_AL_DIFFERENCE,
  CU_AL_LEITER,
  DICHTE_KARTE,
  DICHTE_METALLE,
  ELEKTRISCH_KARTE,
  ERGAENZUNG,
  FE_AL,
  GRUPPEN_KARTE,
  HEAT_FROM,
  HEAT_TO,
  KAPITEL,
  KAPITEL_3,
  LEITUNG_ISOLATOR,
  LEITUNG_METALLE,
  MECH_KARTE,
  ROOM_CELSIUS,
  ROOM_KELVIN,
  DICHTE_ORDNEN_KLEIN,
  AUSDEHNUNG_ORDNEN_KLEIN,
  T,
  WAERME_KARTE,
  WAERME_METALLE,
  WAERME_STAHL,
  kw,
  rhoElTex,
  match,
  multiAt,
  order,
  single,
  why,
} from './eigenschaftenShared.ts'

// Wissensfragen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-1), Stufe Klausurniveau: Nummern 301–325, quer durch das
// Thema (Werkstoffwahl aus mehreren Eigenschaften, Ersparnis und Leiterwechsel mit den Zahlen der Kennwerttabelle,
// Wiedemann-Franz). Aufbau und Regeln wie in eigenschaften.ts.

// ================================================================ Gruppen von Eigenschaften

const GR_DURCHGEHAERTET = single({
  id: 'wk-ek-gr-durchgehaertet',
  no: 301,
  level: 3,
  fact: 'ek-gr-durchgehaertet',
  part: 'gruppen',
  title: 'Ganz durchgehärtet',
  prompt: 'Ein Zahnrad wird nicht nur am Rand, sondern ganz durch gehärtet. Was ist der Nachteil?',
  correct: { id: 'r', text: 'Ohne zähen Kern kann es bei einem Stoß spröde brechen' },
  wrong: [
    { id: 'f1', text: 'Keiner, ein härteres Zahnrad ist in jeder Hinsicht besser', misconception: 'wk-mis-ek-zaehigkeit-haerte', why: why(T`Härter ist nicht in jeder Hinsicht besser: Härte schützt vor Verschleiß, aber nicht vor allem, was einem Zahnrad passiert. Denk an das Anfahren.`, T`Härte schützt nicht vor allem.`) },
    { id: 'f2', text: 'Es verschleißt schneller, weil die Härte nun überall gleich ist', misconception: 'wk-mis-ek-verschleiss-zaehigkeit', why: why('Gegen Verschleiß hilft Härte, und die hat der Rand weiterhin. Der Nachteil liegt bei der anderen Belastung eines Zahnrads.', 'Gegen Verschleiß hilft Härte.') },
    { id: 'f3', text: 'Keiner, Rand und Kern eines Bauteils sind ohnehin immer gleich', misconception: 'wk-mis-ek-hart-oder-zaeh' },
    { id: 'f4', text: 'Es wird insgesamt weicher, weil Härte und Zähigkeit dasselbe sind', misconception: 'wk-mis-ek-begriffe-mechanisch', why: why('Härte und Zähigkeit sind verschiedene Eigenschaften: Ein Werkstoff kann sehr hart und trotzdem spröde sein. Was fehlt dem Zahnrad, wenn auch der Kern hart ist?', 'Härte und Zähigkeit sind verschieden.') },
  ],
  hint: 'Wozu dient der zähe Kern eines Zahnrads, das beim Anfahren Stöße bekommt?',
  explanation: {
    detailed: 'Eine harte Randschicht schützt gegen Verschleiß, der zähe Kern nimmt Stöße auf. Ist das Zahnrad ganz durchgehärtet, fehlt diese Zähigkeit: Es kann bei einem harten Stoß ohne Vorwarnung spröde brechen.',
    short: 'Es kann spröde brechen.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_FAELLE = match({
  id: 'wk-ek-gr-faelle',
  no: 302,
  level: 3,
  fact: 'ek-gr-faelle',
  part: 'gruppen',
  title: 'Worauf es ankommt',
  prompt: 'Ordne jedem Bauteil die Eigenschaft zu, auf die es dort vor allem ankommt.',
  pairs: [
    { id: 'feder', left: 'Eine Feder soll nach dem Zusammendrücken ganz zurückgehen', right: 'Elastizität' },
    { id: 'seil', left: 'Ein Kranseil soll eine große Last tragen, ohne zu reißen', right: 'Festigkeit' },
    { id: 'bohrer', left: 'Ein Bohrer soll lange scharf bleiben', right: 'Härte' },
    { id: 'stoss', left: 'Ein Prallschutz soll einen Aufprall schlucken, ohne zu zerspringen', right: 'Zähigkeit' },
    { id: 'kueste', left: 'Ein Geländer an der Küste soll nicht rosten', right: 'Korrosionsbeständigkeit' },
    { id: 'naht', left: 'Bleche sollen an einer Naht fest verbunden werden', right: 'Schweißbarkeit' },
  ],
  traps: [
    { pair: 'bohrer', right: 'Zähigkeit', misconception: 'wk-mis-ek-verschleiss-zaehigkeit' },
    { pair: 'stoss', right: 'Härte', misconception: 'wk-mis-ek-zaehigkeit-haerte' },
    { pair: 'feder', right: 'Zähigkeit', misconception: 'wk-mis-ek-zaeh-elastisch' },
    { pair: 'seil', right: 'Härte', misconception: 'wk-mis-ek-haerte-festigkeit' },
  ],
  hint: 'Zurückgehen ist Elastizität, Last tragen Festigkeit, Verschleiß braucht Härte, Stöße brauchen Zähigkeit.',
  explanation: {
    detailed: 'Feder: Elastizität (ganz zurück). Kranseil: Festigkeit (höchste Spannung). Bohrer: Härte (gegen Verschleiß). Prallschutz: Zähigkeit (Energie bis zum Bruch). Geländer an der Küste: Korrosionsbeständigkeit. Bleche an einer Naht: Schweißbarkeit.',
    short: 'Elastizität, Festigkeit, Härte, Zähigkeit, Korrosion, Schweißen.',
  },
  cards: [...GRUPPEN_KARTE, ...MECH_KARTE],
  ref: KAPITEL,
})

const GR_AUSWAHL = single({
  id: 'wk-ek-gr-auswahl',
  no: 303,
  level: 3,
  fact: 'ek-gr-auswahl',
  part: 'gruppen',
  title: 'Zwei Werkstoffe zur Wahl',
  prompt: 'Für ein Bauteil kommen zwei Werkstoffe in Frage. A ist fester, B ist leichter, rostet nicht und lässt sich gut schweißen. Wie entscheidest du?',
  correct: { id: 'r', text: 'Erst prüfen, was das Bauteil alles braucht, und dann abwägen' },
  wrong: [
    { id: 'f1', text: 'Immer A, weil die Festigkeit allein entscheidet', misconception: 'wk-mis-ek-eine-eigenschaft', why: why(T`Die Festigkeit allein entscheidet nicht, ob ein Werkstoff passt. Hier hat jeder der beiden Werkstoffe Vorteile.`, T`Festigkeit ist nicht alles.`) },
    { id: 'f2', text: 'Immer B, weil es mehr gute Eigenschaften aufzählen kann', misconception: 'wk-mis-ek-eine-eigenschaft', why: why('Es kommt nicht darauf an, wie viele Vorteile ein Werkstoff hat, sondern ob er alle Anforderungen des Bauteils erfüllt. Ist B fest genug, wenn das Bauteil viel tragen muss?', 'Zählen reicht nicht.') },
    { id: 'f3', text: 'Immer A, weil der festere Werkstoff auch härter und zäher ist', misconception: 'wk-mis-ek-begriffe-mechanisch' },
    { id: 'f4', text: 'Immer B, weil der leichtere Werkstoff auch fester sein muss', misconception: 'wk-mis-ek-dichte-festigkeit' },
  ],
  hint: 'Lies noch einmal, worin A und worin B besser ist. Was braucht das Bauteil?',
  explanation: {
    detailed: 'Erst alle Eigenschaften zusammen entscheiden über die Eignung. Man prüft, was das Bauteil braucht (Last, Umgebung, Fertigung, Masse), und wählt den Werkstoff, der alles ausreichend erfüllt. Weder eine einzelne Eigenschaft noch die Zahl der Vorteile entscheidet.',
    short: 'Alle Anforderungen prüfen, dann abwägen.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_AUSSAGEN = multiAt(3)({
  id: 'wk-ek-gr-aussagen',
  no: 304,
  fact: 'ek-gr-aussagen',
  part: 'gruppen',
  title: 'Aussagen über Eigenschaften',
  prompt: 'Welche Aussagen über Eigenschaften von Werkstoffen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Die Umformbarkeit gehört zu den fertigungstechnischen Eigenschaften.',
    'Ein Bauteil kann eine harte Randschicht und einen zähen Kern haben.',
    'Auch eine bleibende Verformung ist ein Versagen.',
    'Ein sehr steifer Werkstoff kann spröde sein.',
  ],
  wrong: [
    { id: 'f1', text: 'Die Umformbarkeit ist mechanisch-technologisch, weil beim Umformen Kräfte wirken.', misconception: 'wk-mis-ek-umformen-mechanisch' },
    { id: 'f2', text: 'Ein harter Werkstoff ist immer auch zäh.', misconception: 'wk-mis-ek-zaehigkeit-haerte' },
    { id: 'f3', text: 'Festigkeit meint nur die Spannung, bei der ein Bauteil bricht.', misconception: 'wk-mis-ek-festigkeit-bruch' },
    { id: 'f4', text: 'Korrosionsbeständigkeit ist eine physikalische Eigenschaft.', misconception: 'wk-mis-ek-chemisch-physikalisch' },
    { id: 'f5', text: 'Ein sehr steifer Werkstoff ist immer auch zäh.', misconception: 'wk-mis-ek-steif-zaeh' },
  ],
  hint: 'Denke an Keramik, an ein Zahnrad und an ein verbogenes Bauteil.',
  explanation: {
    detailed: 'Umformen ist ein Fertigungsverfahren. Ein Zahnrad vereint harten Rand und zähen Kern. Versagen heißt Bruch oder bleibende Verformung. Keramik ist sehr steif und hart, aber spröde. Korrosionsbeständigkeit ist chemisch-technologisch.',
    short: 'Fertigung, Rand und Kern, Versagen, steif und spröde.',
  },
  cards: [...GRUPPEN_KARTE, ...MECH_KARTE],
  ref: KAPITEL,
})

const GR_TIEFZIEHEN = single({
  id: 'wk-ek-gr-tiefziehen',
  no: 305,
  level: 3,
  fact: 'ek-gr-tiefziehen',
  part: 'gruppen',
  title: 'Ein Blech wird tiefgezogen',
  prompt: 'Ein Blech wird bei Raumtemperatur zu einer Schale tiefgezogen. Welche Aussage stimmt?',
  correct: { id: 'r', text: 'Das Blech bleibt fest und wird bleibend verformt' },
  wrong: [
    { id: 'f1', text: 'Das Blech wird dabei geschmolzen und in die Form gedrückt', misconception: 'wk-mis-ek-umformen-schmelzen', why: why(T`Bei Raumtemperatur schmilzt kein Blech. Mit einer Schmelze arbeitet ein anderes Fertigungsverfahren, das Gießen.`, T`Bei Raumtemperatur schmilzt kein Blech.`) },
    { id: 'f2', text: 'Das Blech wird nur elastisch verformt und behält danach die Form', misconception: 'wk-mis-ek-elastisch-bleibend', why: why('Eine nur elastische Verformung würde beim Entlasten ganz zurückgehen. Die Schale behält ihre Form; welche Verformung muss das sein?', 'Elastisch ginge ganz zurück.') },
    { id: 'f3', text: 'Dabei werden so lange Späne abgetrennt, bis die Schale entsteht', misconception: 'wk-mis-ek-verfahren-verwechselt', why: why('Späne abtrennen heißt Zerspanen, etwa Drehen oder Fräsen. Beim Tiefziehen geht kein Werkstoff verloren.', 'Beim Tiefziehen entstehen keine Späne.') },
    { id: 'f4', text: 'Es kommt dabei vor allem auf eine große Härte des Blechs an', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Härte ist der Widerstand gegen das Eindringen eines Körpers. Beim Tiefziehen zählt, wie weit sich das Blech bleibend verformen lässt, ohne zu reißen.', 'Hier zählt das Verformen ohne Riss.') },
  ],
  hint: 'Tiefziehen ist ein Umformverfahren. In welchem Zustand ist der Werkstoff, und bleibt die neue Form?',
  explanation: {
    detailed: 'Tiefziehen ist Umformen: Der feste Werkstoff wird plastisch, also bleibend, in eine neue Form gebracht, ohne Schmelze und ohne Späne. Dafür braucht das Blech eine gute Umformbarkeit; es darf dabei nicht reißen.',
    short: 'Fest und bleibend verformt.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_KLAMMER = single({
  id: 'wk-ek-gr-klammer',
  no: 306,
  level: 3,
  fact: 'ek-gr-klammer',
  part: 'gruppen',
  title: 'Büroklammer biegen',
  prompt: 'Du biegst eine Büroklammer leicht, und sie federt zurück. Biegst du stärker, bleibt sie krumm. Was zeigt das?',
  correct: { id: 'r', text: 'Erst elastische, bei mehr Last zusätzlich bleibende Verformung' },
  wrong: [
    { id: 'f1', text: 'Erst bleibende, bei mehr Last dann elastische Verformung', misconception: 'wk-mis-ek-elastisch-bleibend' },
    { id: 'f2', text: 'Die Klammer ist spröde, weil sie krumm bleibt', misconception: 'wk-mis-ek-begriffe-mechanisch', why: why('Spröde heißt: Bruch ohne bleibende Verformung. Die Klammer verformt sich bleibend, ohne zu brechen; das ist das Gegenteil.', 'Spröde Teile verformen sich nicht bleibend.') },
    { id: 'f3', text: 'Die Klammer ist hart, weil sie krumm bleibt', misconception: 'wk-mis-ek-zaehigkeit-haerte', why: why('Härte ist der Widerstand gegen das Eindringen eines Körpers. Ob ein Teil nach dem Biegen krumm bleibt, sagt etwas über elastische und bleibende Verformung.', 'Härte ist etwas anderes.') },
    { id: 'f4', text: 'Die Energie beim Zurückfedern zeigt, wie zäh die Klammer ist', misconception: 'wk-mis-ek-zaeh-elastisch' },
  ],
  hint: 'Was geht beim Entlasten ganz zurück, was bleibt?',
  explanation: {
    detailed: 'Bei kleiner Last verformt sich der Draht nur elastisch und federt ganz zurück. Ab einer bestimmten Spannung (der Streckgrenze) kommt bleibende Verformung dazu: Nach dem Entlasten federt nur der elastische Teil zurück, der Rest bleibt krumm.',
    short: 'Erst elastisch, dann auch bleibend.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_ANFORDERUNG = match({
  id: 'wk-ek-gr-anforderung',
  no: 307,
  level: 3,
  fact: 'ek-gr-anforderung',
  part: 'gruppen',
  title: 'Werkstoff passend wählen',
  prompt: 'Ordne jedem Bauteil die Eigenschaft zu, die bei der Wahl seines Werkstoffs vor allem zählt.',
  pairs: [
    { id: 'griff', left: 'Griff eines Schraubendrehers für Elektriker', right: 'Leitet Strom sehr schlecht' },
    { id: 'topf', left: 'Boden eines Kochtopfs', right: 'Leitet Wärme sehr gut' },
    { id: 'messband', left: 'Messband für genaue Längen bei jedem Wetter', right: 'Dehnt sich bei Wärme kaum aus' },
    { id: 'rumpf', left: 'Rumpf eines Flugzeugs', right: 'Leicht und trotzdem fest' },
    { id: 'leitung', left: 'Hochspannungs-Freileitung', right: 'Leitet gut und ist leicht' },
    { id: 'kueste', left: 'Geländer an der Küste', right: 'Rostet in salziger Luft nicht' },
  ],
  traps: [
    {
      pair: 'topf',
      right: 'Leitet Strom sehr schlecht',
      misconception: 'wk-mis-ek-elektrisch-gegen-waerme',
      why: why('Ein Topfboden soll die Wärme der Platte schnell weitergeben. Bei Metallen gehen gute Wärmeleitung und gute elektrische Leitung zusammen.', 'Der Boden soll Wärme weitergeben.'),
    },
    { pair: 'griff', right: 'Leitet Wärme sehr gut', misconception: 'wk-mis-ek-isolator-waerme' },
    {
      pair: 'leitung',
      right: 'Leicht und trotzdem fest',
      misconception: 'wk-mis-ek-eine-eigenschaft',
      why: why('Fest muss eine Freileitung auch sein, aber ihre eigentliche Aufgabe ist das Leiten. Was muss sie dafür können, und was spart Masten?', 'Ihre Aufgabe ist das Leiten.'),
    },
  ],
  hint: 'Überlege bei jedem Bauteil, was es vor allem tun soll: schützen, leiten, Maß halten, leicht sein, der Umgebung standhalten.',
  explanation: {
    detailed: 'Griff: Isolator gegen Stromschlag. Topfboden: guter Wärmeleiter wie Kupfer oder Aluminium. Messband: kleine Wärmeausdehnung wie Invar. Flugzeugrumpf: kleine Dichte bei hoher Festigkeit. Freileitung: gute Leitfähigkeit bei kleiner Dichte wie Aluminium. Geländer an der Küste: Korrosionsbeständigkeit.',
    short: 'Je Bauteil die Eigenschaft, die seine Aufgabe braucht.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

// ================================================================ Dichte

const DI_ERSPARNIS = single({
  id: 'wk-ek-di-ersparnis',
  no: 308,
  level: 3,
  fact: 'ek-di-ersparnis',
  part: 'dichte',
  title: 'Ersparnis beim Werkstoffwechsel',
  prompt: T`Ein Bauteil aus Eisen ($${kw('dichte', 'Fe')}\,\mathrm{g/cm^3}$) wird in derselben Form aus Aluminium ($${kw('dichte', 'Al')}\,\mathrm{g/cm^3}$) gefertigt. Um wie viel Prozent sinkt seine Masse?`,
  correct: { id: 'r', text: `Um etwa ${FE_AL.saving} %` },
  wrong: [
    { id: 'f1', text: `Um etwa ${FE_AL.newBase} %`, misconception: 'wk-mis-ek-bezug-neu' },
    { id: 'f2', text: `Um etwa ${FE_AL.share} %`, misconception: 'wk-mis-ek-anteil-statt-ersparnis' },
    { id: 'f3', text: `Um etwa ${FE_AL.factor} %`, misconception: 'wk-mis-ek-faktor-aenderung', why: why('Das ist das Verhältnis der Dichten in Prozent, also ein Faktor. Gefragt ist, um wie viel die Masse kleiner wird, bezogen auf die Masse aus Eisen.', 'Das ist ein Faktor, keine Änderung.') },
    { id: 'f4', text: `Um etwa ${FE_AL.difference} %`, misconception: 'wk-mis-ek-differenz-verhaeltnis', why: why(T`Der Unterschied der Dichten in $\mathrm{g/cm^3}$ ist keine Prozentangabe. Bezieh ihn auf die Dichte des Werkstoffs, von dem du ausgehst.`, T`Ein Unterschied in $\mathrm{g/cm^3}$ ist kein Prozentwert.`) },
  ],
  hint: T`Gleiche Form heißt gleiches Volumen, also verhalten sich die Massen wie die Dichten. Die Ersparnis bezieht sich auf die alte Masse: $\frac{m_\text{alt} - m_\text{neu}}{m_\text{alt}}$.`,
  explanation: {
    detailed: T`Bei gleichem Volumen verhalten sich die Massen wie die Dichten: $\frac{m_\text{Al}}{m_\text{Fe}} = \frac{${kw('dichte', 'Al')}}{${kw('dichte', 'Fe')}} \approx ${FE_AL.share}\,\%$. Es bleiben also etwa ${FE_AL.share} %, die Masse sinkt um etwa $100\,\% - ${FE_AL.share}\,\% = ${FE_AL.saving}\,\%$.`,
    short: `Um etwa ${FE_AL.saving} %.`,
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_METALLE,
})

const DI_SCHIFF = single({
  id: 'wk-ek-di-schiff',
  no: 309,
  level: 3,
  fact: 'ek-di-schiff',
  part: 'dichte',
  title: 'Ein Schiff aus Stahl',
  prompt: 'Ein Schiff aus Stahl schwimmt, obwohl Stahl fast achtmal so dicht ist wie Wasser. Wie geht das?',
  correct: { id: 'r', text: 'Mit der Luft im Rumpf ist seine mittlere Dichte kleiner als die von Wasser' },
  wrong: [
    { id: 'f1', text: 'Ein großes Stück Stahl hat eine kleinere Dichte als ein kleines', misconception: 'wk-mis-ek-dichte-groesse' },
    { id: 'f2', text: 'Stahl ist ein Leichtmetall und deshalb leichter als Wasser', misconception: 'wk-mis-ek-leichtmetall-schwimmt', why: why(T`Stahl ist vor allem Eisen, ein Schwermetall mit fast $8\,\mathrm{g/cm^3}$. Und selbst Leichtmetalle sind dichter als Wasser. Was ist im Rumpf außer Stahl noch?`, 'Stahl ist kein Leichtmetall.') },
    { id: 'f3', text: 'Fester Stahl schwimmt, weil feste Werkstoffe vom Wasser getragen werden', misconception: 'wk-mis-ek-dichte-festigkeit', why: why('Ob etwas schwimmt, hängt nicht von der Festigkeit ab, sondern von der Dichte im Vergleich zu Wasser. Was ist im Rumpf außer Stahl noch?', 'Festigkeit entscheidet nicht über das Schwimmen.') },
    { id: 'f4', text: 'Ein großer Körper schwimmt immer, ganz gleich aus welchem Stoff', misconception: 'wk-mis-ek-dichte-groesse', why: why('Ein großer massiver Stahlblock geht unter wie ein kleiner. Entscheidend ist, wie viel Masse auf das ganze Volumen des Körpers kommt.', 'Ein massiver Stahlblock geht unter.') },
  ],
  hint: 'Ein Schiff ist kein massiver Stahlblock. Was ist alles im Volumen des Rumpfs?',
  explanation: {
    detailed: 'Ein massiver Körper schwimmt, wenn seine Dichte kleiner ist als die von Wasser. Ein Schiff ist aber hohl: Stahl und die viele Luft im Rumpf ergeben zusammen eine mittlere Dichte unter der von Wasser. Wird der Rumpf leck und läuft voll, geht das Schiff unter.',
    short: 'Die mittlere Dichte mit der Luft ist kleiner.',
  },
  cards: DICHTE_KARTE,
  ref: ERGAENZUNG,
})

const DI_KUPFER_ALU = multiAt(3)({
  id: 'wk-ek-di-kupfer-alu',
  no: 310,
  fact: 'ek-di-kupfer-alu',
  part: 'dichte',
  title: 'Kupfer und Aluminium',
  prompt: 'Ein Teil aus Kupfer und ein gleich großes Teil aus Aluminium werden verglichen. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    `Das Kupferteil ist etwa ${CU_AL_DENSITY}-mal so schwer wie das Aluminiumteil.`,
    'Das Verhältnis der Massen ist das Verhältnis der Dichten.',
    'Ein doppelt so großes Aluminiumteil hätte dieselbe Dichte.',
  ],
  wrong: [
    { id: 'f1', text: `Das Aluminiumteil ist etwa ${CU_AL_DENSITY}-mal so schwer wie das Kupferteil.`, misconception: 'wk-mis-ek-masse-kehrwert' },
    { id: 'f2', text: `Das Kupferteil ist etwa ${CU_AL_DIFFERENCE}-mal so schwer, so groß ist der Unterschied der Dichten.`, misconception: 'wk-mis-ek-differenz-verhaeltnis' },
    { id: 'f3', text: 'Das Aluminiumteil schwimmt auf Wasser, weil es ein Leichtmetall ist.', misconception: 'wk-mis-ek-leichtmetall-schwimmt' },
    { id: 'f4', text: 'Das Kupferteil ist fester, weil es dichter ist.', misconception: 'wk-mis-ek-dichte-festigkeit' },
  ],
  hint: T`$m = \rho\,V$ bei gleichem $V$. Wie verhalten sich die Massen?`,
  explanation: {
    detailed: T`Bei gleichem Volumen ist $\frac{m_\text{Cu}}{m_\text{Al}} = \frac{${kw('dichte', 'Cu')}}{${kw('dichte', 'Al')}} \approx ${CU_AL_DENSITY.replace(',', '{,}')}$: Das Kupferteil ist etwa ${CU_AL_DENSITY}-mal so schwer. Die Dichte hängt nicht von der Größe ab. Auch Aluminium ist dichter als Wasser, und mit der Festigkeit hat die Dichte nichts zu tun.`,
    short: `Kupfer etwa ${CU_AL_DENSITY}-mal so schwer.`,
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_METALLE,
})

const DI_TITAN_FLUG = single({
  id: 'wk-ek-di-titan-flug',
  no: 311,
  level: 3,
  fact: 'ek-di-titan-flug',
  part: 'dichte',
  title: 'Titan im Flugzeug',
  prompt: 'Titan ist dichter als Aluminium. Warum baut man trotzdem hoch belastete Flugzeugteile aus Titan?',
  correct: { id: 'r', text: 'Es ist sehr fest, und zählt die Festigkeit je Masse, liegt es vorn' },
  wrong: [
    { id: 'f1', text: 'Titan ist ein Schwermetall und deshalb besonders stabil', misconception: 'wk-mis-ek-titan-schwer' },
    { id: 'f2', text: 'Eine kleine Dichte bedeutet immer auch eine große Festigkeit', misconception: 'wk-mis-ek-dichte-festigkeit', why: why(T`Aus einer kleinen Dichte folgt keine große Festigkeit: Kunststoffe sind leicht und trotzdem wenig fest. Und Titan ist hier gerade der dichtere Werkstoff.`, T`Leicht heißt nicht fest.`) },
    { id: 'f3', text: 'Titan hat die kleinste Dichte aller Metalle der Tabelle', misconception: 'wk-mis-ek-reihe-dichte', why: why('Vergleiche die Dichten: Titan ist zwar ein Leichtmetall, aber andere Metalle der Tabelle sind leichter. Der Grund muss also woanders liegen.', 'Andere Metalle sind leichter.') },
    { id: 'f4', text: 'Im Flugzeug kommt es nur auf die Dichte an, sonst auf nichts', misconception: 'wk-mis-ek-eine-eigenschaft' },
  ],
  hint: 'Ein Flugzeugteil muss leicht sein und viel tragen. Was zählt dann: die Dichte allein oder Festigkeit und Dichte zusammen?',
  explanation: {
    detailed: 'Titan ist dichter als Aluminium, aber viel fester. Für ein hoch belastetes Teil zählt, wie viel Last es je Kilogramm tragen kann; da liegt Titan vorn. Erst Dichte und Festigkeit zusammen (und weitere Eigenschaften wie Korrosionsbeständigkeit) entscheiden.',
    short: 'Festigkeit je Masse.',
  },
  cards: DICHTE_KARTE,
  ref: ERGAENZUNG,
  resultFigure: DICHTE_METALLE,
})

const DI_ORDNEN_KLEIN = order({
  id: 'wk-ek-di-ordnen-klein',
  no: 312,
  level: 3,
  fact: 'ek-di-ordnen-klein',
  part: 'dichte',
  title: 'Von leicht nach schwer',
  prompt: 'Ordne die Werkstoffe nach ihrer Dichte, die kleinste zuerst.',
  items: [
    { id: 'pp', text: 'Polypropylen (PP)' },
    { id: 'pa', text: 'Polyamid (PA 6)' },
    { id: 'glas', text: 'Fensterglas' },
    { id: 'titan', text: 'Titan' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'blei', text: 'Blei' },
  ],
  first: 'kleinste Dichte',
  last: 'größte Dichte',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-dichte', why: why('Du hast mit der größten Dichte begonnen. Hier ist die kleinste zuerst gefragt.', 'Die kleinste Dichte gehört nach oben.') },
    { kind: 'swap', before: 'eisen', after: 'titan', misconception: 'wk-mis-ek-titan-schwer', why: why(T`Titan ist sehr fest, aber das sagt nichts über die Dichte. Vergleiche Titan mit der Grenze der Leichtmetalle bei $5\,\mathrm{g/cm^3}$.`, 'Festigkeit sagt nichts über die Dichte.') },
    { kind: 'swap', before: 'pa', after: 'pp', misconception: 'wk-mis-ek-kunststoff-schwimmt', why: why('Beide Kunststoffe liegen nahe bei Wasser, aber einer schwimmt und einer sinkt. Vergleiche ihre Dichten mit Wasser.', 'Einer schwimmt, einer sinkt.') },
  ],
  hint: 'Kunststoffe ungefähr bei Wasser, Glas um 2,5, Leichtmetalle unter 5, dann die Schwermetalle.',
  explanation: {
    detailed: T`In $\mathrm{g/cm^3}$: PP (etwa $${kw('dichte', 'pp')}$), PA 6 (etwa $${kw('dichte', 'pa')}$), Fensterglas (etwa $${kw('dichte', 'glas')}$), Titan ($${kw('dichte', 'Ti')}$), Eisen ($${kw('dichte', 'Fe')}$), Blei ($${kw('dichte', 'Pb')}$). PP schwimmt auf Wasser, PA nicht.`,
    short: 'PP, PA, Glas, Titan, Eisen, Blei.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_ORDNEN_KLEIN,
})

// ================================================================ Wärmeausdehnung

const WA_BOLZEN = single({
  id: 'wk-ek-wa-bolzen',
  no: 313,
  level: 3,
  fact: 'ek-wa-bolzen',
  part: 'ausdehnung',
  title: 'Stahlbolzen in Aluminium',
  prompt: 'Ein Bolzen aus Stahl sitzt stramm in einer Bohrung einer Platte aus Aluminium. Beide werden gleich stark erwärmt. Was passiert mit dem Sitz?',
  correct: { id: 'r', text: 'Die Bohrung wächst stärker als der Bolzen, der Sitz wird lockerer' },
  wrong: [
    { id: 'f1', text: 'Die Bohrung wird kleiner und klemmt den Bolzen noch fester', misconception: 'wk-mis-ek-bohrung-kleiner' },
    { id: 'f2', text: 'Der Bolzen wächst stärker, weil Stahl dichter ist, der Sitz wird fester', misconception: 'wk-mis-ek-dicht-dehnt' },
    { id: 'f3', text: 'Bohrung und Bolzen wachsen gleich, der Sitz bleibt genau gleich', misconception: 'wk-mis-ek-reihe-ausdehnung', why: why('Gleich wachsen sie nur, wenn sie aus demselben Werkstoff sind. Vergleiche die Ausdehnungskoeffizienten von Aluminium und Eisen.', 'Verschiedene Werkstoffe wachsen verschieden.') },
    { id: 'f4', text: 'Nur der Bolzen wächst, die Platte ist zu groß, um sich zu dehnen', misconception: 'wk-mis-ek-laenge-egal', why: why('Jedes Teil dehnt sich beim Erwärmen aus, ein großes sogar um mehr. Die Bohrung wächst dabei mit, als bestünde sie aus Aluminium.', 'Auch die Platte dehnt sich.') },
  ],
  hint: 'Eine Bohrung wächst beim Erwärmen so, als bestünde sie aus dem Werkstoff der Platte. Welches Metall dehnt sich stärker aus?',
  explanation: {
    detailed: T`Eine Bohrung wächst beim Erwärmen mit, als wäre sie mit dem Werkstoff der Platte gefüllt. Aluminium ($\alpha = ${kw('ausdehnung', 'Al')} \cdot 10^{-6}/\mathrm{K}$) dehnt sich etwa doppelt so stark wie Eisen ($${kw('ausdehnung', 'Fe')} \cdot 10^{-6}/\mathrm{K}$), Stahl ähnlich wie Eisen. Die Bohrung wächst also stärker als der Bolzen, der Sitz wird lockerer.`,
    short: 'Die Bohrung wächst stärker.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: ERGAENZUNG,
  resultFigure: AUSDEHNUNG_KLASSEN,
})

const WA_FUGEN = single({
  id: 'wk-ek-wa-fugen',
  no: 314,
  level: 3,
  fact: 'ek-wa-fugen',
  part: 'ausdehnung',
  title: 'Fugen in Brücken',
  prompt: 'Warum haben lange Brücken an ihren Enden Fugen, die man beim Überfahren spürt?',
  correct: { id: 'r', text: 'Damit sich die Brücke bei Wärme ausdehnen kann, ohne zu verspannen' },
  wrong: [
    { id: 'f1', text: 'Damit sich die Brücke im Winter ausdehnen kann', misconception: 'wk-mis-ek-kalt-dehnt' },
    { id: 'f2', text: 'Weil sich lange Teile nicht stärker ausdehnen als kurze, nur schneller', misconception: 'wk-mis-ek-laenge-egal' },
    { id: 'f3', text: 'Damit die Atome beim Erwärmen Platz zum Wachsen haben', misconception: 'wk-mis-ek-atome-wachsen' },
    { id: 'f4', text: 'Damit die Brücke beim Erwärmen schrumpfen kann', misconception: 'wk-mis-ek-kalt-dehnt', why: why('Beim Erwärmen wird ein Bauteil länger, nicht kürzer. Wofür braucht eine lange Brücke dann Platz?', 'Erwärmen macht länger.') },
  ],
  hint: T`Wie groß ist $\Delta l = l_0\,\alpha\,\Delta T$ bei einer Brücke von mehreren hundert Metern?`,
  explanation: {
    detailed: T`Die Verlängerung $\Delta l = l_0\,\alpha\,\Delta T$ wächst mit der Länge. Bei einer langen Brücke kommen zwischen Winter und Sommer viele Zentimeter zusammen. Ohne Fugen würde sich die Brücke verspannen, ihre Lager belasten oder sich verbiegen.`,
    short: 'Platz für die Ausdehnung.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: ERGAENZUNG,
})

const WA_AUSSAGEN = multiAt(3)({
  id: 'wk-ek-wa-aussagen',
  no: 315,
  fact: 'ek-wa-aussagen',
  part: 'ausdehnung',
  title: 'Rechnen mit der Ausdehnung',
  prompt: T`Welche Aussagen über $\Delta l = l_0\,\alpha\,\Delta T$ stimmen? Wähle alle richtigen Aussagen.`,
  correct: [
    'Ein doppelt so langer Stab verlängert sich doppelt so viel.',
    'Ein Temperaturunterschied hat in Kelvin und in Grad Celsius denselben Zahlenwert.',
    T`Beim Abkühlen ist $\Delta T$ negativ, und der Stab wird kürzer.`,
    'Ein Stab aus Aluminium verlängert sich mehr als ein gleicher aus Eisen.',
  ],
  wrong: [
    { id: 'f1', text: T`Von $${HEAT_FROM}\,^\circ\mathrm{C}$ auf $${HEAT_TO}\,^\circ\mathrm{C}$ ist $\Delta T = ${HEAT_TO - HEAT_FROM + 273}\,\mathrm{K}$.`, misconception: 'wk-mis-ek-kelvin-plus' },
    { id: 'f2', text: 'Die Verlängerung hängt nicht von der Anfangslänge ab.', misconception: 'wk-mis-ek-laenge-egal' },
    { id: 'f3', text: T`Für $\Delta T$ setzt man die Temperatur nach dem Erwärmen ein.`, misconception: 'wk-mis-ek-temperatur-statt-differenz' },
    { id: 'f4', text: T`Beim Erwärmen ist $\Delta T$ negativ.`, misconception: 'wk-mis-ek-vorzeichen' },
  ],
  hint: T`$\Delta T$ ist Endtemperatur minus Anfangstemperatur. Wie groß ist ein Schritt von einem Kelvin in Grad Celsius?`,
  explanation: {
    detailed: T`$\Delta l$ wächst mit $l_0$ und mit $\alpha$ (Aluminium vor Eisen). $\Delta T$ ist ein Unterschied: in Kelvin und Grad Celsius gleich groß, beim Erwärmen positiv, beim Abkühlen negativ. Von $${HEAT_FROM}$ auf $${HEAT_TO}\,^\circ\mathrm{C}$ ist $\Delta T = ${HEAT_TO - HEAT_FROM}\,\mathrm{K}$.`,
    short: T`$\Delta T$ ist ein Unterschied.`,
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
})

const WA_MONTAGE = single({
  id: 'wk-ek-wa-montage',
  no: 316,
  level: 3,
  fact: 'ek-wa-montage',
  part: 'ausdehnung',
  title: 'Freileitung im Sommer montieren',
  prompt: 'Eine Freileitung wird an einem heißen Sommertag zwischen zwei Masten montiert. Wie sollte man sie spannen?',
  correct: { id: 'r', text: 'Nicht zu straff, weil sie sich im Winter verkürzt' },
  wrong: [
    { id: 'f1', text: 'Ganz straff, weil sie sich im Winter noch ausdehnt', misconception: 'wk-mis-ek-kalt-dehnt', why: why(T`Kälte macht Metall nicht länger, sondern kürzer. Was geschieht dann mit einem Draht, der zwischen zwei festen Masten straff gespannt ist?`, T`Kälte macht Metall nicht länger.`) },
    { id: 'f2', text: 'Möglichst locker, weil sie im Winter am tiefsten hängt', misconception: 'wk-mis-ek-durchhang-winter' },
    { id: 'f3', text: 'Wie man will, ein Draht ändert seine Länge kaum', misconception: 'wk-mis-ek-laenge-egal', why: why(T`Bei einem Draht von einigen hundert Metern wird $\Delta l = l_0\,\alpha\,\Delta T$ zwischen Sommer und Winter deutlich spürbar.`, 'Bei langen Drähten wird Δl groß.') },
    { id: 'f4', text: 'Ganz straff, weil sie im Sommer am kürzesten ist', misconception: 'wk-mis-ek-kalt-dehnt', why: why('Im Sommer ist der Draht warm und damit am längsten, nicht am kürzesten. Was passiert, wenn es kalt wird?', 'Im Sommer ist der Draht am längsten.') },
  ],
  hint: 'Im Sommer ist der Draht am längsten. Was passiert mit ihm im Winter?',
  explanation: {
    detailed: 'Am heißen Tag ist der Draht am längsten. Im Winter wird er kürzer; war er im Sommer schon straff, zöge er im Winter stark an den Masten oder risse. Deshalb montiert man ihn im Sommer mit Durchhang.',
    short: 'Mit Durchhang, im Winter wird er kürzer.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: ERGAENZUNG,
})

const WA_ORDNEN_KLEIN = order({
  id: 'wk-ek-wa-ordnen-klein',
  no: 317,
  level: 3,
  fact: 'ek-wa-ordnen-klein',
  part: 'ausdehnung',
  title: 'Von wenig bis stark',
  prompt: 'Ordne die Werkstoffe danach, wie stark sie sich beim Erwärmen ausdehnen, den mit der kleinsten Ausdehnung zuerst.',
  items: [
    { id: 'invar', text: 'Invar' },
    { id: 'keramik', text: 'Aluminiumoxid-Keramik' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'pe', text: 'Polyethylen (PE)' },
  ],
  first: 'dehnt sich am wenigsten',
  last: 'dehnt sich am stärksten',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-ausdehnung', why: why('Du hast mit der stärksten Ausdehnung begonnen. Hier ist die kleinste zuerst gefragt.', 'Die kleinste gehört nach oben.') },
    { kind: 'swap', before: 'aluminium', after: 'kupfer', misconception: 'wk-mis-ek-dicht-dehnt', why: why('Kupfer ist viel dichter als Aluminium. Die Dichte sagt aber nichts darüber, wie stark sich ein Metall beim Erwärmen ausdehnt; vergleiche die Ausdehnungskoeffizienten.', 'Die Dichte hilft hier nicht.') },
    { kind: 'swap', before: 'eisen', after: 'keramik', misconception: 'wk-mis-ek-keramik-viel', why: why('Keramik verträgt hohe Temperaturen; daraus folgt aber keine große Ausdehnung. Vergleiche ihren Wert mit dem von Eisen.', 'Hitzefest heißt nicht stark dehnend.') },
    { kind: 'swap', before: 'pe', after: 'aluminium', misconception: 'wk-mis-ek-kunststoff-wenig', why: why('Kunststoffe dehnen sich beim Erwärmen nicht schwächer aus als Metalle. Vergleiche die Ausdehnungskoeffizienten von PE und Aluminium.', 'Vergleiche PE und Aluminium.') },
  ],
  hint: 'Invar ist für seine kleine Ausdehnung bekannt, Kunststoff für eine sehr große; Keramik liegt meist unter den Metallen.',
  explanation: {
    detailed: T`Längenausdehnungskoeffizient $\alpha$ in $10^{-6}/\mathrm{K}$: Invar (etwa $${kw('ausdehnung', 'invar')}$), Aluminiumoxid (etwa $${kw('ausdehnung', 'al2o3')}$), Eisen ($${kw('ausdehnung', 'Fe')}$), Kupfer ($${kw('ausdehnung', 'Cu')}$), Aluminium ($${kw('ausdehnung', 'Al')}$), PE (etwa $${kw('ausdehnung', 'pe')}$).`,
    short: 'Invar, Keramik, Eisen, Kupfer, Aluminium, PE.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
  resultFigure: AUSDEHNUNG_ORDNEN_KLEIN,
})

// ================================================================ Elektrische Leitfähigkeit

const EL_LEITER = single({
  id: 'wk-ek-el-leiter',
  no: 318,
  level: 3,
  fact: 'ek-el-leiter',
  part: 'elektrisch',
  title: 'Querschnitt beim Leiterwechsel',
  prompt: T`Eine Kupferleitung ($\rho_\text{el} = ${rhoElTex('Cu')}\,\Omega\,\mathrm{mm^2/m}$) soll durch eine Aluminiumleitung ($\rho_\text{el} = ${rhoElTex('Al')}\,\Omega\,\mathrm{mm^2/m}$) gleicher Länge mit gleichem Widerstand ersetzt werden. Wie groß muss ihr Querschnitt sein?`,
  correct: { id: 'r', text: `Etwa ${CU_AL_LEITER.area}-mal so groß wie bei Kupfer` },
  wrong: [
    { id: 'f1', text: `Etwa ${CU_AL_LEITER.areaInverse}-mal so groß wie bei Kupfer`, misconception: 'wk-mis-ek-al-weniger-querschnitt' },
    { id: 'f2', text: `Etwa ${CU_AL_LEITER.densityRatio}-mal so groß wie bei Kupfer`, misconception: 'wk-mis-ek-rho-verwechselt', why: why(T`Das ist das Verhältnis der Dichten. Für den Widerstand zählt aber der spezifische Widerstand $\rho_\text{el}$ in $R = \rho_\text{el}\,\frac{l}{A}$.`, T`Es zählt $\rho_\text{el}$, nicht die Dichte.`) },
    { id: 'f3', text: `Um ${CU_AL_LEITER.areaPlusPercent} % größer als bei Kupfer`, misconception: 'wk-mis-ek-faktor-aenderung' },
    { id: 'f4', text: 'Genauso groß wie bei Kupfer', misconception: 'wk-mis-ek-reihe-leitfaehigkeit', why: why(T`Gleich groß reicht nur bei gleichem spezifischem Widerstand. Aluminium hat einen größeren; was muss dann in $R = \rho_\text{el}\,\frac{l}{A}$ ausgleichen?`, 'Aluminium leitet schlechter.') },
  ],
  hint: T`$R = \rho_\text{el}\,\frac{l}{A}$ soll gleich bleiben, $l$ auch. Dann muss $\frac{\rho_\text{el}}{A}$ gleich bleiben.`,
  explanation: {
    detailed: T`Gleicher Widerstand bei gleicher Länge heißt: $\frac{\rho_\text{Al}}{A_\text{Al}} = \frac{\rho_\text{Cu}}{A_\text{Cu}}$, also $\frac{A_\text{Al}}{A_\text{Cu}} = \frac{${rhoElTex('Al')}}{${rhoElTex('Cu')}} \approx ${CU_AL_LEITER.area.replace(',', '{,}')}$. Der Querschnitt muss etwa ${CU_AL_LEITER.area}-mal so groß sein, also um etwa ${CU_AL_LEITER.areaPercent} % größer.`,
    short: `Etwa ${CU_AL_LEITER.area}-mal so groß.`,
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_METALLE,
})

const EL_MASSE = single({
  id: 'wk-ek-el-masse',
  no: 319,
  level: 3,
  fact: 'ek-el-masse',
  part: 'elektrisch',
  title: 'Masse beim Leiterwechsel',
  prompt: T`Eine Kupferleitung wird durch eine Aluminiumleitung gleicher Länge mit gleichem Widerstand ersetzt; dafür braucht sie etwa den $${CU_AL_LEITER.area.replace(',', '{,}')}$-fachen Querschnitt. Kupfer hat $${kw('dichte', 'Cu')}\,\mathrm{g/cm^3}$, Aluminium $${kw('dichte', 'Al')}\,\mathrm{g/cm^3}$. Um wie viel Prozent ist die Aluminiumleitung leichter?`,
  correct: { id: 'r', text: `Um etwa ${CU_AL_LEITER.massSaving} %` },
  wrong: [
    { id: 'f1', text: `Um etwa ${CU_AL_LEITER.massShare} %`, misconception: 'wk-mis-ek-anteil-statt-ersparnis' },
    { id: 'f2', text: `Um etwa ${CU_AL_LEITER.massOnlyDensity} %`, misconception: 'wk-mis-ek-querschnitt-vergessen' },
    { id: 'f3', text: `Um etwa ${CU_AL_LEITER.massNewBase} %`, misconception: 'wk-mis-ek-bezug-neu' },
    { id: 'f4', text: `Sie ist um etwa ${CU_AL_LEITER.areaPercent} % schwerer`, misconception: 'wk-mis-ek-rho-verwechselt', why: why('Das wäre nur das Verhältnis der Querschnitte. Die Masse ist Dichte mal Volumen; die viel kleinere Dichte von Aluminium fehlt in der Rechnung.', 'Die Dichte fehlt.') },
  ],
  hint: T`Masse ist Dichte mal Volumen, das Volumen Querschnitt mal Länge: $\frac{m_\text{Al}}{m_\text{Cu}} = \frac{A_\text{Al}}{A_\text{Cu}} \cdot \frac{\rho_\text{Al}}{\rho_\text{Cu}}$.`,
  explanation: {
    detailed: T`$\frac{m_\text{Al}}{m_\text{Cu}} = ${CU_AL_LEITER.area.replace(',', '{,}')} \cdot \frac{${kw('dichte', 'Al')}}{${kw('dichte', 'Cu')}} \approx ${CU_AL_LEITER.massShare}\,\%$. Die Aluminiumleitung wiegt also etwa ${CU_AL_LEITER.massShare} % der Kupferleitung und ist um etwa ${CU_AL_LEITER.massSaving} % leichter, knapp halb so schwer.`,
    short: `Um etwa ${CU_AL_LEITER.massSaving} % leichter.`,
  },
  cards: [...ELEKTRISCH_KARTE, ...DICHTE_KARTE],
  ref: KAPITEL,
  resultFigure: DICHTE_METALLE,
})

const EL_EINHEIT = multiAt(3)({
  id: 'wk-ek-el-einheit',
  no: 320,
  fact: 'ek-el-einheit',
  part: 'elektrisch',
  title: 'Spezifischer Widerstand',
  prompt: 'Welche Aussagen über den spezifischen Widerstand stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    T`$1\,\Omega\,\mathrm{mm^2/m}$ ist dasselbe wie $10^{-6}\,\Omega\,\mathrm{m}$.`,
    'Die elektrische Leitfähigkeit ist der Kehrwert des spezifischen Widerstands.',
    'Kupfer hat einen kleineren spezifischen Widerstand als Aluminium.',
    'Der spezifische Widerstand ist eine Eigenschaft des Werkstoffs, nicht des Drahts.',
  ],
  wrong: [
    { id: 'f1', text: T`$1\,\Omega\,\mathrm{mm^2/m}$ ist dasselbe wie $10^{-3}\,\Omega\,\mathrm{m}$.`, misconception: 'wk-mis-ek-mm2-umrechnen' },
    { id: 'f2', text: 'Eisen leitet besser als Kupfer, weil sein spezifischer Widerstand größer ist.', misconception: 'wk-mis-ek-widerstand-leitet' },
    { id: 'f3', text: 'Ein längerer Draht hat einen größeren spezifischen Widerstand.', misconception: 'wk-mis-ek-lang-widerstand', why: why(T`Die Länge steckt in $R = \rho_\text{el}\,\frac{l}{A}$, nicht in $\rho_\text{el}$. Der spezifische Widerstand gehört zum Werkstoff, egal wie lang der Draht ist.`, T`Die Länge steckt in $R$, nicht in $\rho_\text{el}$.`) },
    { id: 'f4', text: T`$\rho_\text{el}$ und die Dichte $\rho$ sind dieselbe Größe.`, misconception: 'wk-mis-ek-rho-verwechselt' },
  ],
  hint: T`Ein Meter hat $1000$ Millimeter. Wie viele Quadratmillimeter hat ein Quadratmeter?`,
  explanation: {
    detailed: T`$1\,\mathrm{mm^2} = 10^{-6}\,\mathrm{m^2}$, also $1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}$. Die Leitfähigkeit ist $\kappa = 1/\rho_\text{el}$; Kupfer hat den kleineren spezifischen Widerstand und leitet besser. $\rho_\text{el}$ gehört zum Werkstoff; Länge und Querschnitt des Drahts stecken erst in $R$.`,
    short: T`$1\,\Omega\,\mathrm{mm^2/m} = 10^{-6}\,\Omega\,\mathrm{m}$.`,
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
})

const EL_WARUM = single({
  id: 'wk-ek-el-warum',
  no: 321,
  level: 3,
  fact: 'ek-el-warum',
  part: 'elektrisch',
  title: 'Warum Metalle leiten',
  prompt: 'Warum leiten Metalle Strom gut, Keramik und Kunststoff dagegen kaum?',
  correct: { id: 'r', text: 'Nur Metalle haben viele freie Elektronen, die wandern können' },
  wrong: [
    { id: 'f1', text: 'Metalle sind dichter, und dichte Stoffe leiten grundsätzlich besser', misconception: 'wk-mis-ek-schwer-leitet', why: why(T`Die Dichte sagt nichts darüber, wie gut ein Stoff Strom leitet: Aluminium ist leicht und leitet trotzdem sehr gut. Was trägt den Strom in einem Metall?`, T`Die Dichte sagt nichts über die Leitfähigkeit.`) },
    { id: 'f2', text: 'In Metallen wandern die Atomrümpfe durch das Gitter', misconception: 'wk-mis-ek-atomruempfe-wandern', why: why(T`Die Atomrümpfe sitzen fest im Gitter, sie wandern beim Stromfluss nicht. Welche Teilchen sind im Metall an keinen Platz gebunden?`, T`Die Atomrümpfe bleiben an ihrem Platz.`) },
    { id: 'f3', text: 'Keramik und Kunststoff leiten auch gut, nur etwas schlechter', misconception: 'wk-mis-ek-isolator-etwas' },
    { id: 'f4', text: 'Kunststoff leitet Wärme gut und deshalb Strom schlecht', misconception: 'wk-mis-ek-elektrisch-gegen-waerme', why: why(T`Kunststoff leitet Wärme nicht gut, sondern schlecht: Die Aussage stimmt schon im ersten Teil nicht. Überlege, was in Metallen den Strom trägt.`, T`Kunststoff leitet Wärme schlecht.`) },
  ],
  hint: 'Strom ist bewegte Ladung. Welche Werkstoffe haben bewegliche Ladungsträger?',
  explanation: {
    detailed: 'In Metallen geben die Atome Elektronen ab, die sich frei zwischen den festen Atomrümpfen bewegen. Diese freien Elektronen tragen den Strom. In Keramik und Kunststoff sind die Elektronen fest gebunden; darum leiten sie um viele Zehnerpotenzen schlechter.',
    short: 'Freie Elektronen.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL_3,
  resultFigure: LEITUNG_ISOLATOR,
})

// ================================================================ Wärmeleitfähigkeit

const WL_WF_WERKSTOFFE = single({
  id: 'wk-ek-wl-wf-werkstoffe',
  no: 322,
  level: 3,
  fact: 'ek-wl-wf-werkstoffe',
  part: 'waerme',
  title: 'Wann Wiedemann-Franz gilt',
  prompt: T`Für welche Werkstoffe darfst du die Wärmeleitfähigkeit mit $\lambda = L\,\kappa\,T$ aus der elektrischen Leitfähigkeit abschätzen?`,
  correct: { id: 'r', text: 'Nur für gut leitende reine Metalle wie Kupfer oder Aluminium' },
  wrong: [
    { id: 'f1', text: 'Für alle Werkstoffe, auch für Keramik und Kunststoff', misconception: 'wk-mis-ek-wf-alle', why: why(T`Die Formel gilt nicht für alle Werkstoffe: Sie setzt voraus, dass dieselben Teilchen Strom und Wärme tragen. Prüfe, ob das in Keramik und Kunststoff so ist.`, T`Die Formel braucht dieselben Träger für Strom und Wärme.`) },
    { id: 'f2', text: 'Nur für Isolatoren, weil sie Wärme besonders gut leiten', misconception: 'wk-mis-ek-isolator-waerme' },
    { id: 'f3', text: 'Für Kunststoffe, weil sie Strom und Wärme gleich schlecht leiten', misconception: 'wk-mis-ek-wf-alle', why: why('In Kunststoffen gibt es kaum freie Elektronen; Wärme wandert dort über Schwingungen der Teilchen. Die Formel beruht aber gerade auf den freien Elektronen.', 'Die Formel beruht auf freien Elektronen.') },
    { id: 'f4', text: 'Für alle Stoffe, die hohe Temperaturen aushalten, auch Keramik', misconception: 'wk-mis-ek-wf-alle', why: why('Hitzefest zu sein, hat mit der Formel nichts zu tun. Sie beruht darauf, dass dieselben freien Elektronen Strom und Wärme tragen.', 'Hitzefest ist hier kein Grund.') },
  ],
  hint: 'Die Formel beruht darauf, dass dieselben Teilchen Strom und Wärme tragen. Welche Werkstoffe haben solche Teilchen?',
  explanation: {
    detailed: 'Wiedemann-Franz gilt, weil in Metallen dieselben freien Elektronen Strom und den größten Teil der Wärme tragen. Gut trifft die Abschätzung bei gut leitenden reinen Metallen wie Kupfer, Aluminium, Silber oder Gold. In Keramik und Kunststoff gibt es kaum freie Elektronen; dort gilt die Formel nicht.',
    short: 'Nur für gut leitende reine Metalle.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_METALLE,
})

const WL_WF_KELVIN = single({
  id: 'wk-ek-wl-wf-kelvin',
  no: 323,
  level: 3,
  fact: 'ek-wl-wf-kelvin',
  part: 'waerme',
  title: 'Welche Temperatur einsetzen?',
  prompt: T`Ein Kupferdraht ist $${ROOM_CELSIUS}\,^\circ\mathrm{C}$ warm. Was setzt du in $\lambda = L\,\kappa\,T$ für $T$ ein?`,
  correct: { id: 'r', text: T`Die absolute Temperatur, etwa $${ROOM_KELVIN}\,\mathrm{K}$` },
  wrong: [
    { id: 'f1', text: T`Die Temperatur in Grad Celsius, also $${ROOM_CELSIUS}$`, misconception: 'wk-mis-ek-wf-celsius', why: why(T`In der Formel steht die Temperatur selbst. Mit Grad Celsius hinge das Ergebnis davon ab, wo man den Nullpunkt der Skala hingelegt hat: Bei $0\,^\circ\mathrm{C}$ käme $\lambda = 0$ heraus.`, T`Grad Celsius hat einen willkürlichen Nullpunkt.`) },
    { id: 'f2', text: 'Den Unterschied zur Raumtemperatur in Kelvin', misconception: 'wk-mis-ek-wf-differenz', why: why(T`In dieser Formel steht kein Unterschied, sondern die Temperatur selbst. Ein Unterschied zur Raumtemperatur wäre hier $0\,\mathrm{K}$, und der Draht hätte dann keine Wärmeleitfähigkeit.`, T`Hier steht die Temperatur selbst, kein Unterschied.`) },
    { id: 'f3', text: T`Die Temperatur in Kelvin, etwa $${273 - ROOM_CELSIUS}\,\mathrm{K}$`, misconception: 'wk-mis-ek-kelvin-minus', why: why(T`Beim Umrechnen von Grad Celsius in Kelvin kommt $273{,}15$ dazu: $T = \vartheta + 273{,}15$.`, 'Beim Umrechnen kommt 273,15 dazu.') },
    { id: 'f4', text: 'Die Temperatur in Grad Celsius, denn Kelvin braucht man nur für Unterschiede', misconception: 'wk-mis-ek-wf-celsius', why: why(T`Kelvin ist nicht nur für Unterschiede da. In dieser Formel steht die Temperatur selbst, und mit Grad Celsius käme bei $0\,^\circ\mathrm{C}$ eine Wärmeleitfähigkeit von $0$ heraus.`, T`Kelvin gilt nicht nur für Unterschiede.`) },
  ],
  hint: T`In dieser Formel steht die Temperatur selbst, nicht ein Unterschied. Was käme mit Grad Celsius bei $0\,^\circ\mathrm{C}$ heraus?`,
  explanation: {
    detailed: T`In $\lambda = L\,\kappa\,T$ steht die absolute Temperatur in Kelvin: $T = ${ROOM_CELSIUS} + 273{,}15 \approx ${ROOM_KELVIN}\,\mathrm{K}$. Mit Grad Celsius käme bei $0\,^\circ\mathrm{C}$ eine Wärmeleitfähigkeit von $0$ heraus, was nicht sein kann.`,
    short: T`$T \approx ${ROOM_KELVIN}\,\mathrm{K}$.`,
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
})

const WL_DOPPELT = single({
  id: 'wk-ek-wl-doppelt',
  no: 324,
  level: 3,
  fact: 'ek-wl-doppelt',
  part: 'waerme',
  title: 'Doppelt so dicke Wand',
  prompt: T`Eine Wand wird bei sonst gleichen Bedingungen doppelt so dick gebaut. Was passiert nach $Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t$ mit der Wärme, die hindurchgeht?`,
  correct: { id: 'r', text: 'Sie halbiert sich' },
  wrong: [
    { id: 'f1', text: 'Sie verdoppelt sich', misconception: 'wk-mis-ek-dicke-wand', why: why(T`Mehr Dicke heißt nicht mehr Wärme: Die Wärme muss durch die ganze Wand hindurch. Prüfe, wo $\Delta x$ in der Formel steht.`, T`Eine dickere Wand lässt nicht mehr Wärme durch.`) },
    { id: 'f2', text: 'Sie bleibt gleich, es zählt nur der Stoff', misconception: 'wk-mis-ek-dicke-wand', why: why(T`Der Stoff zählt über $\lambda$, aber auch die Dicke $\Delta x$ steht in der Formel.`, T`Auch $\Delta x$ steht in der Formel.`) },
    { id: 'f3', text: 'Sie sinkt auf ein Viertel', misconception: 'wk-mis-ek-dicke-wand', why: why(T`Die Dicke $\Delta x$ steht einfach im Nenner, nicht im Quadrat.`, T`$\Delta x$ steht nicht im Quadrat.`) },
    { id: 'f4', text: 'Sie halbiert sich nur, wenn innen auch halb so warm ist', misconception: 'wk-mis-ek-temperatur-statt-differenz', why: why(T`Die Temperaturen bleiben laut Aufgabe gleich, also auch $\Delta T$. Es ändert sich nur $\Delta x$.`, T`Nur $\Delta x$ ändert sich.`) },
  ],
  hint: T`Wo steht die Dicke $\Delta x$ in der Formel?`,
  explanation: {
    detailed: T`Die Dicke $\Delta x$ steht im Nenner: doppelte Dicke, halbe Wärme, wenn $\lambda$, $A$, $\Delta T$ und $t$ gleich bleiben.`,
    short: 'Sie halbiert sich.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
})

const WL_AUSSAGEN = multiAt(3)({
  id: 'wk-ek-wl-aussagen',
  no: 325,
  fact: 'ek-wl-aussagen',
  part: 'waerme',
  title: 'Aussagen zur Wärmeleitung',
  prompt: 'Welche Aussagen zur Wärmeleitung stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Ein Eiswürfel schmilzt auf Aluminium schneller als auf Holz.',
    'Edelstahl leitet Wärme viel schlechter als reines Eisen.',
    'Für den Wärmestrom durch eine Wand zählt der Temperaturunterschied.',
    'Kupfer leitet Wärme mehr als zwanzigmal so gut wie Edelstahl.',
  ],
  wrong: [
    { id: 'f1', text: 'Metall fühlt sich kalt an, weil es kälter ist als Holz daneben.', misconception: 'wk-mis-ek-metall-kaelter' },
    { id: 'f2', text: 'Wiedemann-Franz gilt für alle Werkstoffe.', misconception: 'wk-mis-ek-wf-alle' },
    { id: 'f3', text: T`In $\lambda = L\,\kappa\,T$ setzt man die Temperatur in Grad Celsius ein.`, misconception: 'wk-mis-ek-wf-celsius' },
    { id: 'f4', text: 'Kunststoff leitet Wärme besser als Metall.', misconception: 'wk-mis-ek-isolator-waerme' },
  ],
  hint: 'Denke an Legierungen, an die Temperatur in Formeln und daran, was die Hand eigentlich spürt.',
  explanation: {
    detailed: T`Aluminium liefert die Wärme schneller nach als Holz. Edelstahl leitet mit etwa $${kw('waerme', 'edelstahl')}\,\mathrm{W/(m\,K)}$ viel schlechter als Eisen ($${kw('waerme', 'Fe')}$) und Kupfer ($${kw('waerme', 'Cu')}$). Durch eine Wand fließt Wärme wegen des Temperaturunterschieds. Wiedemann-Franz gilt nur für Metalle, mit der Temperatur in Kelvin.`,
    short: 'Metalle leiten gut, Legierungen schlechter, Kunststoff kaum.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_STAHL,
})

export const EIGENSCHAFTEN_QUESTIONS_3: readonly Question[] = [
  GR_DURCHGEHAERTET,
  GR_FAELLE,
  GR_AUSWAHL,
  GR_AUSSAGEN,
  GR_TIEFZIEHEN,
  GR_KLAMMER,
  GR_ANFORDERUNG,
  DI_ERSPARNIS,
  DI_SCHIFF,
  DI_KUPFER_ALU,
  DI_TITAN_FLUG,
  DI_ORDNEN_KLEIN,
  WA_BOLZEN,
  WA_FUGEN,
  WA_AUSSAGEN,
  WA_MONTAGE,
  WA_ORDNEN_KLEIN,
  EL_LEITER,
  EL_MASSE,
  EL_EINHEIT,
  EL_WARUM,
  WL_WF_WERKSTOFFE,
  WL_WF_KELVIN,
  WL_DOPPELT,
  WL_AUSSAGEN,
]
