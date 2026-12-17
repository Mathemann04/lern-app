import type { QuestionBank } from '../../quiz/types.ts'
import { EIGENSCHAFTEN_QUESTIONS_2 } from './eigenschaften2.ts'
import { EIGENSCHAFTEN_QUESTIONS_3 } from './eigenschaften3.ts'
import {
  AUSDEHNUNG_KARTE,
  AUSDEHNUNG_KUNSTSTOFF,
  AUSDEHNUNG_METALLE,
  DICHTE_KARTE,
  DICHTE_KLASSEN,
  DICHTE_METALLE,
  DICHTE_WASSER,
  ELEKTRISCH_KARTE,
  GRUPPEN_KARTE,
  KAPITEL,
  KAPITEL_3,
  LEITUNG_ISOLATOR,
  LEITUNG_METALLE,
  MECH_KARTE,
  T,
  WAERME_KARTE,
  WAERME_KLASSEN,
  WAERME_METALLE,
  WAERME_STAHL,
  kw,
  match,
  multiAt,
  order,
  single,
  why,
} from './eigenschaftenShared.ts'

// Wissensfragen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-1), Stufe Grundlagen; Vertiefung und Klausurniveau in
// eigenschaften2.ts und eigenschaften3.ts. Nummern Stufe · 100 + n, nie neu vergeben, gelöschte kommen in retired. Unterthemen:
// gruppen (vier Gruppen von Eigenschaften), dichte, ausdehnung, elektrisch, waerme. In eigenen Worten nach docs/WERKSTOFFKUNDE.md,
// Kapitel 2 Teil 1; Regeln in docs/REGELN-WERKSTOFFKUNDE.md (Titan gegen Keramik nie bei der Wärmeleitung, §5). Zahlen aus der
// Kennwerttabelle über eigenschaftenShared.ts. Wo der allgemeine Text eines Denkfehlers die Antwort verriete, hat die falsche
// Antwort eine eigene Erklärung.

// ================================================================ Gruppen von Eigenschaften

const GR_ZUORDNEN = match({
  id: 'wk-ek-gr-zuordnen',
  no: 101,
  level: 1,
  fact: 'ek-gr-zuordnen',
  part: 'gruppen',
  title: 'Eigenschaften in Gruppen',
  prompt: 'Ordne jede Eigenschaft ihrer Gruppe zu.',
  pairs: [
    { id: 'giessen', left: 'Gießbarkeit', right: 'Fertigungstechnisch' },
    { id: 'zerspanen', left: 'Zerspanbarkeit', right: 'Fertigungstechnisch' },
    { id: 'umformen', left: 'Umformbarkeit', right: 'Fertigungstechnisch' },
    { id: 'korrosion', left: 'Korrosionsbeständigkeit', right: 'Chemisch-technologisch' },
    { id: 'oxidation', left: 'Oxidationsbeständigkeit', right: 'Chemisch-technologisch' },
    { id: 'festigkeit', left: 'Festigkeit', right: 'Mechanisch-technologisch' },
    { id: 'haerte', left: 'Härte', right: 'Mechanisch-technologisch' },
    { id: 'dichte', left: 'Dichte', right: 'Physikalisch' },
    { id: 'waerme', left: 'Wärmeleitfähigkeit', right: 'Physikalisch' },
  ],
  traps: [
    { pair: 'umformen', right: 'Mechanisch-technologisch', misconception: 'wk-mis-ek-umformen-mechanisch' },
    { pair: 'korrosion', right: 'Physikalisch', misconception: 'wk-mis-ek-chemisch-physikalisch' },
    { pair: 'dichte', right: 'Mechanisch-technologisch', misconception: 'wk-mis-ek-physikalisch-mechanisch' },
    {
      pair: 'haerte',
      right: 'Physikalisch',
      misconception: 'wk-mis-ek-gruppe-verwechselt',
      why: why('Härte zeigt sich erst, wenn ein anderer Körper in den Werkstoff gedrückt wird, also unter äußerer Last. Physikalische Eigenschaften misst man ohne Last.', 'Härte zeigt sich nur unter Last.'),
    },
  ],
  hint: 'Jede Gruppe hat ihre Leitfrage: Eignung für ein Fertigungsverfahren? Verhalten unter Einfluss der Umgebung? Verhalten unter äußerer Last? Messbare Stoffgröße?',
  explanation: {
    detailed: 'Fertigungstechnisch: Gießen, Zerspanen, Umformen, Schweißen. Chemisch-technologisch: Beständigkeit gegen Korrosion und Oxidation. Mechanisch-technologisch: Festigkeit, Härte, Elastizität, Zähigkeit. Physikalisch: Dichte, Wärmeausdehnung, elektrische und Wärmeleitfähigkeit.',
    short: 'Fertigung, Umgebung, Last, Stoffgröße.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_UMFORMEN = single({
  id: 'wk-ek-gr-umformen',
  no: 102,
  level: 1,
  fact: 'ek-gr-umformen',
  part: 'gruppen',
  title: 'Was die Umformbarkeit sagt',
  prompt: 'Welche Frage beantwortet die Umformbarkeit eines Werkstoffs?',
  correct: { id: 'r', text: 'Ob er sich für ein bestimmtes Fertigungsverfahren eignet' },
  wrong: [
    { id: 'f1', text: 'Wie er sich unter einer äußeren Last im späteren Einsatz verhält', misconception: 'wk-mis-ek-umformen-mechanisch', why: why(T`Beim Umformen wirken zwar Kräfte, aber die Umformbarkeit beschreibt nicht das fertige Bauteil im Einsatz. Überlege, wann im Leben eines Bauteils umgeformt wird.`, T`Nicht der spätere Einsatz ist gemeint.`) },
    { id: 'f2', text: 'Wie er sich unter dem Einfluss der Umgebung verhält', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Das Verhalten unter Einfluss der Umgebung, etwa Rosten, gehört zu den chemisch-technologischen Eigenschaften. Beim Umformen geht es um die Herstellung des Teils.', 'Umgebung heißt chemisch-technologisch.') },
    { id: 'f3', text: 'Welche messbare Stoffgröße er ganz ohne Last hat', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Messbare Stoffgrößen wie Dichte oder Wärmeausdehnung sind physikalische Eigenschaften. Beim Umformen geht es um die Herstellung des Teils.', 'Stoffgrößen sind physikalisch.') },
    { id: 'f4', text: 'Ob er sich schmelzen und in eine Form gießen lässt', misconception: 'wk-mis-ek-umformen-schmelzen' },
  ],
  hint: 'Umformen ist ein Weg, ein Bauteil herzustellen, etwa durch Walzen oder Tiefziehen.',
  explanation: {
    detailed: 'Die Umformbarkeit sagt, ob sich ein Werkstoff plastisch in eine neue Form bringen lässt, etwa durch Walzen oder Tiefziehen. Damit gehört sie wie Gießbarkeit, Zerspanbarkeit und Schweißbarkeit zu den fertigungstechnischen Eigenschaften, auch wenn dabei Kräfte wirken.',
    short: 'Eignung für ein Fertigungsverfahren.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_HAERTE = single({
  id: 'wk-ek-gr-haerte',
  no: 103,
  level: 1,
  fact: 'ek-gr-haerte',
  part: 'gruppen',
  title: 'Was Härte heißt',
  prompt: 'Was beschreibt die Härte eines Werkstoffs?',
  correct: { id: 'r', text: 'Wie gut er einem eindringenden härteren Körper widersteht' },
  wrong: [
    { id: 'f1', text: 'Die höchste Spannung, die er erträgt, bevor er bricht oder bleibend verformt wird', misconception: 'wk-mis-ek-haerte-festigkeit', why: why('Die höchste Spannung vor dem Versagen ist die Festigkeit. Härte und Festigkeit hängen oft zusammen, sind aber verschiedene Eigenschaften und werden verschieden gemessen.', 'Das ist die Festigkeit.') },
    { id: 'f2', text: 'Wie viel Energie er bis zum Bruch durch bleibende Verformung aufnimmt', misconception: 'wk-mis-ek-zaehigkeit-haerte', why: why('Die Energie bis zum Bruch ist die Zähigkeit. Ein sehr harter Werkstoff kann trotzdem spröde sein.', 'Das ist die Zähigkeit.') },
    { id: 'f3', text: 'Ob seine Verformung beim Entlasten ganz zurückgeht', misconception: 'wk-mis-ek-begriffe-mechanisch', why: why('Ob die Verformung beim Entlasten zurückgeht, beschreibt die Elastizität. Härte ist eine andere mechanisch-technologische Eigenschaft.', 'Das ist die Elastizität.') },
    { id: 'f4', text: 'Wie viel Masse in einem Kubikzentimeter steckt', misconception: 'wk-mis-ek-physikalisch-mechanisch', why: why('Masse je Volumen ist die Dichte, eine physikalische Eigenschaft. Ein dichter Werkstoff ist nicht unbedingt hart.', 'Das ist die Dichte.') },
  ],
  hint: 'Denke an eine Prüfung, bei der eine Spitze oder Kugel in die Oberfläche gedrückt wird.',
  explanation: {
    detailed: 'Härte ist der Widerstand gegen das Eindringen eines härteren Körpers. Sie ist vor allem gegen Verschleiß wichtig. Festigkeit (höchste Spannung vor dem Versagen), Elastizität und Zähigkeit sind eigene Eigenschaften.',
    short: 'Widerstand gegen Eindringen.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_ZAEHIGKEIT = single({
  id: 'wk-ek-gr-zaehigkeit',
  no: 104,
  level: 1,
  fact: 'ek-gr-zaehigkeit',
  part: 'gruppen',
  title: 'Was Zähigkeit heißt',
  prompt: 'Was beschreibt die Zähigkeit eines Werkstoffs?',
  correct: { id: 'r', text: 'Wie viel Energie er bis zum Bruch durch bleibende Verformung aufnimmt' },
  wrong: [
    { id: 'f1', text: 'Wie gut er dem Eindringen eines härteren Körpers widersteht', misconception: 'wk-mis-ek-zaehigkeit-haerte', why: why('Der Widerstand gegen das Eindringen ist die Härte. Ein sehr harter Werkstoff kann spröde sein und ohne Vorwarnung brechen.', 'Das ist die Härte.') },
    { id: 'f2', text: 'Wie viel Energie er elastisch aufnimmt und beim Entlasten zurückgibt', misconception: 'wk-mis-ek-zaeh-elastisch', why: why('Elastisch aufgenommene Energie kommt beim Entlasten zurück, wie bei einer Feder. Gefragt ist die Energie, die bis zum Bruch im Werkstoff bleibt.', 'Elastische Energie kommt zurück.') },
    { id: 'f3', text: 'Wie steif er ist, also wie wenig er sich unter Last elastisch verformt', misconception: 'wk-mis-ek-steif-zaeh', why: why('Wie wenig sich ein Werkstoff elastisch verformt, sagt der E-Modul, also die Steifigkeit. Keramik ist sehr steif und trotzdem spröde.', 'Das ist die Steifigkeit.') },
    { id: 'f4', text: 'Die höchste Spannung, die er vor dem Versagen erträgt', misconception: 'wk-mis-ek-begriffe-mechanisch', why: why('Die höchste Spannung vor dem Versagen ist die Festigkeit. Ein fester Werkstoff muss nicht viel Energie aufnehmen können.', 'Das ist die Festigkeit.') },
  ],
  hint: 'Ein zäher Werkstoff verformt sich vor dem Bruch deutlich, ein spröder bricht plötzlich.',
  explanation: {
    detailed: 'Zähigkeit ist die Energie, die ein Werkstoff bis zum Bruch durch bleibende (plastische) Verformung aufnimmt. Ein zäher Werkstoff warnt vor dem Bruch, weil er sich sichtbar verformt; ein spröder bricht ohne Vorwarnung.',
    short: 'Energie bis zum Bruch durch bleibende Verformung.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_ELASTISCH = single({
  id: 'wk-ek-gr-elastisch',
  no: 105,
  level: 1,
  fact: 'ek-gr-elastisch',
  part: 'gruppen',
  title: 'Was elastisch heißt',
  prompt: 'Ein Werkstoff wird belastet und verhält sich dabei elastisch. Was heißt das?',
  correct: { id: 'r', text: 'Nach dem Entlasten geht die Verformung ganz zurück' },
  wrong: [
    { id: 'f1', text: 'Nach dem Entlasten bleibt die Verformung erhalten', misconception: 'wk-mis-ek-elastisch-bleibend', why: why('Eine Verformung, die nach dem Entlasten bleibt, heißt plastisch oder bleibend. Elastisch ist das Gegenteil.', 'Bleibende Verformung heißt plastisch.') },
    { id: 'f2', text: 'Er nimmt bis zum Bruch sehr viel Energie auf', misconception: 'wk-mis-ek-zaeh-elastisch', why: why('Viel Energie bis zum Bruch heißt zäh, und diese Energie steckt in bleibender Verformung. Elastisch beschreibt, was beim Entlasten passiert.', 'Das ist die Zähigkeit.') },
    { id: 'f3', text: 'Er widersteht dem Eindringen eines härteren Körpers', misconception: 'wk-mis-ek-begriffe-mechanisch', why: why('Der Widerstand gegen das Eindringen ist die Härte. Elastisch beschreibt, was beim Entlasten passiert.', 'Das ist die Härte.') },
    { id: 'f4', text: 'Er lässt sich ohne Späne in eine neue Form bringen', misconception: 'wk-mis-ek-umformen-mechanisch', why: why('Ohne Späne in eine neue Form bringen heißt Umformen, eine fertigungstechnische Eigenschaft. Die neue Form bleibt dabei; elastisch ist etwas anderes.', 'Das ist die Umformbarkeit.') },
  ],
  hint: 'Denke an eine Feder: Was passiert, wenn du sie loslässt?',
  explanation: {
    detailed: 'Elastisch heißt umkehrbar: Die Verformung verschwindet beim Entlasten ganz, wie bei einer Feder. Bleibt etwas zurück, ist der Werkstoff plastisch (bleibend) verformt.',
    short: 'Die Verformung geht ganz zurück.',
  },
  cards: MECH_KARTE,
  ref: KAPITEL,
})

const GR_PHYSIKALISCH = multiAt(1)({
  id: 'wk-ek-gr-physikalisch',
  no: 106,
  fact: 'ek-gr-physikalisch',
  part: 'gruppen',
  title: 'Physikalische Eigenschaften',
  prompt: 'Welche Aussagen über die Gruppen von Eigenschaften stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Die Dichte ist eine physikalische Eigenschaft.', 'Die Wärmeausdehnung ist eine physikalische Eigenschaft.', 'Die elektrische Leitfähigkeit ist eine physikalische Eigenschaft.', 'Die Wärmeleitfähigkeit ist eine physikalische Eigenschaft.'],
  wrong: [
    { id: 'f1', text: 'Die Korrosionsbeständigkeit ist eine physikalische Eigenschaft.', misconception: 'wk-mis-ek-chemisch-physikalisch' },
    { id: 'f2', text: 'Die Dichte ist eine mechanisch-technologische Eigenschaft.', misconception: 'wk-mis-ek-physikalisch-mechanisch' },
    { id: 'f3', text: 'Die Gießbarkeit ist eine physikalische Eigenschaft.', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Gießbarkeit sagt, ob eine Schmelze eine Form gut füllt, also ob sich der Werkstoff für ein Fertigungsverfahren eignet.', 'Gießen ist ein Fertigungsverfahren.') },
    { id: 'f4', text: 'Die Härte ist eine physikalische Eigenschaft.', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Härte zeigt sich erst, wenn ein anderer Körper in den Werkstoff gedrückt wird, also unter äußerer Last.', 'Härte zeigt sich nur unter Last.') },
  ],
  hint: 'Physikalische Eigenschaften sind messbare Stoffgrößen, für die es weder eine Last noch eine Reaktion mit der Umgebung braucht.',
  explanation: {
    detailed: 'Physikalisch sind Dichte, Wärmeausdehnung, elektrische Leitfähigkeit und Wärmeleitfähigkeit: messbare Größen eines Stoffs. Korrosionsbeständigkeit ist chemisch-technologisch, Härte mechanisch-technologisch, Gießbarkeit fertigungstechnisch.',
    short: 'Dichte, Ausdehnung und die beiden Leitfähigkeiten.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

const GR_GLUEHDRAHT = single({
  id: 'wk-ek-gr-gluehdraht',
  no: 107,
  level: 1,
  fact: 'ek-gr-gluehdraht',
  part: 'gruppen',
  title: 'Glühender Draht an Luft',
  prompt: 'Ein Draht aus Wolfram glüht an offener Luft und ist nach kurzer Zeit zerstört, obwohl er bei weitem nicht schmilzt. Welche Eigenschaft fehlt ihm hier?',
  correct: { id: 'r', text: 'Die Oxidationsbeständigkeit, eine chemisch-technologische Eigenschaft' },
  wrong: [
    { id: 'f1', text: 'Die Oxidationsbeständigkeit, eine physikalische Eigenschaft', misconception: 'wk-mis-ek-chemisch-physikalisch' },
    { id: 'f2', text: 'Die Wärmeleitfähigkeit, eine physikalische Eigenschaft', misconception: 'wk-mis-ek-chemisch-physikalisch', why: why('Der Draht verändert sich, weil er mit dem Sauerstoff der Luft reagiert. Eine Reaktion mit der Umgebung ist keine Frage einer Stoffgröße wie der Wärmeleitfähigkeit.', 'Hier reagiert der Draht mit der Luft.') },
    { id: 'f3', text: 'Die Festigkeit, eine mechanisch-technologische Eigenschaft', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Auf den Draht wirkt kaum eine Last. Er wird zerstört, weil er mit dem Sauerstoff der Luft reagiert.', 'Hier wirkt kaum eine Last.') },
    { id: 'f4', text: 'Die Schweißbarkeit, eine fertigungstechnische Eigenschaft', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Schweißbarkeit betrifft das Fügen bei der Herstellung. Der Draht wird im Betrieb zerstört, weil er mit dem Sauerstoff der Luft reagiert.', 'Hier geht es nicht um die Herstellung.') },
  ],
  hint: 'Was passiert mit einem heißen Metall, das an Luft liegt? Welche Gruppe fragt nach dem Einfluss der Umgebung?',
  explanation: {
    detailed: 'Der glühende Wolframdraht reagiert mit dem Sauerstoff der Luft und wird zerstört. Das Verhalten unter dem Einfluss der Umgebung beschreiben die chemisch-technologischen Eigenschaften, hier die Oxidationsbeständigkeit. Deshalb glüht ein solcher Draht nur in einem Kolben ohne Sauerstoff.',
    short: 'Oxidationsbeständigkeit, chemisch-technologisch.',
  },
  cards: GRUPPEN_KARTE,
  ref: KAPITEL,
})

// ================================================================ Dichte

const DI_ORDNEN = order({
  id: 'wk-ek-di-ordnen',
  no: 108,
  level: 1,
  fact: 'ek-di-ordnen',
  part: 'dichte',
  title: 'Metalle nach der Dichte',
  prompt: 'Ordne die Metalle nach ihrer Dichte, die größte zuerst.',
  items: [
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'titan', text: 'Titan' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'magnesium', text: 'Magnesium' },
  ],
  first: 'größte Dichte',
  last: 'kleinste Dichte',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-dichte', why: why('Du hast von der kleinsten zur größten Dichte geordnet. Gefragt ist die größte zuerst.', 'Die größte Dichte gehört nach oben.') },
    { kind: 'swap', before: 'aluminium', after: 'titan', misconception: 'wk-mis-ek-reihe-dichte', why: why(T`Titan und Aluminium sind beide Leichtmetalle, liegen aber weit auseinander: Eines liegt knapp unter der Grenze von $5\,\mathrm{g/cm^3}$, das andere bei weniger als drei. Vergleiche die beiden Werte.`, 'Beide sind Leichtmetalle, aber nicht gleich dicht.') },
    { kind: 'swap', before: 'eisen', after: 'kupfer', misconception: 'wk-mis-ek-reihe-dichte', why: why('Eisen und Kupfer sind beide Schwermetalle mit ähnlicher Dichte. Vergleiche die beiden Werte genau.', 'Vergleiche Eisen und Kupfer genau.') },
  ],
  hint: T`Leichtmetalle liegen unter $5\,\mathrm{g/cm^3}$, Schwermetalle darüber. Welche der fünf sind Leichtmetalle?`,
  explanation: {
    detailed: T`Kupfer ($${kw('dichte', 'Cu')}$) vor Eisen ($${kw('dichte', 'Fe')}$), dann die Leichtmetalle Titan ($${kw('dichte', 'Ti')}$), Aluminium ($${kw('dichte', 'Al')}$) und Magnesium ($${kw('dichte', 'Mg')}$), alles in $\mathrm{g/cm^3}$.`,
    short: 'Kupfer, Eisen, Titan, Aluminium, Magnesium.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_METALLE,
})

const DI_TITAN = single({
  id: 'wk-ek-di-titan',
  no: 109,
  level: 1,
  fact: 'ek-di-titan',
  part: 'dichte',
  title: 'Titan einordnen',
  prompt: T`Titan hat eine Dichte von $${kw('dichte', 'Ti')}\,\mathrm{g/cm^3}$. Zu welchen Metallen zählt es?`,
  correct: { id: 'r', text: T`Zu den Leichtmetallen, weil es unter $5\,\mathrm{g/cm^3}$ liegt` },
  wrong: [
    { id: 'f1', text: 'Zu den Schwermetallen, weil es besonders fest ist', misconception: 'wk-mis-ek-titan-schwer' },
    { id: 'f2', text: 'Zu den Schwermetallen, weil es dichter als Aluminium ist', misconception: 'wk-mis-ek-titan-schwer', why: why(T`Auch unter den Leichtmetallen gibt es dichtere und weniger dichte. Die Grenze zu den Schwermetallen liegt bei $5\,\mathrm{g/cm^3}$, nicht bei Aluminium.`, T`Die Grenze liegt bei $5\,\mathrm{g/cm^3}$.`) },
    { id: 'f3', text: 'Zu den Leichtmetallen, weil es auf Wasser schwimmt', misconception: 'wk-mis-ek-leichtmetall-schwimmt' },
    { id: 'f4', text: 'Zu keiner Gruppe, weil es genau auf der Grenze liegt', misconception: 'wk-mis-ek-titan-schwer', why: why(T`Titan liegt mit $${kw('dichte', 'Ti')}\,\mathrm{g/cm^3}$ nicht auf der Grenze von $5\,\mathrm{g/cm^3}$, und jedes Metall gehört zu einer der beiden Gruppen. Auf welcher Seite liegt es?`, T`Titan liegt nicht auf der Grenze.`) },
  ],
  hint: T`Die Grenze zwischen Leicht- und Schwermetallen liegt bei $5\,\mathrm{g/cm^3}$.`,
  explanation: {
    detailed: T`Leicht- und Schwermetalle trennt nur die Dichte, mit der Grenze bei $5\,\mathrm{g/cm^3}$. Titan liegt mit $${kw('dichte', 'Ti')}\,\mathrm{g/cm^3}$ darunter und ist ein Leichtmetall, auch wenn es sehr fest ist. Auf Wasser schwimmt es trotzdem nicht.`,
    short: T`Leichtmetall: unter $5\,\mathrm{g/cm^3}$.`,
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_METALLE,
})

const DI_KUNSTSTOFF = single({
  id: 'wk-ek-di-kunststoff',
  no: 110,
  level: 1,
  fact: 'ek-di-kunststoff',
  part: 'dichte',
  title: 'Dichte von Kunststoff',
  prompt: 'Welche Dichte haben Kunststoffe ungefähr?',
  correct: { id: 'r', text: T`Etwa $1\,\mathrm{g/cm^3}$, ungefähr wie Wasser` },
  wrong: [
    { id: 'f1', text: T`Weit unter $1\,\mathrm{g/cm^3}$, deshalb schwimmen alle`, misconception: 'wk-mis-ek-kunststoff-schwimmt', why: why(T`Nicht alle Kunststoffe schwimmen: PVC zum Beispiel geht in Wasser unter. Prüfe die Aussage „alle schwimmen“ an diesem Beispiel.`, T`Nicht jeder Kunststoff schwimmt.`) },
    { id: 'f2', text: T`Etwa $3$ bis $4\,\mathrm{g/cm^3}$, wie technische Keramik`, misconception: 'wk-mis-ek-reihe-dichte', why: why('So dicht ist technische Keramik. Kunststoffe sind deutlich leichter; vergleiche sie mit Wasser.', 'Vergleiche mit Wasser.') },
    { id: 'f3', text: T`Etwa $2{,}7\,\mathrm{g/cm^3}$, wie Aluminium`, misconception: 'wk-mis-ek-reihe-dichte', why: why('So dicht ist Aluminium. Kunststoffe sind deutlich leichter; vergleiche sie mit Wasser.', 'Vergleiche mit Wasser.') },
    { id: 'f4', text: T`Etwa $8\,\mathrm{g/cm^3}$, wie Stahl`, misconception: 'wk-mis-ek-reihe-dichte', why: why('So dicht ist Stahl. Kunststoffe sind viel leichter; vergleiche sie mit Wasser.', 'Vergleiche mit Wasser.') },
  ],
  hint: 'Manche Kunststoffteile schwimmen, andere gehen gerade so unter.',
  explanation: {
    detailed: T`Kunststoffe liegen ungefähr bei $1\,\mathrm{g/cm^3}$, also nahe bei Wasser: PE ($${kw('dichte', 'pe')}$) und PP ($${kw('dichte', 'pp')}$) etwas darunter, sie schwimmen; PA ($${kw('dichte', 'pa')}$) und PVC ($${kw('dichte', 'pvc')}$) darüber, sie sinken.`,
    short: 'Etwa wie Wasser.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_WASSER,
})

const DI_KERAMIK = single({
  id: 'wk-ek-di-keramik',
  no: 111,
  level: 1,
  fact: 'ek-di-keramik',
  part: 'dichte',
  title: 'Wie dicht ist Keramik?',
  prompt: 'Technische Keramik wie Aluminiumoxid ist sehr hart. Wie dicht ist sie im Vergleich zu Eisen?',
  correct: { id: 'r', text: 'Sie hat etwa die halbe Dichte von Eisen' },
  wrong: [
    { id: 'f1', text: 'Sie ist dichter als Eisen, weil sie härter ist', misconception: 'wk-mis-ek-keramik-schwer', why: why(T`Härte und Dichte sind verschiedene Eigenschaften: Aus der Härte eines Werkstoffs folgt nichts über seine Dichte. Vergleiche die Werte aus der Tabelle.`, T`Härte sagt nichts über die Dichte.`) },
    { id: 'f2', text: 'Sie ist etwa doppelt so dicht wie Eisen', misconception: 'wk-mis-ek-keramik-schwer', why: why('Hart heißt nicht dicht. Technische Keramik besteht aus leichten Atomen wie Aluminium und Sauerstoff; vergleiche ihre Dichte mit der von Eisen.', 'Hart heißt nicht dicht.') },
    { id: 'f3', text: 'Sie ist etwa so dicht wie Eisen', misconception: 'wk-mis-ek-keramik-schwer', why: why(T`Technische Keramik liegt meist bei $3$ bis $4\,\mathrm{g/cm^3}$. Vergleiche das mit Eisen.`, 'Vergleiche die Werte.') },
    { id: 'f4', text: 'Sie ist etwa so dicht wie Kunststoff und schwimmt fast', misconception: 'wk-mis-ek-reihe-dichte', why: why(T`So leicht ist Keramik nicht: Sie liegt meist bei $3$ bis $4\,\mathrm{g/cm^3}$, Kunststoff etwa bei Wasser.`, 'Keramik ist dichter als Wasser.') },
  ],
  hint: T`Technische Keramik liegt meist bei $3$ bis $4\,\mathrm{g/cm^3}$. Und Eisen?`,
  explanation: {
    detailed: T`Aluminiumoxid hat etwa $${kw('dichte', 'al2o3')}\,\mathrm{g/cm^3}$, Eisen $${kw('dichte', 'Fe')}\,\mathrm{g/cm^3}$: Die Keramik hat etwa die halbe Dichte. Härte und Dichte sind verschiedene Eigenschaften.`,
    short: 'Etwa die halbe Dichte.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_KLASSEN,
})

const DI_WASSER = multiAt(1)({
  id: 'wk-ek-di-wasser',
  no: 112,
  fact: 'ek-di-wasser',
  part: 'dichte',
  title: 'Was schwimmt?',
  prompt: 'Kleine massive Teile aus verschiedenen Werkstoffen werden in Wasser gelegt. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Das Teil aus PE schwimmt.', 'Das Teil aus PP schwimmt.', 'Das Teil aus PVC geht unter.', 'Das Teil aus Aluminium geht unter.', 'Das Teil aus Polyamid geht unter.'],
  wrong: [
    { id: 'f1', text: 'Alle Teile aus Kunststoff schwimmen.', misconception: 'wk-mis-ek-kunststoff-schwimmt' },
    { id: 'f2', text: 'Das Teil aus Aluminium schwimmt, weil es ein Leichtmetall ist.', misconception: 'wk-mis-ek-leichtmetall-schwimmt' },
    { id: 'f3', text: 'Ein großes Teil aus PE geht unter, ein kleines schwimmt.', misconception: 'wk-mis-ek-dichte-groesse' },
    { id: 'f4', text: 'Das Teil aus Magnesium schwimmt, weil es das leichteste der üblichen Metalle ist.', misconception: 'wk-mis-ek-leichtmetall-schwimmt', why: why(T`Auch das leichteste übliche Metall ist deutlich dichter als Wasser mit knapp $1\,\mathrm{g/cm^3}$.`, 'Auch Magnesium ist dichter als Wasser.') },
  ],
  hint: T`Was leichter ist als Wasser (knapp $1\,\mathrm{g/cm^3}$), schwimmt. Kunststoffe liegen ungefähr bei Wasser, manche darunter, manche darüber.`,
  explanation: {
    detailed: T`PE ($${kw('dichte', 'pe')}$) und PP ($${kw('dichte', 'pp')}$) sind leichter als Wasser und schwimmen; PA ($${kw('dichte', 'pa')}$) und PVC ($${kw('dichte', 'pvc')}$) sinken, ebenso alle Metalle, auch Leichtmetalle wie Aluminium ($${kw('dichte', 'Al')}$) und Magnesium ($${kw('dichte', 'Mg')}$), alles in $\mathrm{g/cm^3}$. Die Größe des Teils spielt keine Rolle.`,
    short: 'PE und PP schwimmen, der Rest sinkt.',
  },
  cards: DICHTE_KARTE,
  ref: KAPITEL,
  resultFigure: DICHTE_WASSER,
})

// ================================================================ Wärmeausdehnung

const WA_URSACHE = single({
  id: 'wk-ek-wa-ursache',
  no: 113,
  level: 1,
  fact: 'ek-wa-ursache',
  part: 'ausdehnung',
  title: 'Warum Metall wächst',
  prompt: 'Warum wird ein Metallstab beim Erwärmen länger?',
  correct: { id: 'r', text: 'Seine Atome schwingen stärker und brauchen mehr Abstand' },
  wrong: [
    { id: 'f1', text: 'Seine Atome werden beim Erwärmen selbst größer', misconception: 'wk-mis-ek-atome-wachsen', why: why(T`Die Atome selbst ändern sich beim Erwärmen nicht, ihre Größe und Masse bleiben gleich. Was ändert sich stattdessen an ihnen?`, T`Die Atome selbst ändern sich nicht.`) },
    { id: 'f2', text: 'Beim Erwärmen kommen neue Atome in den Stab hinein', misconception: 'wk-mis-ek-atome-wachsen', why: why('Die Masse des Stabs bleibt beim Erwärmen gleich, es kommen keine Atome hinzu. Es ändert sich, wie sich die vorhandenen Atome bewegen.', 'Es kommen keine Atome hinzu.') },
    { id: 'f3', text: 'Die Wärme schiebt sich als eigener Stoff zwischen die Atome', misconception: 'wk-mis-ek-atome-wachsen', why: why('Wärme ist kein Stoff, der Platz einnimmt. Sie zeigt sich darin, wie stark sich die Atome bewegen.', 'Wärme ist kein Stoff.') },
    { id: 'f4', text: 'Die Dichte steigt, deshalb braucht der Stab mehr Platz', misconception: 'wk-mis-ek-atome-wachsen', why: why('Wird der Stab bei gleicher Masse größer, sinkt seine Dichte. Frage dich, was die Atome bei höherer Temperatur anders machen.', 'Mehr Volumen heißt kleinere Dichte.') },
  ],
  hint: 'Wärme ist Bewegung der Atome. Was brauchen Atome, die sich stärker bewegen?',
  explanation: {
    detailed: 'Bei höherer Temperatur schwingen die Atome stärker um ihre Plätze im Gitter. Dafür brauchen sie im Mittel mehr Abstand voneinander, deshalb wächst das ganze Teil. Die Atome selbst bleiben gleich groß, die Masse bleibt gleich, die Dichte sinkt ein wenig.',
    short: 'Stärkeres Schwingen braucht mehr Abstand.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
})

const WA_ORDNEN = order({
  id: 'wk-ek-wa-ordnen',
  no: 114,
  level: 1,
  fact: 'ek-wa-ordnen',
  part: 'ausdehnung',
  title: 'Metalle nach der Ausdehnung',
  prompt: 'Ordne die Metalle danach, wie stark sie sich beim Erwärmen ausdehnen, das stärkste zuerst.',
  items: [
    { id: 'magnesium', text: 'Magnesium' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'titan', text: 'Titan' },
  ],
  first: 'dehnt sich am stärksten',
  last: 'dehnt sich am wenigsten',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-ausdehnung', why: why('Du hast genau umgekehrt geordnet. Gefragt ist das Metall, das sich am stärksten ausdehnt, zuerst.', 'Das stärkste gehört nach oben.') },
    { kind: 'swap', before: 'kupfer', after: 'aluminium', misconception: 'wk-mis-ek-dicht-dehnt', why: why('Kupfer ist viel dichter als Aluminium. Die Dichte sagt aber nichts darüber, wie stark sich ein Metall beim Erwärmen ausdehnt; vergleiche die Ausdehnungskoeffizienten.', 'Die Dichte hilft hier nicht.') },
    { kind: 'swap', before: 'eisen', after: 'aluminium', misconception: 'wk-mis-ek-reihe-ausdehnung', why: why('Eisen und Aluminium dehnen sich verschieden stark aus, der Unterschied ist etwa ein Faktor zwei. Vergleiche ihre Ausdehnungskoeffizienten.', 'Vergleiche Eisen und Aluminium.') },
  ],
  hint: 'Mit der Dichte hat die Reihenfolge nichts zu tun. Merkhilfe: Eisen dehnt sich etwa halb so stark aus wie Aluminium.',
  explanation: {
    detailed: T`Nach dem Längenausdehnungskoeffizienten $\alpha$ in $10^{-6}/\mathrm{K}$: Magnesium ($${kw('ausdehnung', 'Mg')}$), Aluminium ($${kw('ausdehnung', 'Al')}$), Kupfer ($${kw('ausdehnung', 'Cu')}$), Eisen ($${kw('ausdehnung', 'Fe')}$), Titan ($${kw('ausdehnung', 'Ti')}$). Mit der Dichte hat diese Reihenfolge nichts zu tun: Wolfram ist sehr dicht und dehnt sich kaum.`,
    short: 'Magnesium, Aluminium, Kupfer, Eisen, Titan.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
  resultFigure: AUSDEHNUNG_METALLE,
})

const WA_KLASSEN = single({
  id: 'wk-ek-wa-klassen',
  no: 115,
  level: 1,
  fact: 'ek-wa-klassen',
  part: 'ausdehnung',
  title: 'Kunststoff gegen Metall',
  prompt: 'Wie stark dehnen sich Kunststoffe beim Erwärmen im Vergleich zu Metallen aus?',
  correct: { id: 'r', text: 'Viel stärker, oft etwa zehnmal so stark' },
  wrong: [
    { id: 'f1', text: 'Viel schwächer, weil sie Wärme schlecht leiten', misconception: 'wk-mis-ek-kunststoff-wenig', why: why(T`Wie gut ein Stoff Wärme leitet, sagt nichts darüber, wie stark er sich beim Erwärmen ausdehnt. Denk an die Bindungen zwischen den Teilchen eines Kunststoffs.`, T`Wärmeleitung und Ausdehnung sind verschiedene Eigenschaften.`) },
    { id: 'f2', text: 'Etwa gleich stark wie Metalle', misconception: 'wk-mis-ek-kunststoff-wenig', why: why('Kunststoffe und Metalle unterscheiden sich in der Wärmeausdehnung deutlich. Denke an ein langes Kunststoffrohr in der Sonne.', 'Der Unterschied ist groß.') },
    { id: 'f3', text: 'Gar nicht, Kunststoffe behalten ihre Länge', misconception: 'wk-mis-ek-kunststoff-wenig', why: why('Jeder feste Stoff dehnt sich beim Erwärmen aus, weil seine Teilchen stärker schwingen. Bei Kunststoffen ist das besonders deutlich.', 'Jeder Stoff dehnt sich aus.') },
    { id: 'f4', text: 'Etwas schwächer als Metalle, aber stärker als Keramik', misconception: 'wk-mis-ek-kunststoff-wenig', why: why('Keramik dehnt sich wenig aus, das stimmt. Kunststoffe liegen aber nicht zwischen Keramik und Metall, sondern weit über den Metallen.', 'Kunststoffe liegen nicht zwischen Keramik und Metall.') },
  ],
  hint: 'Kunststoffrohre für warmes Wasser brauchen besonders viel Platz zum Ausdehnen.',
  explanation: {
    detailed: T`Kunststoffe dehnen sich um ein Vielfaches stärker aus als Metalle: PE etwa mit $${kw('ausdehnung', 'pe')} \cdot 10^{-6}/\mathrm{K}$, Eisen mit $${kw('ausdehnung', 'Fe')} \cdot 10^{-6}/\mathrm{K}$. Keramik dehnt sich meist am wenigsten aus.`,
    short: 'Viel stärker, oft etwa zehnmal.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
  resultFigure: AUSDEHNUNG_KUNSTSTOFF,
})

const WA_FREILEITUNG = single({
  id: 'wk-ek-wa-freileitung',
  no: 116,
  level: 1,
  fact: 'ek-wa-freileitung',
  part: 'ausdehnung',
  title: 'Durchhang einer Freileitung',
  prompt: 'Wann hängt eine Freileitung zwischen zwei Masten am tiefsten durch?',
  correct: { id: 'r', text: 'An einem heißen Sommertag' },
  wrong: [
    { id: 'f1', text: 'In einer kalten Winternacht', misconception: 'wk-mis-ek-durchhang-winter', why: why(T`Kälte macht den Draht nicht länger: Beim Abkühlen ziehen sich Metalle zusammen. Überlege, wann der Draht am längsten ist.`, T`Beim Abkühlen wird der Draht kürzer.`) },
    { id: 'f2', text: 'Immer gleich, die Masten stehen fest', misconception: 'wk-mis-ek-laenge-egal', why: why('Die Masten stehen fest, aber der Draht dazwischen ändert seine Länge mit der Temperatur. Ein längerer Draht zwischen denselben Punkten hängt tiefer.', 'Der Draht ändert seine Länge.') },
    { id: 'f3', text: 'Bei Frost, weil Kälte den Draht dehnt', misconception: 'wk-mis-ek-kalt-dehnt' },
    { id: 'f4', text: 'Im Winter, weil der Draht dann schwerer ist', misconception: 'wk-mis-ek-durchhang-winter', why: why('Die Masse des Drahts ändert sich mit der Temperatur nicht. Es ändert sich seine Länge: Wann ist er am längsten?', 'Die Masse bleibt gleich.') },
  ],
  hint: 'Bei welcher Temperatur ist der Draht am längsten?',
  explanation: {
    detailed: 'Wärme verlängert den Draht, der Abstand der Masten bleibt gleich. Deshalb hängt die Leitung an heißen Tagen am tiefsten durch und ist im Winter am straffsten.',
    short: 'Im Sommer, der Draht ist dann am längsten.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
})

const WA_GLEIS = single({
  id: 'wk-ek-wa-gleis',
  no: 117,
  level: 1,
  fact: 'ek-wa-gleis',
  part: 'ausdehnung',
  title: 'Gleise im Sommer',
  prompt: 'Warum können sich Bahngleise an sehr heißen Tagen seitlich verbiegen?',
  correct: { id: 'r', text: 'Der Stahl wird länger, kann aber nicht nach vorn ausweichen' },
  wrong: [
    { id: 'f1', text: 'Der Stahl zieht sich in der Hitze zusammen und reißt am Schotter', misconception: 'wk-mis-ek-kalt-dehnt' },
    { id: 'f2', text: 'Die Atome des Stahls werden größer und verdrehen die Schiene', misconception: 'wk-mis-ek-atome-wachsen' },
    { id: 'f3', text: 'Die Schiene dehnt sich nur in der Dicke, nicht in der Länge', misconception: 'wk-mis-ek-laenge-egal', why: why('Ein Stab dehnt sich in alle Richtungen. Bei einer viele Meter langen Schiene ist gerade die Verlängerung groß, denn sie wächst mit der Länge.', 'Die Verlängerung wächst mit der Länge.') },
    { id: 'f4', text: 'In der kalten Nacht davor hat sich der Stahl gedehnt', misconception: 'wk-mis-ek-kalt-dehnt', why: why('Beim Abkühlen wird Stahl kürzer, nicht länger. Überlege, was am heißen Tag mit seiner Länge passiert.', 'Abkühlen macht kürzer.') },
  ],
  hint: 'Die Schienen sind lang und fest verlegt. Was passiert mit ihrer Länge bei Hitze?',
  explanation: {
    detailed: 'Bei Hitze dehnt sich der Stahl der Schienen aus. Lange, fest verlegte Schienen können nicht nach vorn ausweichen; die Kraft drückt sie seitlich aus der Spur. Deshalb spannt man Gleise vor oder lässt Platz.',
    short: 'Längerer Stahl, kein Platz.',
  },
  cards: AUSDEHNUNG_KARTE,
  ref: KAPITEL,
})

// ================================================================ Elektrische Leitfähigkeit

const EL_ORDNEN = order({
  id: 'wk-ek-el-ordnen',
  no: 118,
  level: 1,
  fact: 'ek-el-ordnen',
  part: 'elektrisch',
  title: 'Metalle nach der Leitfähigkeit',
  prompt: 'Ordne die Metalle nach ihrer elektrischen Leitfähigkeit, das am besten leitende zuerst.',
  items: [
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'magnesium', text: 'Magnesium' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'titan', text: 'Titan' },
  ],
  first: 'leitet am besten',
  last: 'leitet am schlechtesten',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-widerstand-leitet', why: why(T`Du hast genau umgekehrt geordnet, so wie nach dem spezifischen Widerstand $\rho_\text{el}$. Die Leitfähigkeit ist sein Kehrwert: Der kleinste Widerstand leitet am besten.`, 'Die Leitfähigkeit ist der Kehrwert des Widerstands.') },
    { kind: 'swap', before: 'eisen', after: 'aluminium', misconception: 'wk-mis-ek-reihe-leitfaehigkeit', why: why('Eisen und Aluminium liegen in der Leitfähigkeit weit auseinander. Vergleiche ihre Werte.', 'Vergleiche Eisen und Aluminium.') },
    { kind: 'swap', before: 'eisen', after: 'magnesium', misconception: 'wk-mis-ek-schwer-leitet', why: why('Eisen ist viel dichter als Magnesium. Wie gut ein Metall leitet, hängt aber von seinen freien Elektronen ab, nicht von seiner Dichte.', 'Die Dichte sagt nichts über das Leiten.') },
  ],
  hint: 'Woraus sind Kabel im Haus, woraus Hochspannungsleitungen? Die Dichte hilft hier nicht.',
  explanation: {
    detailed: T`Nach der Leitfähigkeit $\kappa = 1/\rho_\text{el}$ in $\mathrm{MS/m}$: Kupfer ($${kw('leitfaehigkeit', 'Cu')}$), Aluminium ($${kw('leitfaehigkeit', 'Al')}$), Magnesium ($${kw('leitfaehigkeit', 'Mg')}$), Eisen ($${kw('leitfaehigkeit', 'Fe')}$), Titan ($${kw('leitfaehigkeit', 'Ti')}$). Kupfer nimmt man für Kabel, Aluminium für Freileitungen.`,
    short: 'Kupfer, Aluminium, Magnesium, Eisen, Titan.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_METALLE,
})

const EL_GRIFF = single({
  id: 'wk-ek-el-griff',
  no: 119,
  level: 1,
  fact: 'ek-el-griff',
  part: 'elektrisch',
  title: 'Griff eines Schraubendrehers',
  prompt: 'Warum hat ein Schraubendreher für Elektriker einen Griff aus Kunststoff?',
  correct: { id: 'r', text: 'Kunststoff leitet Strom um viele Zehnerpotenzen schlechter' },
  wrong: [
    { id: 'f1', text: 'Kunststoff leitet nur etwas schlechter als Metall, und das reicht schon', misconception: 'wk-mis-ek-isolator-etwas', why: why(T`Ein Griff, der nur etwas schlechter leitet als Metall, würde den Elektriker kaum schützen. Überlege, wie groß der Unterschied sein muss.`, T`Nur etwas schlechter würde nicht schützen.`) },
    { id: 'f2', text: 'Kunststoff leitet Wärme gut und kühlt so die Hand', misconception: 'wk-mis-ek-isolator-waerme' },
    { id: 'f3', text: 'Kunststoff ist fester als Metall und bricht nicht', misconception: 'wk-mis-ek-gruppe-verwechselt', why: why('Ein Griff muss kaum Last tragen, und Kunststoff ist nicht fester als Metall. Für Elektriker zählt eine physikalische Eigenschaft.', 'Es geht nicht um Festigkeit.') },
    { id: 'f4', text: 'Kunststoff ist leicht, das schont auf Dauer das Handgelenk', misconception: 'wk-mis-ek-eine-eigenschaft', why: why('Leicht ist Kunststoff zwar, aber das ist bei einem Werkzeug für Elektriker nicht der Grund. Wovor muss der Griff schützen?', 'Wovor schützt der Griff?') },
  ],
  hint: 'Wovor muss der Griff einen Elektriker schützen?',
  explanation: {
    detailed: 'Kunststoff ist ein Isolator: Er leitet den Strom um viele Zehnerpotenzen schlechter als Metall. Darum schützt der Griff vor einem Stromschlag.',
    short: 'Kunststoff isoliert.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_ISOLATOR,
})

const EL_TRAEGER = single({
  id: 'wk-ek-el-traeger',
  no: 120,
  level: 1,
  fact: 'ek-el-traeger',
  part: 'elektrisch',
  title: 'Was im Draht wandert',
  prompt: 'Was bewegt sich in einem Metall, wenn Strom fließt?',
  correct: { id: 'r', text: 'Freie Elektronen zwischen den Atomrümpfen' },
  wrong: [
    { id: 'f1', text: 'Die Atomrümpfe wandern durch das Metall', misconception: 'wk-mis-ek-atomruempfe-wandern', why: why(T`Die Atomrümpfe sitzen fest im Gitter, sie wandern beim Stromfluss nicht. Welche Teilchen sind im Metall an keinen Platz gebunden?`, T`Die Atomrümpfe bleiben an ihrem Platz.`) },
    { id: 'f2', text: 'Ganze Atome springen von Platz zu Platz', misconception: 'wk-mis-ek-atomruempfe-wandern', why: why('Die Atome eines Metalls bleiben auf ihren Plätzen im Gitter. Sonst würde ein Draht mit der Zeit seine Form verlieren.', 'Die Atome bleiben an ihren Plätzen.') },
    { id: 'f3', text: 'Ionen, wie in einer Salzlösung', misconception: 'wk-mis-ek-atomruempfe-wandern', why: why('In einer Salzlösung wandern Ionen, in einem Metall nicht: Seine Atomrümpfe sitzen fest im Gitter. Was ist im Metall frei beweglich?', 'Im Metall sitzen die Rümpfe fest.') },
    { id: 'f4', text: 'Wärme, die als Stoff durch den Draht fließt', misconception: 'wk-mis-ek-elektrisch-gegen-waerme', why: why('Wärme ist kein Stoff, und Strom ist nicht dasselbe wie Wärme. Strom ist bewegte Ladung; welche Ladungsträger sind im Metall frei?', 'Strom ist bewegte Ladung.') },
  ],
  hint: 'Strom ist bewegte Ladung. Welche Ladungsträger können sich im Metall frei bewegen?',
  explanation: {
    detailed: 'In einem Metall geben die Atome einen Teil ihrer Elektronen ab; diese freien Elektronen bewegen sich zwischen den festsitzenden Atomrümpfen. Fließt Strom, wandern die freien Elektronen. Darum leiten Metalle gut, Kunststoff und Keramik kaum.',
    short: 'Freie Elektronen.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL_3,
})

const EL_KEHRWERT = single({
  id: 'wk-ek-el-kehrwert',
  no: 121,
  level: 1,
  fact: 'ek-el-kehrwert',
  part: 'elektrisch',
  title: 'Kleiner Widerstand',
  prompt: T`Kupfer hat einen kleineren spezifischen Widerstand $\rho_\text{el}$ als Eisen. Was heißt das?`,
  correct: { id: 'r', text: 'Kupfer leitet Strom besser als Eisen' },
  wrong: [
    { id: 'f1', text: 'Eisen leitet Strom besser als Kupfer', misconception: 'wk-mis-ek-widerstand-leitet' },
    { id: 'f2', text: 'Kupfer ist leichter als Eisen', misconception: 'wk-mis-ek-rho-verwechselt' },
    { id: 'f3', text: 'Beide leiten gleich gut, nur die Dichte ist anders', misconception: 'wk-mis-ek-rho-verwechselt', why: why(T`$\rho_\text{el}$ ist der spezifische Widerstand, keine Dichte. Er sagt direkt, wie gut ein Werkstoff Strom leitet.`, T`$\rho_\text{el}$ ist keine Dichte.`) },
    { id: 'f4', text: 'Kupfer leitet Wärme schlechter als Eisen', misconception: 'wk-mis-ek-elektrisch-gegen-waerme' },
  ],
  hint: T`Die Leitfähigkeit ist der Kehrwert des spezifischen Widerstands: $\kappa = 1/\rho_\text{el}$.`,
  explanation: {
    detailed: T`Wegen $\kappa = 1/\rho_\text{el}$ heißt ein kleiner spezifischer Widerstand eine große Leitfähigkeit: Kupfer leitet besser als Eisen, und zwar Strom wie Wärme. Mit der Dichte $\rho$ hat $\rho_\text{el}$ nur den Buchstaben gemeinsam.`,
    short: 'Kupfer leitet besser.',
  },
  cards: ELEKTRISCH_KARTE,
  ref: KAPITEL,
  resultFigure: LEITUNG_METALLE,
})

// ================================================================ Wärmeleitfähigkeit

const WL_ORDNEN = order({
  id: 'wk-ek-wl-ordnen',
  no: 122,
  level: 1,
  fact: 'ek-wl-ordnen',
  part: 'waerme',
  title: 'Nach der Wärmeleitung ordnen',
  prompt: 'Ordne die Werkstoffe nach ihrer Wärmeleitfähigkeit, den besten Wärmeleiter zuerst.',
  items: [
    { id: 'kupfer', text: 'Kupfer' },
    { id: 'aluminium', text: 'Aluminium' },
    { id: 'eisen', text: 'Eisen' },
    { id: 'edelstahl', text: 'Edelstahl' },
    { id: 'pe', text: 'Polyethylen (PE)' },
  ],
  first: 'leitet Wärme am besten',
  last: 'leitet Wärme am schlechtesten',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-ek-reihe-waerme', why: why('Du hast genau umgekehrt geordnet. Gefragt ist der beste Wärmeleiter zuerst.', 'Der beste Wärmeleiter gehört nach oben.') },
    { kind: 'swap', before: 'edelstahl', after: 'eisen', misconception: 'wk-mis-ek-edelstahl-eisen', why: why('Edelstahl besteht zwar vor allem aus Eisen, enthält aber viel Chrom und Nickel. Solche Legierungselemente verändern die Wärmeleitung stark; vergleiche die Werte.', 'Legierungselemente ändern die Wärmeleitung.') },
    { kind: 'swap', before: 'pe', after: 'edelstahl', misconception: 'wk-mis-ek-isolator-waerme', why: why('Kunststoffe wie PE liegen in der Wärmeleitung weit unter allen Metallen, auch unter Edelstahl. Deshalb nimmt man sie für Griffe.', 'Kunststoff liegt unter allen Metallen.') },
  ],
  hint: 'Die reinen Metalle folgen derselben Reihenfolge wie bei der elektrischen Leitfähigkeit. Wo stehen Legierungen und Kunststoff?',
  explanation: {
    detailed: T`Wärmeleitfähigkeit $\lambda$ in $\mathrm{W/(m\,K)}$: Kupfer ($${kw('waerme', 'Cu')}$), Aluminium ($${kw('waerme', 'Al')}$), Eisen ($${kw('waerme', 'Fe')}$), Edelstahl (etwa $${kw('waerme', 'edelstahl')}$), PE (etwa $${kw('waerme', 'pe')}$). Edelstahl leitet viel schlechter als reines Eisen, Kunststoff noch einmal viel schlechter.`,
    short: 'Kupfer, Aluminium, Eisen, Edelstahl, PE.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_STAHL,
})

const WL_EIS = single({
  id: 'wk-ek-wl-eis',
  no: 123,
  level: 1,
  fact: 'ek-wl-eis',
  part: 'waerme',
  title: 'Eiswürfel auf zwei Platten',
  prompt: 'Zwei gleiche Eiswürfel liegen auf einer Platte aus Aluminium und auf einer Platte aus Holz. Beide Platten haben Raumtemperatur. Welcher Würfel schmilzt schneller?',
  correct: { id: 'r', text: 'Der auf dem Aluminium, weil es Wärme schnell nachliefert' },
  wrong: [
    { id: 'f1', text: 'Der auf dem Holz, weil Holz wärmer ist als Metall', misconception: 'wk-mis-ek-metall-kaelter' },
    { id: 'f2', text: 'Beide gleich schnell, die Platten sind ja gleich warm', misconception: 'wk-mis-ek-metall-kaelter', why: why('Gleich warm sind die Platten, das stimmt. Entscheidend ist aber, wie schnell sie Wärme zum Eis nachliefern.', 'Es zählt, wie schnell Wärme nachkommt.') },
    { id: 'f3', text: 'Der auf dem Holz, weil Holz die Wärme besser leitet', misconception: 'wk-mis-ek-isolator-waerme', why: why(T`Holz ist kein guter Wärmeleiter: Man nimmt es für Griffe, gerade weil es Wärme schlecht weitergibt. Überlege, was das für das Schmelzen des Eises bedeutet.`, T`Holz leitet Wärme schlecht.`) },
    { id: 'f4', text: 'Der auf dem Aluminium, weil Aluminium wärmer ist als Holz', misconception: 'wk-mis-ek-metall-kaelter', why: why('Beide Platten haben Raumtemperatur, keine ist wärmer. Der Unterschied liegt darin, wie gut sie Wärme leiten.', 'Beide sind gleich warm.') },
  ],
  hint: 'Beide Platten sind gleich warm. Welche liefert die Wärme schneller an das Eis?',
  explanation: {
    detailed: T`Aluminium leitet Wärme mit $${kw('waerme', 'Al')}\,\mathrm{W/(m\,K)}$ über tausendmal so gut wie Holz (etwa $${kw('waerme', 'holz')}\,\mathrm{W/(m\,K)}$). Es liefert die Wärme aus der ganzen Platte schnell an das Eis, darum schmilzt der Würfel dort schneller. Die Temperatur der Platten ist gleich.`,
    short: 'Auf Aluminium: Es leitet Wärme viel besser.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_KLASSEN,
})

const WL_WIEDEMANN = multiAt(1)({
  id: 'wk-ek-wl-wiedemann',
  no: 124,
  fact: 'ek-wl-wiedemann',
  part: 'waerme',
  title: 'Strom und Wärme',
  prompt: 'Welche Aussagen über Metalle stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Ein reines Metall, das Strom gut leitet, leitet meist auch Wärme gut.', 'Kupfer leitet Strom und Wärme besser als Eisen.', 'Aluminium leitet Wärme besser als Eisen.'],
  wrong: [
    { id: 'f1', text: 'Wer Strom gut leitet, leitet Wärme schlecht.', misconception: 'wk-mis-ek-elektrisch-gegen-waerme' },
    { id: 'f2', text: 'Eisen leitet Wärme besser als Kupfer.', misconception: 'wk-mis-ek-reihe-waerme', why: why('Bei den reinen Metallen folgt die Wärmeleitung derselben Reihenfolge wie die elektrische Leitung. Welches der beiden leitet Strom besser?', 'Vergleiche mit der elektrischen Leitfähigkeit.') },
    { id: 'f3', text: 'Edelstahl leitet Wärme etwa so gut wie reines Eisen.', misconception: 'wk-mis-ek-edelstahl-eisen' },
    { id: 'f4', text: 'Metalle leiten Wärme schlechter als Kunststoffe.', misconception: 'wk-mis-ek-isolator-waerme' },
  ],
  hint: 'In Metallen tragen dieselben freien Elektronen den Strom und einen großen Teil der Wärme.',
  explanation: {
    detailed: 'Bei Metallen gehen gute elektrische und gute Wärmeleitung zusammen (Wiedemann-Franz), weil die freien Elektronen beides tragen. Darum gilt die Reihenfolge Kupfer, Aluminium, Magnesium, Eisen, Titan für beide. Legierungen wie Edelstahl leiten Wärme viel schlechter als reines Eisen, Kunststoffe noch viel schlechter.',
    short: 'Guter Stromleiter, guter Wärmeleiter.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_METALLE,
})

const WL_TOPF = single({
  id: 'wk-ek-wl-topf',
  no: 125,
  level: 1,
  fact: 'ek-wl-topf',
  part: 'waerme',
  title: 'Kochtopf',
  prompt: 'Warum hat ein Kochtopf oft einen Boden mit Kupfer oder Aluminium, aber Griffe aus Kunststoff?',
  correct: { id: 'r', text: 'Der Boden leitet Wärme gut, die Griffe leiten sie schlecht' },
  wrong: [
    { id: 'f1', text: 'Kunststoff leitet Wärme gut und kühlt so die Griffe', misconception: 'wk-mis-ek-isolator-waerme', why: why(T`Ein Griff, der Wärme gut leitet, würde die Wärme des Topfs zur Hand bringen, nicht von ihr weg. Was soll ein Griff mit der Wärme tun?`, T`Ein guter Wärmeleiter bringt die Wärme zur Hand.`) },
    { id: 'f2', text: 'Kupfer und Aluminium sind kälter als Kunststoff', misconception: 'wk-mis-ek-metall-kaelter' },
    { id: 'f3', text: 'Der Boden leitet Wärme schlecht, damit nichts anbrennt', misconception: 'wk-mis-ek-reihe-waerme', why: why('Kupfer und Aluminium gehören zu den besten Wärmeleitern. Ein Topfboden soll die Wärme der Platte schnell und gleichmäßig weitergeben.', 'Kupfer und Aluminium leiten Wärme sehr gut.') },
    { id: 'f4', text: 'Kunststoff dehnt sich weniger aus als Metall und sitzt fest', misconception: 'wk-mis-ek-kunststoff-wenig' },
  ],
  hint: 'Was soll der Boden mit der Wärme der Platte tun, was die Griffe mit der Wärme des Topfs?',
  explanation: {
    detailed: 'Kupfer und Aluminium leiten Wärme sehr gut: Der Boden gibt die Wärme der Platte schnell und gleichmäßig an das Essen weiter. Kunststoff leitet Wärme sehr schlecht: Die Griffe bleiben kühl genug zum Anfassen.',
    short: 'Boden leitet gut, Griffe schlecht.',
  },
  cards: WAERME_KARTE,
  ref: KAPITEL,
  resultFigure: WAERME_KLASSEN,
})

export const EIGENSCHAFTEN_BANK: QuestionBank = {
  course: 'wk-eigenschaften',
  questions: [
    GR_ZUORDNEN,
    GR_UMFORMEN,
    GR_HAERTE,
    GR_ZAEHIGKEIT,
    GR_ELASTISCH,
    GR_PHYSIKALISCH,
    GR_GLUEHDRAHT,
    DI_ORDNEN,
    DI_TITAN,
    DI_KUNSTSTOFF,
    DI_KERAMIK,
    DI_WASSER,
    WA_URSACHE,
    WA_ORDNEN,
    WA_KLASSEN,
    WA_FREILEITUNG,
    WA_GLEIS,
    EL_ORDNEN,
    EL_GRIFF,
    EL_TRAEGER,
    EL_KEHRWERT,
    WL_ORDNEN,
    WL_EIS,
    WL_WIEDEMANN,
    WL_TOPF,
    ...EIGENSCHAFTEN_QUESTIONS_2,
    ...EIGENSCHAFTEN_QUESTIONS_3,
  ],
  retired: [],
}
