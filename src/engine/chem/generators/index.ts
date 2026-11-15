import { calcForm, calcRegistry } from '../../quiz/calc.ts'
import { ELEKTRONEN_GENERATORS } from './elektronen.ts'
import { GLEICHUNGEN_GENERATORS } from './gleichungen.ts'
import { LIGHT_GENERATORS } from './light.ts'
import { LOESUNGEN_GENERATORS } from './loesungen.ts'
import { METALLE_GENERATORS } from './metalle.ts'
import { MOLEKUELE_GENERATORS } from './molekuele.ts'
import { PARTICLE_GENERATORS } from './particles.ts'
import { PSE_GENERATORS } from './pse.ts'
import { TREND_GENERATORS } from './trends.ts'
import { MWG_GENERATORS } from './mwg.ts'
import { ENERGIE_GENERATORS } from './energie.ts'
import { SALZE_GENERATORS } from './salze.ts'
import { STOFFMENGE_GENERATORS } from './stoffmenge.ts'
import { UMSATZ_GENERATORS } from './umsatz.ts'
import { ZMK_GENERATORS } from './zmk.ts'
import type { ChemGenerator } from './shared.ts'

export type { CalcRegistry } from '../../quiz/calc.ts'

// Erzeugte Rechnungen je Chemie-Thema (Aufgabennummern 10000 bis 499999, quiz/numbers.ts). Die Nummer
// wählt mit festem Zufall die Rechenart (nach ihrem Anteil in der Stufe) und die Aufgabe: gleiche
// Nummer, gleiche Aufgabe. Kommt in einer Stufe eine Rechenart dazu, können Nummern dieser Stufe eine
// andere Aufgabe ergeben; Nummern der übrigen Stufen bleiben.

const GENERATORS: Readonly<Record<string, readonly ChemGenerator[]>> = {
  'chem-atombau': [...PARTICLE_GENERATORS, ...LIGHT_GENERATORS],
  'chem-stoffmenge': [...STOFFMENGE_GENERATORS, ...UMSATZ_GENERATORS],
  'chem-gleichungen': GLEICHUNGEN_GENERATORS,
  'chem-loesungen': LOESUNGEN_GENERATORS,
  'chem-ionen': SALZE_GENERATORS,
  'chem-molekuele': MOLEKUELE_GENERATORS,
  'chem-zmk': ZMK_GENERATORS,
  'chem-metalle': METALLE_GENERATORS,
  'chem-elektronen': ELEKTRONEN_GENERATORS,
  'chem-pse': PSE_GENERATORS,
  'chem-trends': TREND_GENERATORS,
  'chem-mwg': MWG_GENERATORS,
  'chem-energie': ENERGIE_GENERATORS,
}

export const CHEM_CALCS = calcRegistry('chem', GENERATORS)

// Rechenarten eines Themas in einer Stufe
export const generatorsOf = CHEM_CALCS.generatorsOf

// Rechenart hinter einer Nummer (ohne die Aufgabe zu bauen); null, wenn die Stufe keine hat
export const generatorOf = CHEM_CALCS.generatorOf

// Aufgabe hinter einer Nummer; null, wenn die Stufe keine Rechnung hat. focus: Dieser Rechenfehler
// steht sicher unter den Antworten, wo er vorkommt.
export const generatedCalc = CHEM_CALCS.generatedCalc

// Form für die Abwechslung (tasks/variety.ts, quiz/calc.ts)
export { calcForm }
