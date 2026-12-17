import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { kappaOf, metalById, otherMaterialById } from '../materials.ts'
import { type PropertyQuantity, deNumber, propertyFigureId } from '../propertyBars.ts'

// Gemeinsames der Fragen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-1, bank/eigenschaften*.ts): Bausteine der
// Fragen, Karten, Bilder und alle Zahlen, die in Fragen vorkommen. Die Zahlen rechnet dieser Teil aus der Kennwerttabelle
// (materials.ts), nie von Hand; stimmt eine Annahme einer Frage nicht mehr, bricht das Laden mit einer Meldung ab.

export const T = String.raw
export const KAPITEL = 'Skript Kapitel 2'
// freie Elektronen als Träger der Leitung kommen erst mit der metallischen Bindung in Kapitel 3
export const KAPITEL_3 = 'Skript Kapitel 3'
export const ERGAENZUNG = 'Ergänzung'

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
export const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
export const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
export const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
export const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })
export const why = (detailed: string, short: string): Explanation => ({ detailed, short })

// Lernkarten des Themas (explain/wkCards.ts)
export const GRUPPEN_KARTE = ['wk-ek-gruppen']
export const MECH_KARTE = ['wk-ek-mechanisch']
export const DICHTE_KARTE = ['wk-ek-dichte']
export const AUSDEHNUNG_KARTE = ['wk-ek-ausdehnung']
export const ELEKTRISCH_KARTE = ['wk-ek-elektrisch']
export const WAERME_KARTE = ['wk-ek-waerme']

// Bilder „Kennwert-Balken“ (propertyBars.ts)
export const DICHTE_METALLE = propertyFigureId('dichte', ['Cu', 'Fe', 'Ti', 'Al', 'Mg'])
export const DICHTE_WASSER = propertyFigureId('dichte', ['Al', 'pvc', 'pa', 'pe', 'pp'], true)
export const DICHTE_KLASSEN = propertyFigureId('dichte', ['Cu', 'Fe', 'Ti', 'al2o3', 'Al', 'Mg', 'pvc', 'pe'], true)
export const DICHTE_WOLFRAM = propertyFigureId('dichte', ['W', 'Cu', 'Fe', 'Al', 'Mg'])
export const AUSDEHNUNG_METALLE = propertyFigureId('ausdehnung', ['Mg', 'Al', 'Cu', 'Fe', 'Ti'])
export const AUSDEHNUNG_KUNSTSTOFF = propertyFigureId('ausdehnung', ['pe', 'pvc', 'Al', 'Cu', 'Fe'])
export const AUSDEHNUNG_KLASSEN = propertyFigureId('ausdehnung', ['pe', 'pvc', 'Mg', 'Al', 'Cu', 'Fe', 'al2o3', 'invar'])
export const LEITUNG_METALLE = propertyFigureId('leitfaehigkeit', ['Cu', 'Al', 'Mg', 'Fe', 'Ti'])
export const LEITUNG_ISOLATOR = propertyFigureId('leitfaehigkeit', ['Cu', 'Al', 'Fe', 'pvc', 'al2o3'])
export const WAERME_METALLE = propertyFigureId('waerme', ['Cu', 'Al', 'Mg', 'Fe', 'Ti'])
export const WAERME_KLASSEN = propertyFigureId('waerme', ['Cu', 'Al', 'Fe', 'edelstahl', 'al2o3', 'glas', 'holz', 'pe'])
export const WAERME_STAHL = propertyFigureId('waerme', ['Cu', 'Al', 'Fe', 'edelstahl', 'pe'])
// genau die Werkstoffe einer Frage zum Ordnen (der Test prüft, dass Bild und Reihenfolge zusammenpassen)
export const DICHTE_ORDNEN_ALLE = propertyFigureId('dichte', ['Cu', 'Fe', 'al2o3', 'Al', 'pvc', 'pe'], true)
export const WAERME_ORDNEN_KLASSEN = propertyFigureId('waerme', ['Cu', 'Al', 'Fe', 'al2o3', 'glas', 'pe'])
export const DICHTE_ORDNEN_KLEIN = propertyFigureId('dichte', ['Pb', 'Fe', 'Ti', 'glas', 'pa', 'pp'], true)
export const AUSDEHNUNG_ORDNEN_KLEIN = propertyFigureId('ausdehnung', ['pe', 'Al', 'Cu', 'Fe', 'al2o3', 'invar'])

// Zahl mit Komma für Text (1.58 → „1,6“ bei einer Nachkommastelle)
export const deText = (x: number, digits = 0) => x.toFixed(digits).replace('.', ',')

const metal = (id: string) => {
  const m = metalById(id)
  if (!m) throw new Error(`Kein Metall ${id} in der Kennwerttabelle`)
  return m
}
const other = (id: string) => {
  const m = otherMaterialById(id)
  if (!m) throw new Error(`Kein Werkstoff ${id} in der Kennwerttabelle`)
  return m
}
// Wert einer Größe aus der Kennwerttabelle (wie im Bild „Kennwert-Balken“)
function valueOf(quantity: PropertyQuantity, id: string): number {
  const m = metalById(id)
  if (m) return quantity === 'dichte' ? Number(m.density) : quantity === 'ausdehnung' ? Number(m.alpha) : quantity === 'waerme' ? Number(m.lambda) : kappaOf(m)
  const o = other(id)
  const raw = quantity === 'dichte' ? o.density : quantity === 'ausdehnung' ? o.alpha : quantity === 'waerme' ? o.lambda : undefined
  if (raw === undefined) throw new Error(`Kein Wert ${quantity} für ${id}`)
  return Number(raw)
}
// … als Zahl für eine Formel mit drei gültigen Ziffern wie im Bild (8{,}96; 59{,}5; 401)
export const kw = (quantity: PropertyQuantity, id: string) => deNumber(valueOf(quantity, id)).replace(',', '{,}')

const density = (id: string) => Number(metal(id).density)
// spezifischer Widerstand in Ω·mm²/m wie in der Tabelle, für eine Formel (0{,}0168)
export const rhoElTex = (id: string) => metal(id).rhoEl.replace('.', '{,}')
const rhoEl = (id: string) => Number(metal(id).rhoEl)
const alpha = (id: string) => Number(metal(id).alpha)
const lambda = (id: string) => Number(metal(id).lambda)
const check = (ok: boolean, text: string) => {
  if (!ok) throw new Error(`Eigenschaften und Kennwerte: ${text}`)
}

// Keramik etwa halb so dicht wie Eisen (Frage 111), Aluminium leitet Wärme über tausendmal so gut wie Holz (Frage 123)
check(Math.abs(valueOf('dichte', 'al2o3') / valueOf('dichte', 'Fe') - 0.5) < 0.05, 'Aluminiumoxid etwa halb so dicht wie Eisen')
check(valueOf('waerme', 'Al') / valueOf('waerme', 'holz') > 1000, 'Aluminium über tausendmal so gut wie Holz')
// Stahl fast achtmal so dicht wie Wasser (Frage 309)
check(valueOf('dichte', 'Fe') > 7.5 && valueOf('dichte', 'Fe') < 8, 'Eisen fast achtmal so dicht wie Wasser')

// Würfel gleicher Größe aus Wolfram und Magnesium: Verhältnis der Massen = Verhältnis der Dichten (Frage 208)
export const W_MG_RATIO = Math.round(density('W') / density('Mg'))
export const W_MG_DIFFERENCE = Math.round(density('W') - density('Mg'))
check(W_MG_RATIO === 11 && W_MG_DIFFERENCE === 18, 'Wolfram und Magnesium wie in Frage 208')

// Kupfer gegen Aluminium (Fragen 209, 310)
export const CU_AL_DENSITY = deText(density('Cu') / density('Al'), 1)
// Kupfer durch Aluminium ersetzen, gleiches Volumen (Karte „Dichte“): Anteil der alten Masse in Prozent
export const CU_AL_SHARE = Math.round((density('Al') / density('Cu')) * 100)
export const CU_AL_DIFFERENCE = deText(density('Cu') - density('Al'), 1)
check(CU_AL_DENSITY === '3,3', 'Kupfer etwa 3,3-mal so dicht wie Aluminium')

// Eisen durch Aluminium ersetzen, gleiches Volumen (Frage 308): Ersparnis bezogen auf Eisen und die typischen Fehler
const FE = density('Fe')
const AL = density('Al')
export const FE_AL = {
  saving: Math.round(((FE - AL) / FE) * 100),
  newBase: Math.round(((FE - AL) / AL) * 100),
  share: Math.round((AL / FE) * 100),
  factor: Math.round((FE / AL) * 100),
  difference: deText(FE - AL, 2),
}
check(FE_AL.saving === 66 && FE_AL.newBase === 191 && FE_AL.share === 34 && FE_AL.factor === 291, 'Eisen gegen Aluminium wie in Frage 308')

// Leiter aus Aluminium statt Kupfer bei gleicher Länge und gleichem Widerstand (Fragen 218, 219, 318, 319):
// Querschnitt wächst mit ρ_el, Masse mit ρ_el · Dichte
const AREA = rhoEl('Al') / rhoEl('Cu')
const MASS = AREA * (AL / density('Cu'))
export const CU_AL_LEITER = {
  area: deText(AREA, 1),
  areaInverse: deText(1 / AREA, 2),
  areaPercent: Math.round((AREA - 1) * 100),
  areaPlusPercent: Math.round(AREA * 100),
  densityRatio: deText(density('Cu') / AL, 1),
  massShare: Math.round(MASS * 100),
  massSaving: Math.round((1 - MASS) * 100),
  massOnlyDensity: Math.round((1 - AL / density('Cu')) * 100),
  massNewBase: Math.round((1 / MASS - 1) * 100),
}
check(CU_AL_LEITER.area === '1,6' && CU_AL_LEITER.areaInverse === '0,63' && CU_AL_LEITER.areaPercent === 58 && CU_AL_LEITER.areaPlusPercent === 158, 'Querschnitt wie in Frage 318')
check(CU_AL_LEITER.massShare === 48 && CU_AL_LEITER.massSaving === 52 && CU_AL_LEITER.massOnlyDensity === 70 && CU_AL_LEITER.massNewBase === 110, 'Masse wie in Frage 319')
// Frage 219: „etwa halb so schwer“
check(Math.abs(MASS - 0.5) < 0.05, 'Aluminiumleiter etwa halb so schwer')

// Aluminium dehnt sich etwa doppelt so stark wie Eisen (Frage 216 und Karte)
export const AL_FE_ALPHA = Math.round(alpha('Al') / alpha('Fe'))
check(AL_FE_ALPHA === 2, 'Aluminium dehnt sich etwa doppelt so stark wie Eisen')
// Kunststoff etwa zehnmal so stark wie Metall (Frage 115): PE gegen Eisen über 10, PVC gegen Aluminium über 3
check(Number(other('pe').alpha) / alpha('Fe') > 10 && Number(other('pvc').alpha) / alpha('Al') > 3, 'Kunststoff dehnt sich viel stärker als Metall')

// Edelstahl leitet Wärme nicht einmal ein Fünftel so gut wie Eisen (Frage 224), Kupfer über das Zwanzigfache von Edelstahl
const EDELSTAHL_SHARE = Number(other('edelstahl').lambda) / lambda('Fe')
check(EDELSTAHL_SHARE < 0.2 && EDELSTAHL_SHARE > 1 / 7, 'Edelstahl knapp unter einem Fünftel von Eisen')
check(lambda('Cu') / Number(other('edelstahl').lambda) > 20, 'Kupfer über das Zwanzigfache von Edelstahl')

// Temperaturen der Fragen 214 und 323
export const HEAT_FROM = 20
export const HEAT_TO = 70
export const ROOM_CELSIUS = 27
export const ROOM_KELVIN = Math.round(ROOM_CELSIUS + 273.15)
check(ROOM_KELVIN === 300, 'Raumtemperatur 300 K')
