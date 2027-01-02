import { CHEM_ERROR_RULES } from './chem/errorRules.ts'
import { MISCONCEPTIONS_BY_COURSE } from './chem/misconceptions/index.ts'
import { ERROR_RULES } from './derive/errorRules.ts'
import { PREPARE_MISTAKES } from './derive/prepare.ts'
import { FRACTION_ERROR_RULES } from './fraction/errorRules.ts'
import { POWER_ERROR_RULES } from './powers/errorRules.ts'
import { ROOT_ERROR_RULES } from './roots/errorRules.ts'
import { LOG_ERROR_RULES } from './logs/errorRules.ts'
import { REARRANGE_ERROR_RULES } from './rearrange/errorRules.ts'
import { VECTOR_ERROR_RULES } from './linalg/errorRules.ts'
import { LINE_ERROR_RULES } from './linalg/lineErrorRules.ts'
import { MATRIX_ERROR_RULES } from './linalg/matrixErrorRules.ts'
import { DET_ERROR_RULES } from './linalg/detErrorRules.ts'
import { GAUSS_ERROR_RULES } from './linalg/gaussErrorRules.ts'
import { CRAMER_ERROR_RULES } from './linalg/cramerErrorRules.ts'
import { LGSP_ERROR_RULES } from './linalg/lgspErrorRules.ts'
import { EQS_ERROR_RULES } from './linalg/eqsErrorRules.ts'
import { INV_ERROR_RULES } from './linalg/invErrorRules.ts'
import { MGL_ERROR_RULES } from './linalg/mglErrorRules.ts'
import { LIMIT_ERROR_RULES } from './analysis/limitErrorRules.ts'
import { EDGE_LIMIT_IDS, FUNCTION_ERROR_RULES } from './analysis/functionErrorRules.ts'
import { CURVE_ERROR_RULES } from './curve/curveErrorRules.ts'
import { LAGER_CUT_RULES, LEITER5_CUT_RULES, MECH_ERROR_RULES, MEHRTEILIG5_CUT_RULES, MEHRTEILIG_CUT_RULES } from './mech/errorRules.ts'
import { KRAEFTE_BORROWED, PHYS_ERROR_RULES } from './phys/errorRules.ts'
import { BEWEGUNG_MISCONCEPTIONS } from './phys/misconceptions/bewegung.ts'
import { EINHEITEN_MISCONCEPTIONS } from './phys/misconceptions/einheiten.ts'
import { KRAEFTE_MISCONCEPTIONS } from './phys/misconceptions/kraefte.ts'
import { DIAGRAMME_MISCONCEPTIONS } from './phys/misconceptions/diagramme.ts'
import { WK_ERROR_RULES } from './wk/errorRules.ts'
import { konErrorRulesOf } from './kon/errorRules.ts'
import { ADDITIV_MISCONCEPTIONS } from './kon/misconceptions/additiv.ts'
import { DRUCKTEILE_MISCONCEPTIONS } from './kon/misconceptions/druckteile.ts'
import { BIEGEN_MISCONCEPTIONS } from './kon/misconceptions/biegen.ts'
import { GIESS_MISCONCEPTIONS } from './kon/misconceptions/giessverfahren.ts'
import { GUSS_MISCONCEPTIONS } from './kon/misconceptions/gusswerkstoffe.ts'
import { KOSTEN_MISCONCEPTIONS } from './kon/misconceptions/kosten.ts'
import { MONTAGE_MISCONCEPTIONS } from './kon/misconceptions/montage.ts'
import { PRODUKTION_MISCONCEPTIONS } from './kon/misconceptions/produktion.ts'
import { DIN_MISCONCEPTIONS } from './kon/misconceptions/din8580.ts'
import { GRUND_MISCONCEPTIONS } from './kon/misconceptions/grundsaetze.ts'
import { LOETEN_MISCONCEPTIONS } from './kon/misconceptions/loeten.ts'
import { SCHWEISSTEILE_MISCONCEPTIONS } from './kon/misconceptions/schweissteile.ts'
import { SPANTEILE_MISCONCEPTIONS } from './kon/misconceptions/spanteile.ts'
import { UMFORM_MISCONCEPTIONS } from './kon/misconceptions/umformgrundlagen.ts'
import { UMFORMTEILE_MISCONCEPTIONS } from './kon/misconceptions/umformteile.ts'
import { GRUPPEN_MISCONCEPTIONS } from './wk/misconceptions/gruppen.ts'
import { ZUSTAND_MISCONCEPTIONS } from './wk/misconceptions/zustand.ts'
import { HEBEL_MISCONCEPTIONS } from './wk/misconceptions/hebel.ts'
import { ZUG_MISCONCEPTIONS } from './wk/misconceptions/zug.ts'
import { EIGENSCHAFTEN_MISCONCEPTIONS } from './wk/misconceptions/eigenschaften.ts'

// Typische Fehler aller Themen, mit Namen und Beispiel (für Fortschritt, Lernkarten und gezieltes
// Üben). Die Ids sind über alle Themen eindeutig (Brüche mit der Vorsilbe „frac-", Umstellen mit
// „eq-", Denkfehler bei Wissensfragen mit „chem-mis-", Rechenfehler in Chemie mit „chem-"). Beim Umstellen kommen die Fehler beim
// Zusammenfassen zu einem Bruch aus „Brüche" dazu.

export type NamedError = {
  readonly id: string
  // Text mit $…$-Formeln
  readonly name: string
  // der Fehler als Formel (LaTeX) …
  readonly wrongFormula?: string
  // … oder als falsche Aussage (Text mit Formeln), bei Denkfehlern in Wissensfragen
  readonly wrongText?: string
}

// Fehler der Tätigkeit „Matrizen und Gleichungssysteme“ (M7 ab Schritt 8a), seit M14 Schritt 2 der Themen Matrizen, Determinanten
// und Lineare Gleichungssysteme
const MATRIX_TOPIC_ERRORS: readonly NamedError[] = [...MATRIX_ERROR_RULES, ...DET_ERROR_RULES, ...GAUSS_ERROR_RULES, ...CRAMER_ERROR_RULES, ...LGSP_ERROR_RULES, ...EQS_ERROR_RULES, ...INV_ERROR_RULES, ...MGL_ERROR_RULES].map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula }))

// Fehler der Tätigkeit „Grenzwerte“ (M13 Schritt 3a, Vorsilbe „lim-“), seit M14 Schritt 3 der Themen Grenzwerte von Funktionen,
// Einseitige Grenzwerte und Pole, Regel von L’Hospital; nur bei L’Hospital dazu die beim Ableiten von Zähler und Nenner
const LIMIT_TOPIC_ERRORS: readonly NamedError[] = LIMIT_ERROR_RULES.map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula }))
// Fehler der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1, Vorsilbe „unt-“), seit M14 Schritt 3 der Themen Polynome und
// gebrochen-rationale Funktionen, Tangenten und Linearisierung, Kurvendiskussion
const CURVE_TOPIC_ERRORS: readonly NamedError[] = CURVE_ERROR_RULES.map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula }))
const FUNCTION_TOPIC_ERRORS: readonly NamedError[] = FUNCTION_ERROR_RULES.map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula }))
// Umkehrfunktionen und Grundbegriffe: alle „fkt-“ außer Graph ablesen, dazu die Fehler aus „Grenzwerte“ beim Verhalten am Rand
const INVERSE_TOPIC_ERRORS: readonly NamedError[] = [...FUNCTION_TOPIC_ERRORS.filter((e) => !e.id.startsWith('fkt-gr-')), ...LIMIT_TOPIC_ERRORS.filter((e) => EDGE_LIMIT_IDS.has(e.id))]

// Je Thema (Id aus ui/catalog.ts)
export const ERRORS_BY_COURSE: Readonly<Record<string, readonly NamedError[]>> = {
  // seit M13 Schritt 4a-3 dazu die Fehler beim Umformen vor dem Ableiten (Vorsilbe „umf-“)
  ableiten: [...ERROR_RULES, ...PREPARE_MISTAKES.map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula }))],
  // seit M14 Schritt 5a drei Themen aus „Terme umformen“: Bruchrechnung mit den Fehlern der Bruch-Engine („frac-“; sie kommen auch in
  // Brüchen mit Wurzeln, e und ln vor und zählen dort zur Bruchrechnung, dem Handwerkszeug), Potenzen und Wurzeln mit den Potenzgesetzen
  // („pot-“, M13 Schritt 5c-2a) und Wurzelgesetzen („wg-“, 5c-2b), Logarithmen mit den Logarithmengesetzen („log-“, 5c-3a)
  brueche: FRACTION_ERROR_RULES,
  'potenzen-wurzeln': [...POWER_ERROR_RULES, ...ROOT_ERROR_RULES].map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  logarithmen: LOG_ERROR_RULES.map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  vektoren: VECTOR_ERROR_RULES.map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  // Geraden und Ebenen (M7 Schritt 6): eigene Fehler und die aus „Vektoren“, die dort mitrechnen (Verbindungsvektor, Kreuzprodukt, Länge)
  geraden: [...LINE_ERROR_RULES, ...VECTOR_ERROR_RULES].map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  // Matrizen und Gleichungssysteme (M7 Schritt 8a): eigene Fehler mit Vorsilbe „mat-“, seit Schritt 9a die Determinanten mit „det-“, seit 10a Gauß mit „gauss-“, seit 11a Cramer mit „cramer-“, seit 11b Gleichungssysteme mit Parameter mit „lgsp-“, seit 10c Einsetzen, Gleichsetzen, Addieren mit „eqs-“, seit 12a die Inverse mit „inv-“, seit 12b Matrizengleichungen mit „mgl-“
  matrizen: MATRIX_TOPIC_ERRORS,
  // seit M14 Schritt 2 eigene Themen aus derselben Tätigkeit: dieselbe Liste, weil die Rechenwege die Fehler der anderen Bausteine
  // mitbenutzen (Determinanten bei Cramer und der Inversen, Gauß beim Gauß-Jordan-Verfahren); genauer mit M14-7
  determinanten: MATRIX_TOPIC_ERRORS,
  gleichungssysteme: MATRIX_TOPIC_ERRORS,
  // Grenzwerte (M13 Schritt 3a), seit M14 Schritt 3 drei Themen mit derselben Liste „lim-“ (genauer mit M14-7); abgeleitet wird
  // nur bei L’Hospital
  grenzwerte: LIMIT_TOPIC_ERRORS,
  einseitig: LIMIT_TOPIC_ERRORS,
  hospital: [...LIMIT_TOPIC_ERRORS, ...ERROR_RULES],
  // Funktionen (M13 Schritt 5a-1): Fehler mit Vorsilbe „fkt-“; seit M14 Schritt 4 vier Themen, getrennt nach Vorsilben: Graph
  // ablesen („fkt-gr-“) in Trigonometrische, Arkus- und Hyperbelfunktionen, davon die Exponentialfunktion („fkt-gr-ex-“) in Exponential-
  // und Logarithmusfunktionen, alle übrigen in Umkehrfunktionen (Id `funktionen`) und Grundbegriffe (gemeinsamer Baustein „bereiche“),
  // dort dazu die Fehler aus „Grenzwerte“ beim Verhalten am Rand
  funktionen: INVERSE_TOPIC_ERRORS,
  grundbegriffe: INVERSE_TOPIC_ERRORS,
  'exp-log': FUNCTION_TOPIC_ERRORS.filter((e) => e.id.startsWith('fkt-gr-ex-')),
  'trig-funktionen': FUNCTION_TOPIC_ERRORS.filter((e) => e.id.startsWith('fkt-gr-') && !e.id.startsWith('fkt-gr-ex-')),
  // Funktion untersuchen (M13 Schritt 6a-1), seit M14 Schritt 3 drei Themen mit derselben Liste (genauer mit M14-7)
  untersuchen: CURVE_TOPIC_ERRORS,
  'rationale-funktionen': CURVE_TOPIC_ERRORS,
  tangenten: CURVE_TOPIC_ERRORS,
  // Lagerkräfte (M11 Schritt 1a): Fehler mit Vorsilbe „tm-“; seit Schritt 2d-3 dazu die Fehler beim Freischneiden, die im ersten
  // Schritt ab Stufe 3 vorkommen, seit Schritt 3b die beim Trennen im Gelenk (Baustein „Mehrteilig mit Gelenk“)
  'tm-lager': MECH_ERROR_RULES.filter((r) => (!r.id.startsWith('tm-frei-') && !r.id.startsWith('tm-fachwerk-')) || LAGER_CUT_RULES.includes(r.id) || MEHRTEILIG_CUT_RULES.includes(r.id) || MEHRTEILIG5_CUT_RULES.includes(r.id) || LEITER5_CUT_RULES.includes(r.id)).map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  // Fachwerke (M11 Schritt 5a): Fehler mit Vorsilbe „tm-fachwerk-“
  'tm-fachwerk': MECH_ERROR_RULES.filter((r) => r.id.startsWith('tm-fachwerk-')).map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  // Freischneiden (M11 Schritt 2a): Fehler mit Vorsilbe „tm-frei-“
  'tm-frei': MECH_ERROR_RULES.filter((r) => r.id.startsWith('tm-frei-')).map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  umstellen: [...REARRANGE_ERROR_RULES, ...FRACTION_ERROR_RULES.filter((r) => r.step === 'combine' || r.step === 'expand')],
  // Physik (M10): Denkfehler der Wissensfragen „phys-mis-“ (als Aussage) und Rechenfehler „phys-“ (als Formel) je Tätigkeit
  'phys-einheiten': [
    ...EINHEITEN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...PHYS_ERROR_RULES.filter((r) => r.course === 'phys-einheiten').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  // seit Schritt 2a-1; dazu die Fehler beim Umrechnen aus „Einheiten und Messwerte“, die in Bewegungen vorkommen
  'phys-bewegung': [
    ...BEWEGUNG_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...PHYS_ERROR_RULES.filter((r) => r.course === 'phys-bewegung' || r.id === 'phys-zeit-dezimal' || r.id === 'phys-vorsatz-falsch').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  // seit Schritt 3a-1
  'phys-kraefte': [
    ...KRAEFTE_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    // seit 3a-2 dazu die Fehler aus den Bewegungen und Einheiten, die in „Kraft und Beschleunigung“ vorkommen
    ...PHYS_ERROR_RULES.filter((r) => r.course === 'phys-kraefte' || KRAEFTE_BORROWED.includes(r.id)).map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  // seit Schritt 4a-1
  'phys-diagramme': [
    ...DIAGRAMME_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...PHYS_ERROR_RULES.filter((r) => r.course === 'phys-diagramme').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  // Konstruktion 1 (M15): Denkfehler „kon-mis-“, auch in den erzeugten Aufgaben
  'kon-giessverfahren': GIESS_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
  'kon-gusswerkstoffe': GUSS_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
  'kon-produktion': PRODUKTION_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
  // seit Schritt 2 mit Rechenfehlern „kon-“ (als Formel)
  'kon-kosten': [
    ...KOSTEN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-kosten').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-montage': [
    ...MONTAGE_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-montage').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-spanteile': [
    ...SPANTEILE_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-spanteile').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-biegen': [
    ...BIEGEN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-biegen').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-umformgrundlagen': [
    ...UMFORM_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-umformgrundlagen').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-umformteile': [
    ...UMFORMTEILE_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-umformteile').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-additiv': [
    ...ADDITIV_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-additiv').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-druckteile': [
    ...DRUCKTEILE_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-druckteile').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-schweissteile': [
    ...SCHWEISSTEILE_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...konErrorRulesOf('kon-schweissteile').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'kon-din8580': DIN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
  'kon-grundsaetze': GRUND_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
  'kon-loeten': LOETEN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
  // Werkstoffkunde (M5): Denkfehler der Wissensfragen „wk-mis-“ (als Aussage) und Rechenfehler „wk-“ (als Formel) je Thema
  'wk-gruppen': [
    ...GRUPPEN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...WK_ERROR_RULES.filter((r) => r.course === 'wk-gruppen').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'wk-zustandsdiagramme': [
    ...ZUSTAND_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...WK_ERROR_RULES.filter((r) => r.course === 'wk-zustandsdiagramme').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'wk-hebelgesetz': [
    ...HEBEL_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...WK_ERROR_RULES.filter((r) => r.course === 'wk-hebelgesetz').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  'wk-zugversuch': [
    ...ZUG_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...WK_ERROR_RULES.filter((r) => r.course === 'wk-zugversuch').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  // Eigenschaften und Kennwerte (Schritt 5a-1, Rechnungen seit 5a-2)
  'wk-eigenschaften': [
    ...EIGENSCHAFTEN_MISCONCEPTIONS.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
    ...WK_ERROR_RULES.filter((r) => r.course === 'wk-eigenschaften').map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
  ],
  // Chemie: Denkfehler der Wissensfragen (als Aussage) und Rechenfehler (als Formel)
  ...Object.fromEntries(
    Object.entries(MISCONCEPTIONS_BY_COURSE).map(([course, list]) => [
      course,
      [
        ...list.map(({ id, name, wrongText }) => ({ id, name, wrongText })),
        ...CHEM_ERROR_RULES.filter((r) => r.course === course).map(({ id, name, wrongFormula }) => ({ id, name, wrongFormula })),
      ],
    ]),
  ),
}

const ALL = Object.values(ERRORS_BY_COURSE).flat()

export function findError(id: string): NamedError | undefined {
  return ALL.find((e) => e.id === id)
}

export const isErrorOf = (course: string, id: string) => ERRORS_BY_COURSE[course]?.some((e) => e.id === id) ?? false
