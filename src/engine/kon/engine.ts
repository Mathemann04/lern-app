import { type CalcGenerator, calcRegistry } from '../quiz/calc.ts'
import { type QuizCourseEngine, type QuizTopic, topicEngine } from '../quiz/topicEngine.ts'
import type { Misconception, QuestionBank } from '../quiz/types.ts'
import { ADDITIV_BANK } from './bank/additiv.ts'
import { DRUCKTEILE_BANK } from './bank/druckteile.ts'
import { BIEGEN_BANK } from './bank/biegen.ts'
import { DIN_BANK } from './bank/din8580.ts'
import { GRUND_BANK } from './bank/grundsaetze.ts'
import { GIESS_BANK } from './bank/giessverfahren.ts'
import { GUSS_BANK } from './bank/gusswerkstoffe.ts'
import { KOSTEN_BANK } from './bank/kosten.ts'
import { MONTAGE_BANK } from './bank/montage.ts'
import { PRODUKTION_BANK } from './bank/produktion.ts'
import { LOETEN_BANK } from './bank/loeten.ts'
import { SCHWEISSTEILE_BANK } from './bank/schweissteile.ts'
import { SPANTEILE_BANK } from './bank/spanteile.ts'
import { UMFORM_BANK } from './bank/umformgrundlagen.ts'
import { UMFORMTEILE_BANK } from './bank/umformteile.ts'
import { AM_SCHICHT_GENERATORS } from './generators/amSchicht.ts'
import { AM_VERFAHREN_GENERATORS } from './generators/amVerfahren.ts'
import { AM_WERKSTOFF_GENERATORS } from './generators/amWerkstoff.ts'
import { DT_DETAIL_GENERATORS } from './generators/dtDetails.ts'
import { DT_LAGE_GENERATORS } from './generators/dtLage.ts'
import { DT_UEBERHANG_GENERATORS } from './generators/dtUeberhang.ts'
import { AUSWAHL_GENERATORS } from './generators/auswahl.ts'
import { BIEGEN_FEDER_GENERATORS } from './generators/biegenFeder.ts'
import { BIEGEN_RADIUS_GENERATORS } from './generators/biegenRadius.ts'
import { BIEGEN_ZUSCHNITT_GENERATORS } from './generators/biegenZuschnitt.ts'
import { BLECH_MASSE_GENERATORS } from './generators/blechMasse.ts'
import { BLECH_STELLEN_GENERATORS } from './generators/blechStellen.ts'
import { DIN_GRUPPEN_GENERATORS } from './generators/dinGruppen.ts'
import { DIN_HAUPT_GENERATORS } from './generators/dinHaupt.ts'
import { DIN_KETTEN_GENERATORS } from './generators/dinKetten.ts'
import { GERECHT_GENERATORS } from './generators/grundGerecht.ts'
import { GRUND_KOSTEN_GENERATORS } from './generators/grundKosten.ts'
import { NACHHALTIG_GENERATORS } from './generators/grundNachhaltig.ts'
import { GRUND_STELLEN_GENERATORS } from './generators/grundStellen.ts'
import { GIESSBARKEIT_GENERATORS } from './generators/giessbarkeit.ts'
import { KOSTEN_ARTEN_GENERATORS } from './generators/kostenArten.ts'
import { KOSTEN_GERADEN_GENERATORS } from './generators/kostenGeraden.ts'
import { KOSTEN_GRENZE_GENERATORS } from './generators/kostenGrenze.ts'
import { KOSTEN_WAHL_GENERATORS } from './generators/kostenWahl.ts'
import { LOETEN_GENERATORS } from './generators/loeten.ts'
import { LOET_SPALT_GENERATORS } from './generators/loetSpalt.ts'
import { MONTAGE_BAU_GENERATORS } from './generators/montageBau.ts'
import { MONTAGE_BAUGRUPPE_GENERATORS } from './generators/montageBaugruppe.ts'
import { MONTAGE_FUEGEN_GENERATORS } from './generators/montageFuegen.ts'
import { MONTAGE_LAGEN_GENERATORS } from './generators/montageLagen.ts'
import { SANDFORM_GENERATORS } from './generators/sandform.ts'
import { SANDGUSS_GENERATORS } from './generators/sandguss.ts'
import { SCHWEISS_NAHT_GENERATORS } from './generators/schweissNaht.ts'
import { SCHWEISS_STELLEN_GENERATORS } from './generators/schweissStellen.ts'
import { SCHWEISS_VERGLEICH_GENERATORS } from './generators/schweissVergleich.ts'
import { SCHWEISS_VERZUG_GENERATORS } from './generators/schweissVerzug.ts'
import type { KonGenerator } from './generators/shared.ts'
import { SPAN_DREHEN_GENERATORS } from './generators/spanDrehen.ts'
import { SPAN_FREISTICH_GENERATORS } from './generators/spanFreistich.ts'
import { SPAN_GEWINDE_GENERATORS } from './generators/spanGewinde.ts'
import { SPAN_ZENTRIER_GENERATORS } from './generators/spanZentrier.ts'
import { UM_ARBEIT_GENERATORS } from './generators/umArbeit.ts'
import { UM_EINTEILUNG_GENERATORS } from './generators/umEinteilung.ts'
import { UM_GEFUEGE_GENERATORS } from './generators/umGefuege.ts'
import { UM_GRAD_GENERATORS } from './generators/umGrad.ts'
import { UM_WALZEN_GENERATORS } from './generators/umWalzen.ts'
import { VERFAHREN_GENERATORS } from './generators/verfahren.ts'
import { WAHL_GENERATORS } from './generators/wahl.ts'
import { WERKSTOFF_GENERATORS } from './generators/werkstoff.ts'
import { WERT_GENERATORS } from './generators/wert.ts'
import { KON_MISCONCEPTIONS } from './misconceptions/index.ts'

// Engine von Konstruktion 1 (M15, Themen „kon-…“) für die Oberfläche (ui/courseEngines.ts): die allgemeine Engine für Wissensfragen
// und erzeugte Aufgaben (quiz/topicEngine.ts) wie Werkstoffkunde. Erzeugt sind hier meist keine Rechnungen, sondern Aufgaben zu
// Bildern und Entscheidungen; ihre falschen Antworten tragen dieselben Denkfehler wie die Wissensfragen.

// Jede zweite neue Aufgabe ist eine erzeugte (docs/PLAN-M15.md, „Abwechslung“: Bilder und Entscheidungen tragen das Fach)
export const KON_CALC_SHARE = 0.5
// „Kosten und Wirtschaftlichkeit“ wird in der Klausur gerechnet: dort mehr erzeugte Aufgaben als Wissensfragen. „Montagegerecht
// gestalten“ und „Gestaltung spanend gefertigter Teile“ leben von Bildern, „Biegen“, die Biegeteile und die Schweißteile von Rechnungen und Bildern
const CALC_SHARES: Readonly<Record<string, number>> = { 'kon-additiv': 0.7, 'kon-druckteile': 0.6, 'kon-kosten': 0.7, 'kon-montage': 0.6, 'kon-spanteile': 0.6, 'kon-biegen': 0.7, 'kon-umformteile': 0.6, 'kon-schweissteile': 0.7, 'kon-loeten': 0.6, 'kon-din8580': 0.6, 'kon-grundsaetze': 0.6, 'kon-umformgrundlagen': 0.7 }
export const konCalcShare = (course: string) => CALC_SHARES[course] ?? KON_CALC_SHARE

const GENERATORS: Readonly<Record<string, readonly KonGenerator[]>> = {
  'kon-additiv': [...AM_VERFAHREN_GENERATORS, ...AM_WERKSTOFF_GENERATORS, ...AM_SCHICHT_GENERATORS],
  'kon-druckteile': [...DT_UEBERHANG_GENERATORS, ...DT_LAGE_GENERATORS, ...DT_DETAIL_GENERATORS],
  'kon-biegen': [...BIEGEN_RADIUS_GENERATORS, ...BIEGEN_FEDER_GENERATORS, ...BIEGEN_ZUSCHNITT_GENERATORS],
  'kon-umformgrundlagen': [...UM_EINTEILUNG_GENERATORS, ...UM_WALZEN_GENERATORS, ...UM_GEFUEGE_GENERATORS, ...UM_GRAD_GENERATORS, ...UM_ARBEIT_GENERATORS],
  'kon-umformteile': [...BLECH_MASSE_GENERATORS, ...BLECH_STELLEN_GENERATORS],
  'kon-din8580': [...DIN_HAUPT_GENERATORS, ...DIN_GRUPPEN_GENERATORS, ...DIN_KETTEN_GENERATORS],
  'kon-grundsaetze': [...GERECHT_GENERATORS, ...GRUND_KOSTEN_GENERATORS, ...NACHHALTIG_GENERATORS, ...GRUND_STELLEN_GENERATORS],
  'kon-giessverfahren': [...SANDGUSS_GENERATORS, ...SANDFORM_GENERATORS, ...VERFAHREN_GENERATORS, ...WAHL_GENERATORS],
  'kon-gusswerkstoffe': [...WERKSTOFF_GENERATORS, ...GIESSBARKEIT_GENERATORS],
  'kon-kosten': [...KOSTEN_ARTEN_GENERATORS, ...KOSTEN_GERADEN_GENERATORS, ...KOSTEN_GRENZE_GENERATORS, ...KOSTEN_WAHL_GENERATORS],
  'kon-loeten': [...LOETEN_GENERATORS, ...LOET_SPALT_GENERATORS],
  'kon-montage': [...MONTAGE_LAGEN_GENERATORS, ...MONTAGE_BAUGRUPPE_GENERATORS, ...MONTAGE_FUEGEN_GENERATORS, ...MONTAGE_BAU_GENERATORS],
  'kon-schweissteile': [...SCHWEISS_STELLEN_GENERATORS, ...SCHWEISS_NAHT_GENERATORS, ...SCHWEISS_VERZUG_GENERATORS, ...SCHWEISS_VERGLEICH_GENERATORS],
  'kon-spanteile': [...SPAN_DREHEN_GENERATORS, ...SPAN_GEWINDE_GENERATORS, ...SPAN_ZENTRIER_GENERATORS, ...SPAN_FREISTICH_GENERATORS],
  'kon-produktion': [...WERT_GENERATORS, ...AUSWAHL_GENERATORS],
}
export const KON_CALCS = calcRegistry('kon', GENERATORS as Readonly<Record<string, readonly CalcGenerator[]>>)

const BANKS: readonly QuestionBank[] = [GIESS_BANK, GUSS_BANK, KOSTEN_BANK, MONTAGE_BANK, PRODUKTION_BANK, SPANTEILE_BANK, UMFORM_BANK, BIEGEN_BANK, UMFORMTEILE_BANK, SCHWEISSTEILE_BANK, LOETEN_BANK, DIN_BANK, GRUND_BANK, ADDITIV_BANK, DRUCKTEILE_BANK]

export const KON_TOPICS: readonly QuizTopic[] = BANKS.map((bank) => {
  const { names, why } = KON_MISCONCEPTIONS[bank.course]
  return { bank, misconceptions: names.map((m): Misconception => ({ ...m, why: why[m.id] ?? { detailed: '', short: '' } })) }
})

export const konTopic = (course: string) => KON_TOPICS.find((t) => t.bank.course === course)
export const konGenerators = (course: string): readonly KonGenerator[] => GENERATORS[course] ?? []

export function konCourseEngine(course: string, random: () => number = Math.random): QuizCourseEngine {
  const topic = konTopic(course)
  if (!topic) throw new Error(`Kein Thema ${course} in Konstruktion`)
  return topicEngine(topic, random, { calcs: KON_CALCS, calcShare: konCalcShare(course) })
}
