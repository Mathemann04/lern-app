import type { PrepareKind } from '../derive/prepare.ts'
import { RULES, type RuleId } from '../derive/rules.ts'
import { key, subterms } from '../expr/compare.ts'
import {
  type Equation,
  type Expr,
  E,
  PI,
  add,
  eq,
  isEquation,
  cos,
  div,
  exp,
  fn,
  ln,
  log,
  mul,
  mulDot,
  neg,
  num,
  pow,
  root,
  sin,
  sqrt,
  sub,
  tan,
  x,
  y,
} from '../expr/types.ts'
import { type FractionTask, taskExpr } from '../fraction/task.ts'
import type { Level } from '../tasks/taskNumber.ts'
import type { RearrangeTask } from '../rearrange/task.ts'
import { ATOMBAU_CARDS } from './chem/atombauCards.ts'
import { GLEICHUNGEN_CARDS } from './chem/gleichungenCards.ts'
import { IONEN_CARDS } from './chem/ionenCards.ts'
import { MOLEKUELE_CARDS } from './chem/molekueleCards.ts'
import { ZMK_CARDS } from './chem/zmkCards.ts'
import { METALLE_CARDS } from './chem/metalleCards.ts'
import { ELEKTRONEN_CARDS } from './chem/elektronenCards.ts'
import { PSE_CARDS } from './chem/pseCards.ts'
import { TRENDS_CARDS } from './chem/trendsCards.ts'
import { MWG_CARDS } from './chem/mwgCards.ts'
import { ENERGIE_CARDS } from './chem/energieCards.ts'
import { LOESUNGEN_CARDS } from './chem/loesungenCards.ts'
import { STOFFMENGE_CARDS } from './chem/stoffmengeCards.ts'
import { FRACTION_CARD_LIST } from './fractionCards.ts'
import { REARRANGE_CARD_LIST } from './rearrangeCards.ts'
import { VECTOR_CARD_LIST } from './vectorCards.ts'
import { LINE_CARD_LIST } from './lineCards.ts'
import { MATRIX_CARD_LIST } from './matrixCards.ts'
import { DET_CARD_LIST } from './detCards.ts'
import { GAUSS_CARD_LIST } from './gaussCards.ts'
import { CRAMER_CARD_LIST } from './cramerCards.ts'
import { LGSP_CARD_LIST } from './lgspCards.ts'
import { EQS_CARD_LIST } from './eqsCards.ts'
import { INV_CARD_LIST } from './invCards.ts'
import { MGL_CARD_LIST } from './mglCards.ts'
import { LIMIT_CARD_LIST } from './limitCards.ts'
import { FUNCTION_CARD_LIST } from './functionCards.ts'
import { POWER_CARD_LIST } from './powerCards.ts'
import { ROOT_CARD_LIST } from './rootCards.ts'
import { LOG_CARD_LIST } from './logCards.ts'
import { CURVE_CARD_LIST } from './curveCards.ts'
import { MECH_CARD_LIST } from './mechCards.ts'
import { PHYS_CARD_LIST } from './physCards.ts'
import { WK_CARD_LIST } from './wkCards.ts'
import { KON_CARD_LIST } from './konCards.ts'
import type { MechBlock } from '../mech/frameTasks.ts'
import type { PartsBlock } from '../mech/freeBodyParts.ts'
import type { MODELL_BLOCK } from '../mech/thingTasks.ts'
import type { BESTIMMT_BLOCK } from '../mech/bestimmtTasks.ts'
import type { FachwerkBlock } from '../mech/trussTasks.ts'
import type { AUSNAHME_BLOCK } from '../mech/ausnahmeTasks.ts'
import type { MEHRTEILIG_BLOCK } from '../mech/gelenkTasks.ts'
import type { LimitBlock, LimitKind } from '../analysis/limitTasks.ts'
import type { InverseFamily } from '../analysis/inverseTasks.ts'
import type { PowerFamily } from '../powers/tasks.ts'
import type { RootFamily } from '../roots/tasks.ts'
import type { LogFamily } from '../logs/tasks.ts'
import type { CurveQuestion } from '../curve/curveTasks.ts'
import type { TangentFamily } from '../curve/tangentFns.ts'
import type { TangentKind } from '../curve/tangentTasks.ts'
import type { DiscFamily } from '../curve/discFns.ts'
import type { DiscQuestion } from '../curve/discTasks.ts'
import type { VectorKind } from '../linalg/vectorTasks.ts'
import { WHEN_NEEDED } from './texts.ts'

// Lernkarten: je Regel die Formel, ein Merksatz, wann man sie braucht, Beispiele und die
// typischen Fehler dazu. Die Beispiele rechnet die Engine (example.ts), nicht die Karte.
// Texte mit Formeln im Format von richText.ts. Die Karten liegen in Ordnern nach Themen
// (Ableiten hier, Terme umformen in fractionCards.ts, Gleichungen lösen in rearrangeCards.ts, Chemie je
// Thema in chem/); spätere Themen bekommen eigene Ordner. Chemie-Karten sind Wissenskarten: ihre
// Beispiele stehen als Text da (ChemCardExample), Formeln dürfen fehlen.

export type Topic = {
  // Teil der Adresse, z. B. #/karten/ableitungen
  readonly id: string
  readonly title: string
  readonly description: string
}

export const TOPICS: readonly Topic[] = [
  { id: 'ableitungen', title: 'Ableiten', description: 'Von der Potenzregel bis zum impliziten Ableiten' },
  // Namen seit M13 Schritt 5c-1 wie die Tätigkeiten (vorher „Brüche“ und „Gleichungen umstellen“); die Ids bleiben
  // seit M14 Schritt 5a der gemeinsame Ordner von Bruchrechnung, Potenzen und Wurzeln, Logarithmen (bis M14-7)
  { id: 'brueche', title: 'Terme umformen', description: 'Kürzen, erweitern, Hauptnenner, mal und geteilt, zerlegen, Doppelbrüche, Potenz-, Wurzel- und Logarithmengesetze' },
  // seit M14 Schritt 5a „Gleichungen“ wie das Thema (vorher „Gleichungen lösen“)
  { id: 'umstellen', title: 'Gleichungen', description: 'Gegenrechnung, Rüberbringen, Variable im Nenner, Ausklammern' },
  { id: 'vektoren', title: 'Vektoren', description: 'Rechnen, Länge, Skalarprodukt, Projektion, Kräfte, Kreuzprodukt, Spatprodukt, Basis' },
  { id: 'geraden', title: 'Geraden und Ebenen', description: 'Parameterform, Punktprobe, Koordinatenform, Hessesche Normalform, Spurpunkte, Lage, Abstände, Schnittwinkel' },
  { id: 'matrizen', title: 'Matrizen und Gleichungssysteme', description: 'Format, Summe und Vielfache, Transponierte, Produkt mit Falk-Schema, Matrix mal Vektor, vertauschbar, Determinanten, Gauß-Verfahren, Einsetzen, Gleichsetzen und Addieren, Cramersche Regel, Gleichungssysteme mit Parameter und Rang, Inverse, Matrizengleichungen' },
  { id: 'funktionen', title: 'Funktionen', description: 'Umkehrfunktion, auflösen von außen nach innen, e-Funktion und Logarithmus, Wurzeln, Monotonie, Definitionsbereich und Wertemenge' },
  { id: 'grenzwerte', title: 'Grenzwerte', description: 'Einsetzen, kürzen, L’Hospital, null mal unendlich, unendlich minus unendlich, eins hoch unendlich, einseitige Grenzwerte' },
  // M13 Schritt 6a-1
  { id: 'untersuchen', title: 'Funktion untersuchen', description: 'Zähler und Nenner zerlegen, Definitionsbereich, kürzen, hebbare Lücken und Pole mit Ordnung, Nullstellen mit Ordnung, Vorzeichenschema, Asymptoten, Polynomdivision, Tangenten' },
  { id: 'mechanik', title: 'Technische Mechanik', description: 'Freischneiden, Gleichgewicht, Moment, Lager, schräge Kräfte, Streckenlasten, Fachwerke' },
  { id: 'phys-einheiten', title: 'Physik: Einheiten und Messwerte', description: 'Einheiten umrechnen, Flächen und Volumen, Zeit und Winkel, Vorsätze, Rechnen mit Zehnerpotenzen, SI-Basiseinheiten, Einheit einer Formel, Temperatur' },
  { id: 'phys-bewegung', title: 'Physik: Bewegungen', description: 'Gleichförmige Bewegung, Ortsfunktion auf einer Achse, mittlere Geschwindigkeit, Beschleunigen und Bremsen, Anhalteweg, Faktorfragen, freier Fall, senkrechter Wurf, quadratische Gleichung in der Zeit, Einholen und Treffen, Bewegung in Abschnitten, Fahrt mit zwei Grenzen, Ortsfunktion ableiten, Geschwindigkeit integrieren, Umkehrpunkt, Messpunkte' },
  { id: 'phys-diagramme', title: 'Physik: Diagramme', description: 'x-t-, v-t- und a-t-Diagramme lesen, Steigung als Geschwindigkeit oder Beschleunigung, Fläche unter der Kurve als Verschiebung oder Änderung der Geschwindigkeit, Flächen unter der Zeitachse, Weg und Verschiebung, Anfangswert, mittlere Geschwindigkeit, über das Diagramm hinaus rechnen' },
  { id: 'phys-kraefte', title: 'Physik: Kräfte', description: 'Freikörperbild, Kräfte an Berührstellen, Gewichtskraft, Normalkraft, Reibung, Seilkraft, Newtons Axiome, resultierende Kraft, Kraft und Gegenkraft, Kraft und Beschleunigung, Brems- und Antriebskraft, Fahrwiderstand, Masse und Gewichtskraft, Gravitationsgesetz, Fallbeschleunigung anderer Himmelskörper, Kräfteparallelogramm, Kraft zerlegen, Seilkräfte, Umlenkrolle, Körper über eine Rolle, Kette von Körpern, Haften oder Gleiten, Hookesches Gesetz, Kennlinie, Ersatzfeder, Federn parallel und in Reihe, schiefe Ebene, Hangabtrieb, Neigung aus Maßen, Grenzwinkel, Gleiten auf der Schräge, Kraft am Hang, Haft-, Gleit- und Rollreibung, Reibung bei wachsender Zugkraft, Bremsen mit ABS, schräg gezogen oder gedrückt, Aufzug und Waage, Seilkraft am Aufzug, Gegengewicht, Fangvorrichtung, Trägheitskraft, d’Alembert, Lot im Fahrzeug, Ladung sichern, Kreisbewegung, Zentripetalkraft, Umlaufzeit und Drehzahl, Zentrifugalkraft, Kurvenfahrt, Drehscheibe' },
  { id: 'wk-gruppen', title: 'Werkstoffkunde: Werkstoffgruppen', description: 'Baum der Werkstoffgruppen, drei Einteilungen, Leicht- und Schwermetalle, Bronze, Zeitalter, Werkstoffwahl' },
  { id: 'wk-eigenschaften', title: 'Werkstoffkunde: Eigenschaften und Kennwerte', description: 'Vier Gruppen von Eigenschaften, Festigkeit, Härte, Elastizität, Zähigkeit, Dichte, Wärmeausdehnung, elektrische Leitfähigkeit, Wärmeleitung' },
  { id: 'wk-zustandsdiagramme', title: 'Werkstoffkunde: Zustandsdiagramme lesen', description: 'Felder und Linien, Konode, Typen von Zweistoffsystemen' },
  { id: 'wk-hebelgesetz', title: 'Werkstoffkunde: Hebelgesetz und Gefüge', description: 'Hebelarme, Anteile und Massen der Phasen, Gefügeanteile' },
  { id: 'wk-zugversuch', title: 'Werkstoffkunde: Zugversuch', description: 'Spannung, Dehnung, Hookesches Gesetz, Kennwerte und Bereiche der σ-ε-Kurve, Dehngrenze' },
  { id: 'kon-din8580', title: 'Konstruktion: Einteilung nach DIN 8580', description: 'Sechs Hauptgruppen, Zusammenhalt schaffen, beibehalten, vermindern oder vermehren, Gruppen beim Umformen, Trennen und Fügen, Prozessketten, erst härten, dann schleifen' },
  { id: 'kon-grundsaetze', title: 'Konstruktion: Grundsätze des Gestaltens', description: 'Anforderungen und Zielkonflikte, wer die Kosten festlegt, Zielkosten, Toleranzen und Flächen, Langloch, Rangfolge am Lebensende, nachhaltige Prinzipien' },
  { id: 'kon-produktion', title: 'Konstruktion: Produktion und Verfahrenswahl', description: 'Wert über der Zeit, Durchlaufzeit verkürzen, Anlässe und Ablauf der Auswahl, Stückzahl und Werkzeugkosten, Zeit, Kosten und Qualität' },
  { id: 'kon-kosten', title: 'Konstruktion: Kosten', description: 'Fixkosten und variable Kosten, Abschreibung, kalkulatorischer Zins, Kosten je Stück, Kostengeraden, Grenzstückzahl, Maschine empfehlen' },
  { id: 'kon-gusswerkstoffe', title: 'Konstruktion: Gusswerkstoffe und Gießbarkeit', description: 'Gebrauchs- und Gießeigenschaften, Graphit im Gusseisen, Kurzzeichen, Fließen, Schwindung, Speisen und Lunker, Gussfehler' },
  { id: 'kon-giessverfahren', title: 'Konstruktion: Form- und Gießverfahren', description: 'Form, Modell und Kern, Einguss und Speiser, Sandguss in elf Schritten, Kerne, Maskenformen, Feingießen, Kokille, Druckguss, Schleuder- und Stranggießen, Verfahren wählen' },
  { id: 'kon-additiv', title: 'Konstruktion: Additive Fertigungsverfahren', description: 'Vom Modell zum gedruckten Teil, sechs Arten zu drucken, Verfahren wählen, Stützen, Kunststoffe von PLA bis PEEK, Druckkosten, Schichten und Druckzeit, Toleranz' },
  { id: 'kon-druckteile', title: 'Konstruktion: Gestaltung von 3D-Druck-Teilen', description: 'Überhang, Brücke, Auskragung, Winkel einer Schräge, Stützen vermeiden, Lage auf dem Druckbett, Füllung, Löcher und Gewinde, Wände und Spalte, Kanten und Hohlräume' },
  { id: 'kon-umformgrundlagen', title: 'Konstruktion: Grundlagen der Umformtechnik', description: 'Einteilung nach der Spannung, kalt oder warm, Walzarten, Faserverlauf, Anisotropie, Quasi-Isotropie und Textur, Verfestigung, Umformgrad, Volumen, Stufen, Fließspannung, Umformarbeit' },
  { id: 'kon-biegen', title: 'Konstruktion: Biegen', description: 'Was im Bogen passiert, Biegefehler, kleinster Biegeradius und Walzrichtung, Rückfederung, Winkel und Radius am Werkzeug, gestreckte Länge und Zuschnitt' },
  { id: 'kon-umformteile', title: 'Konstruktion: Gestaltung von Umformteilen', description: 'Biegeteile gestalten: Loch neben der Biegung, kleinste Stufe und kürzester Schenkel, Rand und Ecken, wenige Biegungen, Platz zum Überbiegen' },
  { id: 'kon-spanteile', title: 'Konstruktion: Gestaltung spanend gefertigter Teile', description: 'Welle in einer Aufspannung, Regeln für Drehteile, Späne beim großen Bund, Gewindegrundloch, Zentrierbohrung auslegen, Freistich Form E und F, Schleifflächen' },
  { id: 'kon-schweissteile', title: 'Konstruktion: Gestaltung von Schweißverbindungen', description: 'Nähte und Bleche anordnen, Tragfläche und Schweißgut, lange dünne statt kurzer dicker Naht, Schweißverzug in vier Zuständen, Ausführungen vergleichen, ab wann sich ein Werkzeug lohnt' },
  { id: 'kon-loeten', title: 'Konstruktion: Löten', description: 'Weichlöten, Hartlöten und Hochtemperaturlöten, das passende Lot, löten oder schweißen, Lötspalt und Kapillarwirkung, Überlappung, Wege für Luft und Flussmittel' },
  { id: 'kon-montage', title: 'Konstruktion: Montagegerecht gestalten', description: 'Montagekosten, Integral-, Differentialbauweise und Baukasten, Fase und Fügezeit, Regeln zum Fügen, Poka Yoke, falsche Lagen, Baugruppe prüfen, Fehlerkette' },
  { id: 'chem-atombau', title: 'Atombau', description: 'Elementarteilchen, Kernsymbol, Isotope, Ionen, Atommodelle und Licht' },
  { id: 'chem-elektronen', title: 'Elektronen', description: 'Quantenzahlen, Orbitale, Pauli und Hund, Elektronenkonfiguration, Valenzelektronen und Ionen' },
  { id: 'chem-pse', title: 'Aufbau des Periodensystems', description: 'Perioden, Gruppen, Blöcke, Metalle und Nichtmetalle, Edelgasregel, Ionen, Ionisierungsenergie' },
  { id: 'chem-trends', title: 'Trends im Periodensystem', description: 'Atomradius, Ionisierungsenergie, Elektronegativität, Elektronenaffinität, Metallcharakter, Ionenradien' },
  { id: 'chem-mwg', title: 'Chemisches Gleichgewicht', description: 'Dynamisches Gleichgewicht, Massenwirkungsgesetz, Geschwindigkeit, Le Chatelier, exotherm und endotherm, Katalysator' },
  { id: 'chem-energie', title: 'Energie bei Reaktionen', description: 'Exotherm und endotherm, Bildungs- und Reaktionsenthalpie, Hauptsätze, Entropie, freie Enthalpie und K' },
  { id: 'chem-gleichungen', title: 'Reaktionsgleichungen', description: 'Koeffizient und Index, Ausgleichen, Verbrennungen' },
  { id: 'chem-ionen', title: 'Ionenbindung und Salze', description: 'Ionen, Formeln und Namen von Salzen, Gitter, Zerfall in Ionen, Born-Haber' },
  { id: 'chem-molekuele', title: 'Moleküle', description: 'Lewis-Formeln, Gestalt nach dem VSEPR-Modell, Polarität und Namen' },
  { id: 'chem-zmk', title: 'Zwischenmolekulare Kräfte', description: 'Van der Waals, Dipol-Dipol, Wasserstoffbrücken, Siedepunkte und Löslichkeit' },
  { id: 'chem-metalle', title: 'Metallbindung und Hybridisierung', description: 'Elektronengas, Metallgitter, Bändermodell, Dotierung, Hybridorbitale, σ und π, Bindungsordnung' },
  { id: 'chem-loesungen', title: 'Gase und Lösungen', description: 'Konzentration, Lösung ansetzen, Anteile, molares Volumen und Gasgesetz' },
  { id: 'chem-stoffmenge', title: 'Stoffmenge und Umsatz', description: 'Stoffmenge, molare Masse, Masse und Teilchenzahl' },
]

// Beispiel einer Chemie-Karte (Wissenskarte): die Aufgabe als Text mit Formeln und die Lösung in
// Zeilen, je mit Beschriftung (Text mit Formeln) und optional einer Formel (LaTeX)
export type ChemCardExample = {
  readonly chemTask: string
  readonly lines: readonly { readonly label: string; readonly latex?: string }[]
}

// Beispiel mit Umformen vor dem Ableiten (M13 Schritt 4a-3): erst die Logarithmengesetze bzw. Wurzeln und Brüche als
// Potenzen, dann ableiten (example.ts)
export type PreparedCardExample = { readonly prepared: Expr; readonly laws: PrepareKind }
export const isPreparedExample = (e: CardExample): e is PreparedCardExample => 'prepared' in e

// Beispiel einer Mathe-Karte, von der Engine durchgerechnet (example.ts)
export type MathCardExample = Expr | Equation | FractionTask | RearrangeTask | PreparedCardExample

// Beispiel einer Vektor-Karte (M7): eine Aufgabe des Baukastens (Art, Stufe, Startwert), von der Engine mit Bild gerechnet
// picture 'step': statt des Bildes zum Ergebnis das Bild des ersten Schritts, das erst nach der Antwort erscheint
// (Gauß-Verfahren, M7 Schritt 10b: die Gerade dreht sich bei der Umformung)
export type VectorCardExample = { readonly vector: { readonly kind: VectorKind; readonly level: Level; readonly seed: number; readonly picture?: 'step' } }

// Beispiel einer Karte: beim Ableiten eine Funktion (beim impliziten Ableiten eine Gleichung), bei
// Brüchen eine Aufgabe der Bruch-Engine, beim Umstellen eine Umstell-Aufgabe, in Chemie ein Text
// Beispiel einer Grenzwert-Karte (M13 Schritt 3a): eine Aufgabe des Baukastens (Baustein, Art, Stufe, Startwert)
export type LimitCardExample = { readonly limit: { readonly block: LimitBlock; readonly kind: LimitKind; readonly level: Level; readonly seed: number } }

// Beispiel einer Karte der Tätigkeit „Funktionen“ (M13 Schritt 5a-1): eine Aufgabe des Baukastens (Familie, Stufe, Startwert);
// seit Schritt 5a-3 auch aus dem Baustein „Definitionsbereich und Wertemenge“ (family 'bereiche' mit der Art der Aufgabe)
export type FunctionCardExample = {
  readonly fkt:
    | { readonly family: InverseFamily; readonly level: Level; readonly seed: number }
    | { readonly family: 'bereiche'; readonly kind: 'definition' | 'wertemenge'; readonly level: Level; readonly seed: number }
    // seit Schritt 5b-1: Graph ablesen (Art der Kurve; exp seit 5b-2b)
    | { readonly family: 'ablesen'; readonly kind: 'cos' | 'sin' | 'arctan' | 'exp'; readonly level: Level; readonly seed: number }
}

// Beispiel einer Mechanik-Karte (M11): eine Aufgabe des Baukastens (Baustein, Stufe, Startwert), mit Bild und Rechenweg
// block: Baustein der Lagerkräfte oder (seit Schritt 2a) des Freischneidens
export type MechCardExample = { readonly mech: { readonly block: MechBlock | PartsBlock | typeof MODELL_BLOCK | typeof BESTIMMT_BLOCK | typeof MEHRTEILIG_BLOCK | typeof AUSNAHME_BLOCK | FachwerkBlock; readonly level: Level; readonly seed: number } }

// Beispiel einer Physik-Karte (M10): eine Rechnung des Baukastens (Tätigkeit, Rechenart, Stufe, Startwert, wahlweise
// Untertyp wie eine Umrechnung oder Situation); den Rechenweg rechnet die Engine (phys/engine.ts, physCardExample)
export type PhysCardExample = { readonly phys: { readonly course: string; readonly kind: string; readonly level: Level; readonly seed: number; readonly sub?: string } }

// Beispiel einer Karte der Werkstoffkunde (M5): eine Rechnung des Baukastens wie bei Physik (wk/engine.ts, wkCardExample)
export type WkCardExample = { readonly wk: { readonly course: string; readonly kind: string; readonly level: Level; readonly seed: number; readonly sub?: string } }

// Beispiel einer Karte zu den Potenzgesetzen (M13 Schritt 5c-2a): eine Aufgabe des Baukastens (Stufe, Familie, Startwert), den
// Rechenweg rechnet engine/powers/
export type PowerCardExample = { readonly pot: { readonly level: Level; readonly family: PowerFamily; readonly seed: number } }

// Beispiel einer Karte zu den Wurzelgesetzen (M13 Schritt 5c-2b): eine Aufgabe des Baukastens (Stufe, Familie, Startwert), den
// Rechenweg rechnet engine/roots/
export type RootCardExample = { readonly wg: { readonly level: Level; readonly family: RootFamily; readonly seed: number } }

// Beispiel einer Karte zu den Logarithmengesetzen (M13 Schritt 5c-3a): eine Aufgabe des Baukastens, den Rechenweg rechnet
// engine/logs/
export type LogCardExample = { readonly logs: { readonly level: Level; readonly family: LogFamily; readonly seed: number } }

// Beispiel einer Karte zu „Funktion untersuchen“ (M13 Schritt 6a-1): eine Aufgabe des Baukastens (Fragen, Stufe, Startwert), den
// Rechenweg rechnet engine/curve/
export type CurveCardExample = { readonly unt: { readonly questions: readonly CurveQuestion[]; readonly level: Level; readonly seed: number } }

// Beispiel einer Karte zu den Tangenten (M13 Schritt 7a): eine Aufgabe von engine/curve/tangentTasks.ts (Stufe, Startwert, auf Wunsch
// Funktion und Art)
export type TangentCardExample = { readonly tan: { readonly level: Level; readonly seed: number; readonly family?: TangentFamily; readonly kind?: TangentKind } }

// Beispiel einer Karte zur Kurvendiskussion mit e und ln (M13 Schritt 8a-1): eine Aufgabe von engine/curve/discTasks.ts (Stufe, Startwert,
// auf Wunsch Funktion und Fragen)
export type DiscCardExample = { readonly disk: { readonly level: Level; readonly seed: number; readonly family?: DiscFamily; readonly questions?: readonly DiscQuestion[] } }

export type CardExample = MathCardExample | ChemCardExample | VectorCardExample | LimitCardExample | FunctionCardExample | MechCardExample | PhysCardExample | WkCardExample | PowerCardExample | RootCardExample | LogCardExample | CurveCardExample | TangentCardExample | DiscCardExample

// Chemie zuerst prüfen: Ein Text-Beispiel hat kein „kind" und sähe sonst aus wie eine Gleichung
export const isChemExample = (e: CardExample): e is ChemCardExample => 'chemTask' in e
export const isVectorExample = (e: CardExample): e is VectorCardExample => 'vector' in e
export const isLimitExample = (e: CardExample): e is LimitCardExample => 'limit' in e
export const isFunctionExample = (e: CardExample): e is FunctionCardExample => 'fkt' in e
export const isMechExample = (e: CardExample): e is MechCardExample => 'mech' in e
export const isPhysExample = (e: CardExample): e is PhysCardExample => 'phys' in e
export const isWkExample = (e: CardExample): e is WkCardExample => 'wk' in e
export const isPowerExample = (e: CardExample): e is PowerCardExample => 'pot' in e
export const isRootExample = (e: CardExample): e is RootCardExample => 'wg' in e
export const isLogExample = (e: CardExample): e is LogCardExample => 'logs' in e
export const isCurveExample = (e: CardExample): e is CurveCardExample => 'unt' in e
export const isTangentExample = (e: CardExample): e is TangentCardExample => 'tan' in e
export const isDiscExample = (e: CardExample): e is DiscCardExample => 'disk' in e
export const isFractionExample = (e: CardExample): e is FractionTask => 'hints' in e
export const isRearrangeExample = (e: CardExample): e is RearrangeTask => 'target' in e

export type Card = {
  readonly id: string
  // Ordner (Id eines Themas)
  readonly topic: string
  // Text mit $…$-Formeln
  readonly title: string
  // ab dieser Stufe kommt die Regel in Aufgaben vor
  readonly level: Level
  // Regeln der Engine, die die Karte erklärt (beim Ableiten; Bruchkarten wählt der Schrittplaner)
  readonly rules: readonly RuleId[]
  // Formeln (LaTeX); bei Wissenskarten (Chemie) darf die Liste leer sein
  readonly formulas: readonly string[]
  // Merksatz in einfachen Worten
  readonly memo: string
  // Zusatz, z. B. eine Merkhilfe oder woher die Regel kommt
  readonly note?: string
  // wann man die Regel braucht (bei Regeln für den Aufbau eines Terms)
  readonly when?: string
  // Beispiele in Aufgabenform; das erste ist das einfachste
  readonly examples: readonly CardExample[]
  // Ids der typischen Fehler (Fehlerregeln)
  readonly errors: readonly string[]
  // Bild auf der Karte (Id aus engine/chem/figures.ts oder engine/wk/figures.ts)
  readonly figures?: readonly string[]
}

const [x2, x3] = [pow(x, num(2)), pow(x, num(3))]

export const CARDS: readonly Card[] = [
  {
    id: 'constant',
    topic: 'ableitungen',
    title: 'Konstante',
    level: 1,
    rules: ['constant'],
    formulas: [RULES.constant.formula],
    memo: 'Eine Zahl ohne $x$ ändert sich nicht, wenn sich $x$ ändert. Ihre Ableitung ist deshalb $0$.',
    note: 'Auch $\\ln 3$, $\\pi^2$, $e^{\\pi}$, $\\sqrt{2}$ oder $\\arctan\\sqrt{\\pi}$ sind feste Zahlen, obwohl sie wie Funktionen aussehen: Es kommt kein $x$ darin vor, ihre Ableitung ist $0$. In der Klausur stehen sie oft als Falle.',
    examples: [num(7), sub(x3, num(4)), add(x3, ln(num(3)))],
    errors: ['constant-summand-kept', 'abl-konstante-abgeleitet'],
  },
  {
    id: 'power',
    topic: 'ableitungen',
    title: 'Potenzregel',
    level: 1,
    rules: ['power'],
    formulas: [RULES.power.formula],
    memo: 'Den Exponenten als Faktor nach vorne holen, dann vom Exponenten $1$ abziehen.',
    note: 'Das gilt für jede Zahl als Exponent, auch für negative Zahlen, Brüche und Zahlen wie $e$ oder $\\pi$: $x^{e}$ ist eine Potenz, keine e-Funktion.',
    examples: [pow(x, num(5)), pow(x, num(-2)), pow(x, num(3, 2)), pow(x, E)],
    errors: [
      'power-exponent-not-reduced',
      'power-exponent-not-multiplied',
      'power-negative-wrong-direction',
      'power-sign-forgotten',
      'abl-potenz-wie-exponentialfunktion',
      'abl-x-hoch-e-wie-e-funktion',
    ],
  },
  {
    id: 'rewrite',
    topic: 'ableitungen',
    title: 'Wurzeln und Brüche',
    level: 1,
    rules: ['rewrite'],
    formulas: ['\\frac{1}{x^n} = x^{-n}', '\\sqrt{x} = x^{\\frac{1}{2}}', '\\sqrt[n]{x^m} = x^{\\frac{m}{n}} \\quad (x \\ge 0)'],
    memo: 'Erst als Potenz schreiben, dann mit der Potenzregel ableiten.',
    note: 'Ein $x^n$ im Nenner bekommt einen negativen Exponenten, eine Wurzel einen Bruch als Exponenten.',
    examples: [
      div(num(1), x3),
      sqrt(x),
      root(x2, 3),
      // vorher umformen wie in der Klausur (M13 Schritt 4a-3): aufteilen, dann als Potenzen
      { prepared: add(div(add(x2, mul(num(-3), x), num(2)), sqrt(x)), div(num(1), mul(num(4), x3))), laws: 'potenz' },
    ],
    errors: [
      'power-root-factor-forgotten',
      'power-fraction-numerator-only',
      'power-sign-forgotten',
      'umf-potenz-vorzeichen',
      'umf-potenz-wurzel-kehrwert',
      'umf-potenz-produkt-mal',
      'umf-potenz-zahl-nenner',
      'umf-bruch-nur-erster',
    ],
  },
  {
    id: 'constant-factor',
    topic: 'ableitungen',
    title: 'Faktorregel',
    level: 1,
    rules: ['constantFactor'],
    formulas: [RULES.constantFactor.formula],
    memo: 'Eine feste Zahl als Faktor bleibt beim Ableiten einfach stehen. Abgeleitet wird nur der Rest.',
    note: 'Das gilt auch für feste Zahlen wie $\\pi^2$ oder $\\ln 3$: Sie werden nicht mit der Produktregel abgeleitet.',
    when: WHEN_NEEDED.constantFactor,
    examples: [mul(num(4), x3), mul(num(-2), pow(x, num(5))), div(pow(x, num(4)), num(8)), mulDot(pow(PI, num(2)), sin(x))],
    errors: ['factor-forgotten', 'abl-konstanter-faktor-abgeleitet'],
  },
  {
    id: 'sum',
    topic: 'ableitungen',
    title: 'Summenregel',
    level: 1,
    rules: ['sum'],
    formulas: [RULES.sum.formula, "(u - v)' = u' - v'"],
    memo: 'Jeden Summanden einzeln ableiten und die Ergebnisse wieder zusammenzählen. Eine Zahl ohne $x$ fällt dabei weg.',
    when: WHEN_NEEDED.sum,
    examples: [add(x3, mul(num(5), x), neg(num(2))), add(mul(num(2), pow(x, num(4))), neg(div(num(1), x)), num(3)), add(x2, sqrt(x))],
    errors: ['constant-summand-kept'],
  },
  {
    id: 'exp',
    topic: 'ableitungen',
    title: 'e-Funktion',
    level: 2,
    rules: ['exp'],
    formulas: [RULES.exp.formula],
    memo: 'Die e-Funktion ändert sich beim Ableiten nicht.',
    examples: [mul(num(3), exp(x)), add(exp(x), x2), exp(mul(num(-2), x))],
    errors: ['exp-power-rule'],
  },
  {
    id: 'ln',
    topic: 'ableitungen',
    title: 'Natürlicher Logarithmus',
    level: 2,
    rules: ['ln'],
    formulas: [RULES.ln.formula],
    memo: 'Die Ableitung von $\\ln x$ ist der Kehrwert von $x$.',
    note: 'Das gilt für $x > 0$, denn nur dort ist $\\ln x$ definiert.',
    examples: [mul(num(4), ln(x)), sub(x3, ln(x)), ln(mul(num(5), x))],
    errors: ['ln-like-exp', 'ln-reciprocal-of-ln'],
  },
  {
    // M13 Schritt 4a-3: wie in der Klausur erst zerlegen, dann ableiten (keine eigene Regel der Engine)
    id: 'umformen-ln',
    topic: 'ableitungen',
    title: 'Vorher umformen: Logarithmengesetze',
    level: 3,
    rules: [],
    formulas: [
      '\\ln(a \\cdot b) = \\ln a + \\ln b',
      '\\ln\\left(\\frac{a}{b}\\right) = \\ln a - \\ln b',
      '\\ln(a^{k}) = k \\cdot \\ln a',
      '\\ln\\sqrt[n]{a} = \\frac{1}{n} \\cdot \\ln a',
      '\\ln(e^{u}) = u',
    ],
    memo: 'Steht im Logarithmus ein Produkt, ein Bruch, eine Potenz oder eine Wurzel, zerlegst du ihn vor dem Ableiten. Dann leitest du nur noch einfache Logarithmen ab.',
    note: 'Die Gesetze gelten, wenn alle Teile im Logarithmus positiv sind. Für eine Summe gibt es kein Gesetz: $\\ln(x^2 + 4)$ bleibt stehen und wird mit der Kettenregel abgeleitet.',
    when: 'Du brauchst es, wenn im Logarithmus mehr steht als eine Summe, z. B. $\\ln(x^3 e^{2x})$ oder $\\ln\\sqrt{x^2 + 1}$. Ohne Umformen bräuchtest du Ketten- und Produktregel ineinander.',
    examples: [
      { prepared: ln(mul(x3, exp(mul(num(2), x)))), laws: 'ln' },
      { prepared: ln(div(sqrt(x), add(x2, num(4)))), laws: 'ln' },
      { prepared: ln(sqrt(mul(pow(add(mul(num(2), x), num(1)), num(3)), exp(sub(x2, num(1)))))), laws: 'ln' },
    ],
    errors: ['umf-ln-produkt-mal', 'umf-ln-quotient-geteilt', 'umf-ln-quotient-plus', 'umf-ln-potenz-hoch', 'umf-ln-wurzel-faktor', 'umf-ln-summe-zerlegt'],
  },
  {
    id: 'sin-cos',
    topic: 'ableitungen',
    title: 'Sinus und Kosinus',
    level: 2,
    rules: ['sin', 'cos'],
    formulas: [RULES.sin.formula, RULES.cos.formula],
    memo: 'Sinus wird Kosinus, Kosinus wird minus Sinus.',
    note: 'Immer weiter abgeleitet, geht es im Kreis: $\\sin x \\to \\cos x \\to -\\sin x \\to -\\cos x \\to \\sin x$.',
    examples: [add(sin(x), cos(x)), mul(num(-5), cos(x)), cos(mul(num(3), x))],
    errors: ['sin-sign', 'cos-sign'],
  },
  {
    id: 'product',
    topic: 'ableitungen',
    title: 'Produktregel',
    level: 2,
    rules: ['product'],
    formulas: [RULES.product.formula],
    memo: 'Einmal den ersten Faktor ableiten, einmal den zweiten. Der andere Faktor bleibt jeweils unverändert, beides wird addiert.',
    when: WHEN_NEEDED.product,
    examples: [mul(x2, exp(x)), mul(x3, sin(x)), mul(x, ln(x))],
    errors: ['product-derivatives-multiplied', 'product-second-summand-missing', 'product-minus'],
  },
  {
    id: 'chain',
    topic: 'ableitungen',
    title: 'Kettenregel',
    level: 2,
    rules: ['chain'],
    formulas: [RULES.chain.formula],
    memo: 'Äußere Ableitung mal innere Ableitung. In der äußeren Ableitung bleibt die innere Funktion unverändert stehen.',
    note: 'In den Aufgaben heißt die innere Funktion $u$: Die äußere Funktion wird nach $u$ abgeleitet, dann wird mit $u\'$ malgenommen. Schreibweise: Bei $\\sin^2 x = (\\sin x)^2$ steht die Potenz außen, bei $\\sin(x^2)$ steckt $x^2$ innen.',
    when: WHEN_NEEDED.chain,
    examples: [sin(mul(num(3), x)), exp(x2), pow(add(mul(num(2), x), num(1)), num(5)), ln(add(x2, num(1)))],
    errors: [
      'chain-inner-forgotten',
      'chain-outer-wrong-argument',
      'chain-inner-derivative-substituted',
      'chain-times-inner-function',
      'notation-power-on-name',
      'abl-quadrat-im-argument',
    ],
  },
  {
    id: 'quotient',
    topic: 'ableitungen',
    title: 'Quotientenregel',
    level: 3,
    rules: ['quotient'],
    formulas: [RULES.quotient.formula],
    memo: 'Ableitung oben mal unten, minus oben mal Ableitung unten, alles geteilt durch unten im Quadrat.',
    note: 'Merkhilfe „NAZ minus ZAN durch $N^2$": Nenner mal Ableitung des Zählers minus Zähler mal Ableitung des Nenners, geteilt durch den Nenner im Quadrat.',
    when: WHEN_NEEDED.quotient,
    examples: [div(sin(x), x), div(x2, add(x, num(1))), div(exp(x), x)],
    errors: ['quotient-numerator-swapped', 'quotient-denominator-not-squared', 'quotient-separately'],
  },
  {
    id: 'exp-base',
    topic: 'ableitungen',
    title: 'Exponentialfunktion $a^x$',
    level: 4,
    rules: ['expBase'],
    formulas: [RULES.expBase.formula],
    memo: 'Wie bei der e-Funktion, nur kommt der Faktor $\\ln a$ dazu.',
    note: 'Das folgt aus $a^x = e^{x \\ln a}$ mit der Kettenregel.',
    examples: [pow(num(2), x), mul(num(3), pow(num(5), x)), pow(num(2), mul(num(3), x))],
    errors: ['exp-base-power-rule', 'exp-base-ln-forgotten'],
  },
  {
    id: 'log-base',
    topic: 'ableitungen',
    title: 'Logarithmus $\\log_a x$',
    level: 4,
    rules: ['logBase'],
    formulas: [RULES.logBase.formula],
    memo: 'Wie beim natürlichen Logarithmus, nur kommt $\\ln a$ in den Nenner.',
    note: 'Das folgt aus $\\log_a x = \\frac{\\ln x}{\\ln a}$.',
    examples: [log(num(2), x), mul(num(3), log(num(10), x)), log(num(5), mul(num(2), x))],
    errors: ['log-base-ln-forgotten'],
  },
  {
    id: 'tan',
    topic: 'ableitungen',
    title: 'Tangens',
    level: 4,
    rules: ['tan'],
    formulas: [RULES.tan.formula, "(\\tan x)' = 1 + \\tan^2 x"],
    memo: 'Die Ableitung ist $1$ geteilt durch den Kosinus im Quadrat, gleichwertig $1 + \\tan^2 x$.',
    note: "Beides folgt aus $\\tan x = \\frac{\\sin x}{\\cos x}$ mit der Quotientenregel. Mit der Kettenregel gehört die Klammer dazu: $\\bigl(\\tan u\\bigr)' = \\bigl(1 + \\tan^2 u\\bigr) \\cdot u'$. Beim Tangens hyperbolicus steht ein Minus: $(\\tanh x)' = 1 - \\tanh^2 x$.",
    examples: [mul(num(3), tan(x)), tan(mul(num(2), x))],
    errors: ['tan-sin-cos-swapped', 'abl-tan-wie-tanh', 'abl-tan-klammer'],
  },
  {
    id: 'arctan',
    topic: 'ableitungen',
    title: 'Arkustangens',
    level: 4,
    rules: ['arctan'],
    formulas: [RULES.arctan.formula],
    memo: 'In der Ableitung steht keine Winkelfunktion mehr: $1$ geteilt durch $1 + x^2$.',
    examples: [mul(num(2), fn('arctan', x)), fn('arctan', mul(num(3), x))],
    errors: ['arctan-sign', 'arctan-arcsin'],
  },
  {
    id: 'logarithmic',
    topic: 'ableitungen',
    title: 'Logarithmisches Ableiten',
    level: 5,
    rules: ['logarithmic'],
    formulas: [RULES.logarithmic.formula],
    memo: 'Erst logarithmieren, dann beide Seiten ableiten, dann mit der Funktion malnehmen.',
    note: "Logarithmengesetz: $\\ln(a^b) = b \\cdot \\ln a$. Links ergibt das Ableiten $(\\ln f(x))' = \\frac{f'(x)}{f(x)}$ (Kettenregel).",
    when: 'Du brauchst es, wenn Basis und Exponent von $x$ abhängen, z. B. $x^x$ oder $x^{\\sin x}$. Dann passt weder die Potenzregel noch die Regel für $a^x$.',
    examples: [pow(x, x), pow(x, sin(x)), pow(add(x2, num(1)), x)],
    errors: ['logarithmic-power-rule', 'logarithmic-as-exponential', 'logarithmic-factor-forgotten'],
  },
  {
    id: 'arcsin-arccos',
    topic: 'ableitungen',
    title: 'Arkussinus und Arkuskosinus',
    level: 5,
    rules: ['arcsin', 'arccos'],
    formulas: [RULES.arcsin.formula, RULES.arccos.formula],
    memo: 'Beide haben $\\sqrt{1 - x^2}$ im Nenner. Beim Arkuskosinus steht ein Minus davor.',
    note: [
      'Das gilt für $-1 < x < 1$.',
      'Herleitung mit der Ableitung der Umkehrfunktion:',
      "$\\left(f^{-1}\\right)'(x) = \\frac{1}{f'\\left(f^{-1}(x)\\right)}$",
      'Der Arkussinus ist die Umkehrfunktion des Sinus. Mit $\\cos y = \\sqrt{1 - \\sin^2 y}$ für $-\\frac{\\pi}{2} \\le y \\le \\frac{\\pi}{2}$ folgt:',
      "$(\\arcsin x)' = \\frac{1}{\\cos(\\arcsin x)} = \\frac{1}{\\sqrt{1 - x^2}}$",
    ].join('\n'),
    examples: [mul(num(3), fn('arcsin', x)), fn('arccos', x2), mul(x, fn('arcsin', x))],
    errors: ['arcsin-arccos', 'arcsin-root-sign', 'arccos-sign'],
  },
  {
    id: 'hyperbolic',
    topic: 'ableitungen',
    title: 'Hyperbelfunktionen',
    level: 5,
    rules: ['sinh', 'cosh', 'tanh'],
    formulas: [RULES.sinh.formula, RULES.cosh.formula, RULES.tanh.formula],
    memo: 'Wie Sinus und Kosinus, aber ohne Minuszeichen: $\\sinh$ wird $\\cosh$, $\\cosh$ wird $\\sinh$.',
    note: "Definition: $\\sinh x = \\frac{e^x - e^{-x}}{2}$ und $\\cosh x = \\frac{e^x + e^{-x}}{2}$. Gleichwertig zur Formel oben: $(\\tanh x)' = 1 - \\tanh^2 x$.",
    examples: [fn('sinh', mul(num(3), x)), fn('cosh', x2), fn('tanh', mul(num(2), x))],
    errors: ['sinh-sign', 'cosh-sign', 'tanh-like-tan', 'tanh-sinh-cosh-swapped'],
  },
  {
    id: 'area',
    topic: 'ableitungen',
    title: 'Areafunktionen',
    level: 5,
    rules: ['arsinh', 'arcosh', 'artanh'],
    formulas: [RULES.arsinh.formula, RULES.arcosh.formula, RULES.artanh.formula],
    memo: 'Die Umkehrfunktionen der Hyperbelfunktionen. Ihre Ableitungen sind Brüche ohne Hyperbelfunktion.',
    note: 'Vorzeichen merken: $\\operatorname{arsinh}$ hat $x^2 + 1$ unter der Wurzel, $\\operatorname{arcosh}$ hat $x^2 - 1$ (für $x > 1$), $\\operatorname{artanh}$ hat $1 - x^2$ im Nenner (für $-1 < x < 1$).',
    examples: [fn('arsinh', mul(num(2), x)), fn('arcosh', x2), add(x, fn('artanh', x))],
    errors: ['arsinh-arcosh', 'arcosh-arsinh', 'artanh-arctan'],
  },
  {
    id: 'implicit',
    topic: 'ableitungen',
    title: 'Implizites Ableiten',
    level: 5,
    rules: ['dependent'],
    formulas: [RULES.dependent.formula, "(x \\cdot y)' = y + x \\cdot y'"],
    memo: "$y$ hängt von $x$ ab: Jeder Term mit $y$ bekommt beim Ableiten den Faktor $y'$. Danach löst du nach $y'$ auf.",
    note: [
      'So gehst du vor:',
      '1. Beide Seiten nach $x$ ableiten.',
      "2. Alle Terme mit $y'$ auf eine Seite bringen und $y'$ ausklammern.",
      "3. Durch den Faktor vor $y'$ teilen. Im Ergebnis darf $y$ stehen bleiben.",
    ].join('\n'),
    when: 'Du brauchst es, wenn eine Kurve als Gleichung in $x$ und $y$ gegeben ist, z. B. $x^2 + y^2 = 25$, und sich nicht gut nach $y$ auflösen lässt.',
    examples: [
      eq(add(x2, pow(y, num(2))), num(25)),
      eq(add(mul(x, y), exp(y)), num(2)),
      eq(pow(y, num(2)), sub(x3, mul(num(2), x))),
    ],
    errors: ['implicit-y-constant', 'implicit-y-prime-forgotten', 'implicit-x-as-constant', 'implicit-constant-side-kept'],
  },
  ...FRACTION_CARD_LIST,
  ...POWER_CARD_LIST,
  ...ROOT_CARD_LIST,
  ...LOG_CARD_LIST,
  ...REARRANGE_CARD_LIST,
  ...VECTOR_CARD_LIST,
  ...LINE_CARD_LIST,
  ...MATRIX_CARD_LIST,
  ...DET_CARD_LIST,
  ...GAUSS_CARD_LIST,
  ...CRAMER_CARD_LIST,
  ...LGSP_CARD_LIST,
  ...EQS_CARD_LIST,
  ...INV_CARD_LIST,
  ...MGL_CARD_LIST,
  ...LIMIT_CARD_LIST,
  ...FUNCTION_CARD_LIST,
  ...CURVE_CARD_LIST,
  ...MECH_CARD_LIST,
  ...PHYS_CARD_LIST,
  ...WK_CARD_LIST,
  ...KON_CARD_LIST,
  ...ATOMBAU_CARDS,
  ...STOFFMENGE_CARDS,
  ...GLEICHUNGEN_CARDS,
  ...LOESUNGEN_CARDS,
  ...IONEN_CARDS,
  ...MOLEKUELE_CARDS,
  ...ZMK_CARDS,
  ...METALLE_CARDS,
  ...ELEKTRONEN_CARDS,
  ...PSE_CARDS,
  ...TRENDS_CARDS,
  ...MWG_CARDS,
  ...ENERGIE_CARDS,
]

export function topicById(id: string): Topic | undefined {
  return TOPICS.find((topic) => topic.id === id)
}

export const cardsInTopic = (topic: string) => CARDS.filter((card) => card.topic === topic)

export function cardById(id: string): Card | undefined {
  return CARDS.find((card) => card.id === id)
}

export function cardForRule(rule: RuleId): Card | undefined {
  return CARDS.find((card) => card.rules.includes(rule))
}

// Beispiel als ein Term: Gleichung als linke minus rechte Seite, Bruchaufgabe als ihr Term
function exampleTerm(e: MathCardExample): Expr {
  if (isPreparedExample(e)) return e.prepared
  if (isRearrangeExample(e)) return sub(e.equation.lhs, e.equation.rhs)
  if (isFractionExample(e)) return taskExpr(e)
  return isEquation(e) ? sub(e.lhs, e.rhs) : e
}

// Beispiele einer Karte. In einer Aufgabe ohne die, die dort als Teil vorkommen: Sonst verriete
// die Karte das Ergebnis eines Schritts (z. B. 4x³ in 4x³ − 2/x + √x).
// (Bei Gleichungen ist task linke minus rechte Seite.) Text-Beispiele (Chemie) bleiben immer.
export function examplesFor(card: Card, task?: Expr): readonly CardExample[] {
  if (!task) return card.examples
  const parts = new Set(subterms(task).map(key))
  const fresh = card.examples.filter((e) => isChemExample(e) || isVectorExample(e) || isLimitExample(e) || isFunctionExample(e) || isMechExample(e) || isPhysExample(e) || isWkExample(e) || isPowerExample(e) || isRootExample(e) || isLogExample(e) || isCurveExample(e) || isTangentExample(e) || isDiscExample(e) || !parts.has(key(exampleTerm(e as MathCardExample))))
  return fresh.length > 0 ? fresh : card.examples
}

// Karten zu Regeln, jede einmal, in der Reihenfolge der Regeln; Regeln ohne Karte fallen weg
export function cardIdsFor(rules: Iterable<RuleId>): string[] {
  const ids: string[] = []
  for (const rule of rules) {
    const card = cardForRule(rule)
    if (card && !ids.includes(card.id)) ids.push(card.id)
  }
  return ids
}
