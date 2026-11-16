import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratEq } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ChainFactor, type ChainLink, type ChainStep, type Equality, type UnitChain, buildChain, chainValue, equality, equalityTex, flipped, linkTex, linkUnit, pow10Tex, sideLatex } from '../chain.ts'
import { physNumeric } from '../quantity.ts'
import { type Unit, atomOf, factor, normalizeUnit, unit, unitLatex } from '../units.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Einheiten umrechnen“ (M10 Schritt 1a): Umrechnungskette mit Faktoren vom Wert 1, die sich wegkürzen
// (docs/PHYSIK.md, „Grundlagen“). Grundlagen: ein Faktor ist gesucht (der andere steht schon da), dann das Ergebnis.
// Vertiefung: Flächen, Volumen, Drehzahl, Dichte, Meilen pro Stunde. Klausurniveau: quadrierte Zeit, Dichte, Durchfluss;
// alle Faktoren sind gesucht. Falsche Antworten aus typischen Fehlern: Faktor falsch herum, nicht potenziert, falsche Zahl
// in der Gleichheit (1 h = 60 s, 1 km = 100 m, 1 U = 1 rad …), ein Faktor vergessen.

const T = String.raw

type LinkSpec = { readonly a: string; readonly b: string; readonly aExp?: number; readonly bExp?: number; readonly from: string }

// Eine Situation: Satz mit @ für die Größe und passende Werte (als Dezimalzahl mit Komma)
type Situation = { readonly id: string; readonly text: string; readonly values: readonly string[] }

type Conversion = {
  readonly id: string
  readonly levels: readonly Level[]
  readonly from: string
  readonly to: string
  readonly links: readonly LinkSpec[]
  readonly situations: readonly Situation[]
}

const KM_M: LinkSpec = { a: 'km', b: 'm', from: 'km' }
const H_S: LinkSpec = { a: 'h', b: 's', from: 'h' }

export const CONVERSIONS: readonly Conversion[] = [
  // ------------------------------------------------------------ Grundlagen (und Vertiefung)
  {
    id: 'kmh-ms',
    levels: [1, 2],
    from: 'km/h',
    to: 'm/s',
    links: [KM_M, H_S],
    situations: [
      { id: 'rad', text: 'Ein Radfahrer fährt mit @.', values: ['18', '21,6', '25,2', '27'] },
      { id: 'stadt', text: 'Ein Auto fährt in der Stadt mit @.', values: ['36', '43,2', '50'] },
      { id: 'landstrasse', text: 'Ein Bus fährt auf der Landstraße mit @.', values: ['72', '80', '90'] },
      { id: 'ice', text: 'Ein ICE fährt mit @.', values: ['180', '216', '250', '288'] },
      { id: 'sturm', text: 'Bei Sturm weht der Wind mit @.', values: ['75', '90', '108'] },
      { id: 'start', text: 'Ein Flugzeug hebt bei @ ab.', values: ['252', '270', '288'] },
      { id: 'gepard', text: 'Ein Gepard sprintet mit @.', values: ['90', '100', '108'] },
      { id: 'jogger', text: 'Eine Joggerin läuft mit @.', values: ['9', '10,8', '12'] },
    ],
  },
  {
    id: 'ms-kmh',
    levels: [1, 2],
    from: 'm/s',
    to: 'km/h',
    links: [{ a: 'km', b: 'm', from: 'm' }, { a: 'h', b: 's', from: 's' }],
    situations: [
      { id: 'sprint', text: 'Ein Sprinter läuft im Mittel mit @.', values: ['9,5', '10', '10,4'] },
      { id: 'gehen', text: 'Ein Fußgänger geht mit @.', values: ['1,2', '1,4', '1,5'] },
      { id: 'schall', text: 'Schall breitet sich in Luft mit @ aus.', values: ['343'] },
      { id: 'schuss', text: 'Ein Fußball fliegt nach dem Schuss mit @.', values: ['25', '30', '32'] },
      { id: 'aufzug', text: 'Ein Aufzug fährt mit @ nach oben.', values: ['1,6', '2,5', '4'] },
      { id: 'wind', text: 'Der Wind weht mit @.', values: ['8', '12', '15'] },
      { id: 'fluss', text: 'Ein Fluss fließt mit @.', values: ['0,8', '1,5', '2,2'] },
      { id: 'band', text: 'Ein Förderband läuft mit @.', values: ['0,5', '1,2', '2'] },
    ],
  },
  {
    id: 'h-s',
    levels: [1],
    from: 'h',
    to: 's',
    links: [H_S],
    situations: [
      { id: 'zug', text: 'Eine Zugfahrt dauert @.', values: ['2,5', '1,75', '3,2'] },
      { id: 'akku', text: 'Ein Akku hält @.', values: ['6', '8,5', '12'] },
      { id: 'flug', text: 'Ein Flug dauert @.', values: ['1,25', '4,5', '11'] },
      { id: 'schicht', text: 'Eine Schicht in der Fabrik dauert @.', values: ['8', '7,5'] },
      { id: 'wanderung', text: 'Eine Wanderung dauert @.', values: ['3,5', '5,25'] },
      { id: 'parken', text: 'Ein Auto parkt @ lang.', values: ['0,75', '1,5'] },
    ],
  },
  {
    id: 'min-s',
    levels: [1],
    from: 'min',
    to: 's',
    links: [{ a: 'min', b: 's', from: 'min' }],
    situations: [
      { id: 'lauf', text: 'Ein Lauf dauert @.', values: ['4,5', '12,5', '3,25'] },
      { id: 'ei', text: 'Ein Ei kocht @.', values: ['7,5', '6,5'] },
      { id: 'pause', text: 'Eine Ampel bleibt @ lang rot.', values: ['1,5', '2,25'] },
      { id: 'video', text: 'Ein Video dauert @.', values: ['8,4', '3,6', '14'] },
      { id: 'zaehne', text: 'Zähneputzen dauert @.', values: ['2', '3'] },
      { id: 'runde', text: 'Eine Runde auf der Bahn dauert @.', values: ['1,2', '1,8'] },
    ],
  },
  {
    id: 's-min',
    levels: [1],
    from: 's',
    to: 'min',
    links: [{ a: 'min', b: 's', from: 's' }],
    situations: [
      { id: 'versuch', text: 'Ein Versuch läuft @.', values: ['450', '330', '1500'] },
      { id: 'mikrowelle', text: 'Die Mikrowelle läuft @.', values: ['90', '150', '210'] },
      { id: 'messung', text: 'Eine Messung dauert @.', values: ['720', '2400'] },
      { id: 'halbzeit', text: 'Eine Halbzeit im Fußball dauert @.', values: ['2700'] },
      { id: 'spuelen', text: 'Ein Spülgang dauert @.', values: ['540', '900'] },
    ],
  },
  {
    id: 'min-h',
    levels: [1],
    from: 'min',
    to: 'h',
    links: [{ a: 'h', b: 'min', from: 'min' }],
    situations: [
      { id: 'pause', text: 'Eine Pause dauert @.', values: ['45', '90', '135'] },
      { id: 'film', text: 'Ein Film dauert @.', values: ['105', '150'] },
      { id: 'pendeln', text: 'Der Weg zur Hochschule dauert @.', values: ['18', '27', '42'] },
      { id: 'laden', text: 'Ein Handy lädt in @ voll.', values: ['75', '96'] },
      { id: 'backen', text: 'Ein Kuchen backt @.', values: ['48', '66'] },
    ],
  },
  {
    id: 'h-min',
    levels: [1],
    from: 'h',
    to: 'min',
    links: [{ a: 'h', b: 'min', from: 'h' }],
    situations: [
      { id: 'vorlesung', text: 'Eine Vorlesung dauert @.', values: ['1,5', '2,25'] },
      { id: 'klausur', text: 'Eine Klausur dauert @.', values: ['1,5', '2', '0,75'] },
      { id: 'laden', text: 'Ein Akku lädt in @.', values: ['1,2', '2,6', '0,8'] },
      { id: 'spiel', text: 'Ein Spiel dauert @.', values: ['1,75', '2,5'] },
      { id: 'fahrt', text: 'Eine Busfahrt dauert @.', values: ['0,4', '1,15'] },
    ],
  },
  {
    id: 'l-m3',
    levels: [1],
    from: 'L',
    to: 'm^3',
    links: [{ a: 'm', b: 'L', aExp: 3, from: 'L' }],
    situations: [
      { id: 'pool', text: 'Ein Pool fasst @.', values: ['12000', '45000', '30000'] },
      { id: 'heizoel', text: 'Ein Heizöltank fasst @.', values: ['1500', '3000', '5000'] },
      { id: 'regen', text: 'Eine Regentonne fasst @.', values: ['200', '300', '500'] },
      { id: 'bad', text: 'In eine Badewanne passen @.', values: ['150', '180', '250'] },
      { id: 'tank', text: 'Der Tank eines Autos fasst @.', values: ['45', '60'] },
    ],
  },
  {
    id: 'm3-l',
    levels: [1],
    from: 'm^3',
    to: 'L',
    links: [{ a: 'm', b: 'L', aExp: 3, from: 'm' }],
    situations: [
      { id: 'aquarium', text: 'Ein Aquarium fasst @.', values: ['0,24', '0,45', '0,6'] },
      { id: 'kofferraum', text: 'Ein Kofferraum hat ein Volumen von @.', values: ['0,48', '0,52', '0,38'] },
      { id: 'kuehl', text: 'Ein Kühlschrank hat innen @.', values: ['0,3', '0,25'] },
      { id: 'container', text: 'Ein Container fasst @.', values: ['33', '67'] },
      { id: 'zimmer', text: 'Ein Zimmer hat ein Luftvolumen von @.', values: ['36', '45'] },
    ],
  },
  {
    id: 'mi-m',
    levels: [1],
    from: 'mi',
    to: 'm',
    links: [{ a: 'mi', b: 'km', from: 'mi' }, KM_M],
    situations: [
      { id: 'marathon', text: 'Ein Marathon ist @ lang.', values: ['26,2'] },
      { id: 'lauf', text: 'Eine Laufstrecke ist @ lang.', values: ['3', '5', '6,2'] },
      { id: 'weg', text: 'Bis zur nächsten Stadt sind es @.', values: ['12,5', '18', '40'] },
    ],
  },
  {
    id: 'in-m',
    levels: [1],
    from: 'in',
    to: 'm',
    links: [{ a: 'in', b: 'cm', from: 'in' }, { a: 'm', b: 'cm', from: 'cm' }],
    situations: [
      { id: 'bildschirm', text: 'Ein Bildschirm hat eine Diagonale von @.', values: ['15,6', '24', '27', '32'] },
      { id: 'reifen', text: 'Ein Fahrradreifen hat einen Durchmesser von @.', values: ['26', '28', '29'] },
      { id: 'rohr', text: 'Ein Rohr hat einen Durchmesser von @.', values: ['0,75', '1,5', '2'] },
    ],
  },
  {
    id: 'sm-m',
    levels: [1],
    from: 'sm',
    to: 'm',
    links: [{ a: 'sm', b: 'km', from: 'sm' }, KM_M],
    situations: [
      { id: 'schiff', text: 'Ein Schiff legt am Tag @ zurück.', values: ['120', '250', '380'] },
      { id: 'kueste', text: 'Ein Leuchtturm ist @ weit zu sehen.', values: ['18', '24', '30'] },
      { id: 'faehre', text: 'Eine Fähre fährt @ weit.', values: ['12', '45'] },
    ],
  },
  // ------------------------------------------------------------ Vertiefung
  {
    id: 'cm2-m2',
    levels: [2],
    from: 'cm^2',
    to: 'm^2',
    links: [{ a: 'm', b: 'cm', from: 'cm' }],
    situations: [
      { id: 'display', text: 'Ein Handy-Display hat eine Fläche von @.', values: ['95', '110', '84'] },
      { id: 'a4', text: 'Ein Blatt Papier (A4) hat eine Fläche von @.', values: ['623,7'] },
      { id: 'marke', text: 'Eine Briefmarke hat eine Fläche von @.', values: ['6,25', '8,4'] },
      { id: 'kolben', text: 'Ein Kolben hat eine Fläche von @.', values: ['50', '78,5', '12,6'] },
    ],
  },
  {
    id: 'mm2-m2',
    levels: [2],
    from: 'mm^2',
    to: 'm^2',
    links: [{ a: 'm', b: 'mm', from: 'mm' }],
    situations: [
      { id: 'draht', text: 'Ein Kupferdraht hat den Querschnitt @.', values: ['1,5', '2,5', '4'] },
      { id: 'sensor', text: 'Ein Kamerasensor hat die Fläche @.', values: ['24', '36', '864'] },
      { id: 'schraube', text: 'Eine Schraube hat den Querschnitt @.', values: ['20,1', '36,6', '58'] },
    ],
  },
  {
    id: 'm2-cm2',
    levels: [2],
    from: 'm^2',
    to: 'cm^2',
    links: [{ a: 'm', b: 'cm', from: 'm' }],
    situations: [
      { id: 'fliese', text: 'Eine Fliese ist @ groß.', values: ['0,09', '0,16', '0,36'] },
      { id: 'platte', text: 'Eine Platte aus Blech hat @.', values: ['0,25', '1,2', '0,6'] },
      { id: 'solar', text: 'Eine Solarzelle hat eine Fläche von @.', values: ['0,0225', '0,0156'] },
      { id: 'tisch', text: 'Eine Tischplatte hat eine Fläche von @.', values: ['1,6', '0,96'] },
    ],
  },
  {
    id: 'km2-m2',
    levels: [2],
    from: 'km^2',
    to: 'm^2',
    links: [{ a: 'km', b: 'm', from: 'km' }],
    situations: [
      { id: 'see', text: 'Ein See hat eine Fläche von @.', values: ['0,8', '2,4', '1,6'] },
      { id: 'stadt', text: 'Ulm hat eine Fläche von etwa @.', values: ['119'] },
      { id: 'flughafen', text: 'Ein Flughafen bedeckt @.', values: ['15', '9,5'] },
      { id: 'campus', text: 'Ein Hochschulgelände bedeckt @.', values: ['0,3', '0,45'] },
    ],
  },
  {
    id: 'cm3-m3',
    levels: [2],
    from: 'cm^3',
    to: 'm^3',
    links: [{ a: 'm', b: 'cm', from: 'cm' }],
    situations: [
      { id: 'wuerfel', text: 'Ein Würfel aus Stahl hat ein Volumen von @.', values: ['125', '216', '512'] },
      { id: 'hubraum', text: 'Ein Motor hat einen Hubraum von @.', values: ['1598', '1968', '999'] },
      { id: 'probe', text: 'Eine Probe hat ein Volumen von @.', values: ['42', '7,5'] },
    ],
  },
  {
    id: 'mm3-cm3',
    levels: [2],
    from: 'mm^3',
    to: 'cm^3',
    links: [{ a: 'cm', b: 'mm', from: 'mm' }],
    situations: [
      { id: 'tropfen', text: 'Ein Tropfen hat ein Volumen von @.', values: ['50', '30', '45'] },
      { id: 'kugel', text: 'Eine Lagerkugel hat ein Volumen von @.', values: ['65,4', '113', '268'] },
      { id: 'zylinder', text: 'Ein kleiner Zylinder aus Messing hat @.', values: ['785', '1570'] },
      { id: 'chip', text: 'Ein Chip hat ein Volumen von @.', values: ['120', '96'] },
    ],
  },
  {
    id: 'l-cm3',
    levels: [2],
    from: 'L',
    to: 'cm^3',
    links: [{ a: 'L', b: 'cm', bExp: 3, from: 'L' }],
    situations: [
      { id: 'flasche', text: 'Eine Flasche fasst @.', values: ['0,5', '0,75', '1,5'] },
      { id: 'messbecher', text: 'Ein Messbecher fasst @.', values: ['0,25', '2'] },
      { id: 'motor', text: 'Ein Motor hat einen Hubraum von @.', values: ['1,6', '2,0'] },
      { id: 'gluehbirne', text: 'Ein Glaskolben hat ein Volumen von @.', values: ['0,1', '0,05'] },
    ],
  },
  {
    id: 'upm-rads',
    levels: [2, 3],
    from: 'U/min',
    to: 'rad/s',
    links: [{ a: 'U', b: 'rad', from: 'U' }, { a: 'min', b: 's', from: 'min' }],
    situations: [
      { id: 'motor', text: 'Ein Motor dreht mit @.', values: ['1500', '3000', '6000'] },
      { id: 'waschmaschine', text: 'Eine Waschmaschine schleudert mit @.', values: ['1200', '1400', '1600'] },
      { id: 'festplatte', text: 'Eine Festplatte dreht mit @.', values: ['5400', '7200'] },
      { id: 'windrad', text: 'Ein Windrad dreht mit @.', values: ['12', '15', '18'] },
      { id: 'bohrer', text: 'Ein Bohrer dreht mit @.', values: ['900', '2400', '3600'] },
    ],
  },
  {
    id: 'rads-upm',
    levels: [2, 3],
    from: 'rad/s',
    to: 'U/min',
    links: [{ a: 'U', b: 'rad', from: 'rad' }, { a: 'min', b: 's', from: 's' }],
    situations: [
      { id: 'welle', text: 'Eine Welle dreht mit @.', values: ['50', '100', '157', '314'] },
      { id: 'rad', text: 'Ein Rad dreht mit @.', values: ['25', '40', '12,5'] },
      { id: 'turbine', text: 'Eine Turbine dreht mit @.', values: ['1000', '2500'] },
    ],
  },
  {
    id: 'mph-ms',
    levels: [2],
    from: 'mi/h',
    to: 'm/s',
    links: [{ a: 'mi', b: 'm', from: 'mi' }, H_S],
    situations: [
      { id: 'usa', text: 'Auf einer Autobahn in den USA gilt ein Tempolimit von @.', values: ['55', '65', '70', '75'] },
      { id: 'baseball', text: 'Ein Baseball fliegt mit @.', values: ['90', '95', '100'] },
      { id: 'stadt', text: 'In einer Stadt in Großbritannien gilt ein Tempolimit von @.', values: ['20', '30'] },
      { id: 'wind', text: 'Ein Sturm erreicht in Böen @.', values: ['60', '75'] },
    ],
  },
  {
    id: 'dichte',
    levels: [2, 3],
    from: 'g/cm^3',
    to: 'kg/m^3',
    links: [{ a: 'kg', b: 'g', from: 'g' }, { a: 'm', b: 'cm', from: 'cm' }],
    situations: [
      { id: 'alu', text: 'Aluminium hat die Dichte @.', values: ['2,70'] },
      { id: 'eisen', text: 'Eisen hat die Dichte @.', values: ['7,87'] },
      { id: 'kupfer', text: 'Kupfer hat die Dichte @.', values: ['8,96'] },
      { id: 'eis', text: 'Eis hat die Dichte @.', values: ['0,917'] },
      { id: 'blei', text: 'Blei hat die Dichte @.', values: ['11,3'] },
      { id: 'titan', text: 'Titan hat die Dichte @.', values: ['4,51'] },
    ],
  },
  // ------------------------------------------------------------ Klausurniveau
  {
    id: 'dichte-rueck',
    levels: [3],
    from: 'kg/m^3',
    to: 'g/cm^3',
    links: [{ a: 'kg', b: 'g', from: 'kg' }, { a: 'm', b: 'cm', from: 'm' }],
    situations: [
      { id: 'luft', text: 'Luft hat die Dichte @.', values: ['1,2', '1,29'] },
      { id: 'holz', text: 'Fichtenholz hat die Dichte @.', values: ['470', '450'] },
      { id: 'wasser', text: 'Wasser hat bei 20 Grad Celsius die Dichte @.', values: ['998'] },
      { id: 'kork', text: 'Kork hat die Dichte @.', values: ['240', '200'] },
      { id: 'glas', text: 'Glas hat die Dichte @.', values: ['2500'] },
      { id: 'beton', text: 'Beton hat die Dichte @.', values: ['2400', '2300'] },
      { id: 'styropor', text: 'Styropor hat die Dichte @.', values: ['20', '30'] },
    ],
  },
  {
    id: 'kmh2-ms2',
    levels: [3],
    from: 'km/h^2',
    to: 'm/s^2',
    links: [KM_M, H_S],
    situations: [
      { id: 'zug', text: 'Ein Zug beschleunigt mit @.', values: ['6480', '3240', '1620'] },
      { id: 'auto', text: 'Ein Auto beschleunigt mit @.', values: ['25920', '32400', '19440'] },
      { id: 'tram', text: 'Eine Straßenbahn bremst mit @.', values: ['12960', '9720'] },
      { id: 'rad', text: 'Ein Radfahrer beschleunigt mit @.', values: ['3240', '4860'] },
      { id: 'ice', text: 'Ein ICE beschleunigt mit @.', values: ['2592', '3888'] },
    ],
  },
  {
    id: 'ms2-kmh2',
    levels: [3],
    from: 'm/s^2',
    to: 'km/h^2',
    links: [{ a: 'km', b: 'm', from: 'm' }, { a: 'h', b: 's', from: 's' }],
    situations: [
      { id: 'bremsen', text: 'Ein Auto bremst mit @.', values: ['6', '7,5', '8'] },
      { id: 'aufzug', text: 'Ein Aufzug beschleunigt mit @.', values: ['1,2', '0,8', '1,5'] },
      { id: 'fall', text: 'Ein Stein fällt mit der Beschleunigung @.', values: ['9,81'] },
      { id: 'sprint', text: 'Ein Sprinter beschleunigt beim Start mit @.', values: ['4', '5'] },
      { id: 'achterbahn', text: 'Eine Achterbahn bremst mit @.', values: ['8', '10'] },
    ],
  },
  {
    id: 'upm2-rads2',
    levels: [3],
    from: 'U/min^2',
    to: 'rad/s^2',
    links: [{ a: 'U', b: 'rad', from: 'U' }, { a: 'min', b: 's', from: 'min' }],
    situations: [
      { id: 'motor', text: 'Ein Motor läuft mit @ hoch.', values: ['9000', '18000', '36000'] },
      { id: 'zentrifuge', text: 'Eine Zentrifuge wird mit @ schneller.', values: ['54000', '72000'] },
      { id: 'scheibe', text: 'Eine Schleifscheibe bremst mit @.', values: ['12000', '24000'] },
      { id: 'luefter', text: 'Ein Lüfter läuft mit @ an.', values: ['6000', '15000'] },
      { id: 'trommel', text: 'Die Trommel einer Waschmaschine wird mit @ schneller.', values: ['30000', '45000'] },
    ],
  },
  {
    id: 'rads2-upm2',
    levels: [3],
    from: 'rad/s^2',
    to: 'U/min^2',
    links: [{ a: 'U', b: 'rad', from: 'rad' }, { a: 'min', b: 's', from: 's' }],
    situations: [
      { id: 'schleif', text: 'Eine Schleifscheibe beschleunigt mit @.', values: ['15', '25', '40'] },
      { id: 'rotor', text: 'Ein Rotor wird mit @ langsamer.', values: ['3,5', '6', '8,4'] },
      { id: 'kreisel', text: 'Ein Kreisel wird mit @ langsamer.', values: ['1,2', '2,5'] },
      { id: 'motor', text: 'Ein Elektromotor beschleunigt mit @.', values: ['50', '80', '120'] },
    ],
  },
  {
    id: 'lmin-m3s',
    levels: [3],
    from: 'L/min',
    to: 'm^3/s',
    links: [{ a: 'm', b: 'L', aExp: 3, from: 'L' }, { a: 'min', b: 's', from: 'min' }],
    situations: [
      { id: 'hahn', text: 'Ein Wasserhahn liefert @.', values: ['6', '9', '12'] },
      { id: 'pumpe', text: 'Eine Pumpe fördert @.', values: ['250', '400', '150'] },
      { id: 'dusche', text: 'Eine Dusche verbraucht @.', values: ['8', '15'] },
      { id: 'feuerwehr', text: 'Ein Feuerwehrschlauch liefert @.', values: ['800', '1200'] },
      { id: 'kuehlung', text: 'Durch eine Kühlung fließen @.', values: ['30', '45'] },
    ],
  },
  {
    id: 'm3h-ls',
    levels: [3],
    from: 'm^3/h',
    to: 'L/s',
    links: [{ a: 'm', b: 'L', aExp: 3, from: 'm' }, H_S],
    situations: [
      { id: 'luefter', text: 'Ein Lüfter bewegt @ Luft.', values: ['120', '180', '360'] },
      { id: 'kanal', text: 'Durch einen Kanal fließen @.', values: ['900', '1800', '2700'] },
      { id: 'klima', text: 'Eine Klimaanlage bläst @ Luft in einen Raum.', values: ['450', '600'] },
      { id: 'pumpe', text: 'Eine Pumpe fördert @ Wasser.', values: ['36', '54', '72'] },
    ],
  },
]

// Falsche Zahlen in einer Gleichheit (typische Fehler): Schlüssel „a=b“ mit Hochzahlen, wie sie in der Kette stehen
const WRONG_NUMBERS: Readonly<Record<string, readonly { readonly rule: string; readonly n: number }[]>> = {
  'h=s': [{ rule: 'phys-zwischeneinheit', n: 60 }],
  'h=min': [{ rule: 'phys-zeit-dezimal', n: 100 }],
  'min=s': [{ rule: 'phys-zeit-dezimal', n: 100 }],
  'km=m': [{ rule: 'phys-vorsatz-falsch', n: 100 }],
  'm=cm': [
    { rule: 'phys-vorsatz-falsch', n: 10 },
    { rule: 'phys-vorsatz-falsch', n: 1000 },
  ],
  'm=mm': [{ rule: 'phys-vorsatz-falsch', n: 100 }],
  'cm=mm': [{ rule: 'phys-vorsatz-falsch', n: 100 }],
  'kg=g': [{ rule: 'phys-vorsatz-falsch', n: 100 }],
  'U=rad': [
    { rule: 'phys-2pi-vergessen', n: 1 },
    { rule: 'phys-grad-statt-rad', n: 360 },
  ],
  'm^3=L': [{ rule: 'phys-liter', n: 1000000 }],
  // alte Einheiten: Zahl für die Einheit mit anderem Vorsatz (1 mi = 1609,344 m, nicht km; 1 in = 25,4 mm, nicht cm)
  'mi=km': [{ rule: 'phys-vorsatz-falsch', n: 1609.344 }],
  'mi=m': [{ rule: 'phys-vorsatz-falsch', n: 1.609344 }],
  'sm=km': [{ rule: 'phys-vorsatz-falsch', n: 1852 }],
  'in=cm': [{ rule: 'phys-vorsatz-falsch', n: 25.4 }],
  'L=cm^3': [{ rule: 'phys-liter', n: 1 }],
}

const keyOf = (spec: LinkSpec) => `${spec.a}${(spec.aExp ?? 1) === 1 ? '' : `^${spec.aExp}`}=${spec.b}${(spec.bExp ?? 1) === 1 ? '' : `^${spec.bExp}`}`

// Gleichheit mit falscher Zahl auf der Seite b
const withNumber = (eq: Equality, n: number): Equality => {
  const r = parseDecimal(String(n).replace('.', ','))!
  return { a: eq.a, b: { ...eq.b, value: factor(r), tex: n >= 100000 ? pow10Tex(Math.round(Math.log10(n))) : formatLatex(r, { significant: 10, scientific: false }) } }
}

const stepsOf = (links: readonly LinkSpec[]): ChainStep[] => links.map((l) => ({ eq: equality(l.a, l.b, l.aExp ?? 1, l.bExp ?? 1), from: l.from }))

// Kette als Faktoren (ohne Lücken), für Werte von Fehlern
const factorsOf = (value: Rational, start: Unit, steps: readonly ChainStep[]) => buildChain(value, start, steps).chain.links as readonly ChainFactor[]

// Ein falscher Faktor an Stelle i: Regel und Faktor
type WrongLink = { readonly rule: string; readonly link: ChainFactor }

function wrongLinks(specs: readonly LinkSpec[], links: readonly ChainFactor[], i: number, steps: readonly ChainStep[], start: Unit): WrongLink[] {
  const link = links[i]
  const result: WrongLink[] = [{ rule: 'phys-faktor-falsch-herum', link: flipped(link) }]
  if (link.power > 1) result.push({ rule: 'phys-faktor-nicht-potenziert', link: { ...link, power: 1 } })
  for (const w of WRONG_NUMBERS[keyOf(specs[i])] ?? []) {
    const wrongSteps = steps.map((s, k) => (k === i ? { ...s, eq: withNumber(s.eq, w.n) } : s))
    result.push({ rule: w.rule, link: factorsOf(rat(1), start, wrongSteps)[i] })
  }
  return result
}

// Lücke(n): in Grundlagen und Vertiefung eine (bei zwei Faktoren eher die mit Potenz, 2π oder alter Einheit), auf
// Klausurniveau alle
function gapsOf(specs: readonly LinkSpec[], level: Level, links: readonly ChainFactor[], rng: Rng): number[] {
  if (level === 3 || links.length === 1) return links.map((_, i) => i)
  const special = links.map((l, i) => ({ l, i })).filter(({ l, i }) => l.power > 1 || l.num.value.pi !== 0 || l.den.value.pi !== 0 || ['mi', 'in', 'sm', 'U'].includes(specs[i].a))
  if (special.length > 0 && special.length < links.length && rng.chance(0.6)) return [rng.pick(special).i]
  return [rng.int(0, links.length - 1)]
}

const quantity = (value: Rational, u: Unit, significant = 3) => T`${formatLatex(value, { significant })}\,${unitLatex(u)}`

// Schreibweise einer gegebenen Zahl (wie in der Aufgabe, ohne Rundung)
const givenTex = (value: Rational) => formatLatex(value, { significant: 10, scientific: false })

// Zahlenrechnung der Kette: „72 \cdot \frac{1000}{1} \cdot \frac{1}{3600}“
function numbersTex(value: Rational, links: readonly ChainFactor[]): string {
  const frac = (l: ChainFactor) => {
    const f = T`\frac{${l.num.tex}}{${l.den.tex}}`
    return l.power === 1 ? f : T`\left(${f}\right)^{${l.power}}`
  }
  return [givenTex(value), ...links.map(frac)].join(T` \cdot `)
}

// Aufgabe bauen (gaps: Lücken; ohne Angabe nach Stufe gezogen)
export function conversionTask(conv: Conversion, level: Level, rng: Rng, ref: TaskRef, focus?: string): PhysCalc | null {
  const situation = rng.pick(conv.situations)
  const value = parseDecimal(rng.pick(situation.values))!
  const start = unit(conv.from)
  const target = unit(conv.to)
  // Kürzt jeder Faktor eine Einheit des Startwerts, ist ihre Reihenfolge frei: manchmal andersherum
  const free = conv.links.length > 1 && conv.links.every((l) => start.some((t) => t.atom === l.from))
  const reversed = free && rng.chance(0.5)
  const specs = reversed ? [...conv.links].reverse() : conv.links
  const steps = stepsOf(specs)
  const plain = factorsOf(value, start, steps)
  const gaps = gapsOf(specs, level, plain, rng)
  const correct = chainValue(value, plain)
  const resultQuantity = quantity(correct, target)
  const exact = ratEq(roundSignificant(correct).value, correct)
  const givenQuantity = T`${givenTex(value)}\,${unitLatex(start)}`
  const cards = specs.some((l, i) => plain[i].power > 1 || l.aExp || l.bExp) ? ['phys-umrechnen', 'phys-potenz-einheiten'] : ['phys-umrechnen']
  if (specs.some((l) => ['h', 'min', 'U'].includes(l.a))) cards.push('phys-zeit-winkel')

  const chainWith = (open: readonly number[], done: boolean): UnitChain => {
    const { chain } = buildChain(value, start, steps, open)
    return { ...chain, done, resultTex: done ? T`= ${resultQuantity}` : '' }
  }

  // Einheit vor jedem Faktor (wo steht der Baustein, der wegsoll?)
  const before: Unit[] = []
  plain.reduce<Unit>((u, l) => {
    before.push(u)
    return normalizeUnit([...u, ...linkUnit(l)])
  }, start)

  const factorSteps: GuidedStep[] = []
  for (const [k, i] of gaps.entries()) {
    const link = plain[i]
    const fromAtom = specs[i].from
    const fromTex = T`\mathrm{${atomOf(fromAtom).tex.trim()}}`
    const wrong: WrongValue[] = wrongLinks(specs, plain, i, steps, start).map((w) => ({ rule: w.rule, key: linkTex(w.link), content: `$${linkTex(w.link)}$` }))
    const choices = physChoices(rng, { key: linkTex(link), content: `$${linkTex(link)}$` }, wrong, focus)
    if (choices.length < 3) return null
    const power = link.power > 1 ? T` Weil $${fromTex}$ in der Potenz ${link.power} steht, kommt der ganze Faktor in diese Potenz.` : ''
    const exp = before[i].find((t) => t.atom === fromAtom)?.exp ?? 1
    const position = `${i > 0 && !start.some((t) => t.atom === fromAtom) ? 'nach dem vorigen Faktor ' : ''}${exp > 0 ? 'im Zähler' : 'im Nenner'}`
    factorSteps.push({
      id: `faktor-${k + 1}`,
      title: gaps.length > 1 ? `Faktor ${k + 1} von ${gaps.length}` : 'Faktor',
      question: T`Welcher Faktor kürzt die Einheit $${fromTex}$ weg?`,
      choices,
      hint: T`Schreibe $${equalityTex(steps[i].eq)}$ als Bruch mit dem Wert 1. $${fromTex}$ muss auf die andere Seite des Bruchstrichs als in der Größe.`,
      explanation: {
        detailed: T`$${fromTex}$ steht ${position}, also gehört $${fromTex}$ im Faktor auf die andere Seite. Aus $${equalityTex(steps[i].eq)}$ wird der Faktor $${linkTex(link)}$; er hat den Wert 1 und ändert die Größe nicht.${power}`,
        short: T`$${equalityTex(steps[i].eq)}$, so gedreht, dass sich $${fromTex}$ wegkürzt.`,
      },
      established: equalityTex(steps[i].eq),
      cards,
      chain: chainWith(gaps.slice(k), false),
    })
  }

  // Ergebnis: Fehlerwerte aus falschen Faktoren und vergessenen Faktoren
  const wrongValues: { rule: string; value: Rational }[] = []
  for (const i of plain.keys()) {
    for (const w of wrongLinks(specs, plain, i, steps, start)) wrongValues.push({ rule: w.rule, value: chainValue(value, plain.map((l, k) => (k === i ? w.link : l))) })
  }
  if (plain.length > 1) for (const i of plain.keys()) wrongValues.push({ rule: 'phys-faktor-vergessen', value: chainValue(value, plain.filter((_, k) => k !== i)) })
  const wrongResults = tolerantWrongs(correct, wrongValues, (r) => quantity(r, target))
  const resultChoices = physChoices(rng, { key: resultQuantity, content: `$${resultQuantity}$` }, wrongResults, focus)
  if (resultChoices.length < 3) return null
  const cancelledTex = buildChain(value, start, steps).chain.cancelled.map((a) => T`$\mathrm{${atomOf(a).tex.trim()}}$`)
  const resultStep: GuidedStep = {
    id: 'ergebnis',
    title: 'Ergebnis',
    question: T`Wie viel ist das in $${unitLatex(target)}$?`,
    choices: resultChoices,
    hint: 'Kürze die Einheiten, dann rechne die Zahlen aus: alles über dem Bruchstrich mal, durch alles darunter.',
    explanation: {
      detailed: T`${cancelledTex.join(' und ')} kürzen sich weg, übrig bleibt $${unitLatex(target)}$. Die Zahlen: $${numbersTex(value, plain)} ${exact ? '=' : T`\approx`} ${formatLatex(correct)}$.`,
      short: T`$${givenQuantity} ${exact ? '=' : T`\approx`} ${resultQuantity}$`,
    },
    established: T`${givenQuantity} ${exact ? '=' : T`\approx`} ${resultQuantity}`,
    cards,
    chain: chainWith([], true),
    // frei (M10 Schritt 1a-3): Zahl eintippen, die Einheit nennt die Aufgabe
    numeric: physNumeric(correct, wrongResults, unitLatex(target)),
  }

  const gapKey = gaps.length === plain.length ? 'alle' : gaps.join('+')
  return {
    task: {
      ref,
      instruction: 'Rechne um',
      note: situation.text.replace('@', `$${givenQuantity}$`),
      functionLatex: T`${givenQuantity} = \;?\;${unitLatex(target)}`,
      steps: [...factorSteps, resultStep],
      cards,
      resultLatex: T`${givenQuantity} ${exact ? '=' : T`\approx`} ${resultQuantity}`,
    },
    form: `umrechnen:${conv.id}:${level}:${reversed ? 'r' : 'v'}:${gapKey}`,
    substance: `${conv.id}-${situation.id}`,
  }
}

const RULES = ['phys-faktor-falsch-herum', 'phys-faktor-nicht-potenziert', 'phys-zwischeneinheit', 'phys-zeit-dezimal', 'phys-2pi-vergessen', 'phys-grad-statt-rad', 'phys-vorsatz-falsch', 'phys-faktor-vergessen', 'phys-liter']

// Rechenart je Stufe: eine Umrechnung der Stufe, jede gleich oft
function generate(level: Level, rng: Rng, ref: TaskRef, focus?: string): PhysCalc | null {
  const pool = CONVERSIONS.filter((c) => c.levels.includes(level))
  return conversionTask(rng.pick(pool), level, rng, ref, focus)
}

export const UMRECHNEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'umrechnen',
    part: 'umrechnen',
    weights: { 1: 3, 2: 3, 3: 3 },
    errors: RULES,
    free: true,
    generate,
    example(level, rng, sub) {
      const conv = CONVERSIONS.find((c) => c.id === sub) ?? rng.pick(CONVERSIONS.filter((c) => c.levels.includes(level)))
      return conversionTask(conv, level, rng, { level, seed: 1 })
    },
  },
]

// für Tests: die Glieder einer Umrechnung ohne Zufall
export const conversionLinks = (conv: Conversion, value: Rational): readonly ChainLink[] => buildChain(value, unit(conv.from), stepsOf(conv.links)).chain.links
export const conversionTarget = (conv: Conversion): Unit => unit(conv.to)
export { sideLatex }
