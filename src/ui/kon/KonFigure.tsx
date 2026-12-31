import { useState } from 'react'
import { type KonFigure as Figure, konFigure, konFigureText } from '../../engine/kon/figures.ts'
import { ON_BED } from '../../engine/kon/printSpots.ts'
import { BRANCHES, type BranchId, PROCESSES } from '../../engine/kon/processes.ts'
import { type CoreMethod, type MoldMark, type Workpiece, GATING, MOLD, MOLD_VIEW, SAND_STEPS, coreOutline, halfOutline, heightOf, moldPart, riserFoot, riserX, runnerEnd } from '../../engine/kon/sandCasting.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { Arrow } from './parts.tsx'
import { K, pathOf, useSand } from './shapes.tsx'
import { ProcessView } from './ProcessView.tsx'
import { BendFaultView } from './BendFaultView.tsx'
import { BendHolePlay, BendHoleView, BendPartView } from './BendHoleView.tsx'
import { BendSpotView, BendSpotsView } from './BendSpotView.tsx'
import { BendZoneView, FlatView, GrainView, ProfileView, UnfoldView } from './BendView.tsx'
import { SpringPlay, SpringView } from './SpringView.tsx'
import { BeamPlay, BeamView } from './BeamView.tsx'
import { FilletView, SeamPlay, SeamsView } from './SeamView.tsx'
import { GapPlay, GapView } from './GapView.tsx'
import { SolderSpotView, SolderSpotsView } from './SolderSpotView.tsx'
import { LapsView, SoldersView } from './SolderView.tsx'
import { WeldCaseView } from './WeldCaseView.tsx'
import { WeldSpotView, WeldSpotsView } from './WeldSpotView.tsx'
import { BlockView, FlowCurveView, UpsetPlay, UpsetView } from './UpsetView.tsx'
import { CrownView, FibreView, RollPlay, RollView } from './RollView.tsx'
import { CupView, LatticeView, SamplesView, StructView, TexturePlay } from './TextureView.tsx'
import { BedPlay, BedPoseView, BedPosesView, InclineAngleView, InclineView, InfillView, OverhangPlay, PinView, TestBodyView, TracksView } from './PrintPartView.tsx'
import { PrintSpotView, PrintSpotsView } from './PrintSpotView.tsx'
import { AmPrincipleView, AmRunView, AmWayView } from './PrintProcessView.tsx'
import { PyramidView, SlopePlay, SlopeView, StackView, ToolCostsView, UnitCurvesView } from './PrintDataView.tsx'
import { ClosedMold, SandStepView } from './SandStep.tsx'
import { CastingView, SolidifyView } from './CastingView.tsx'
import { BracketsView, BuildsView, ChainView, DesignsTable, StationsView, WorkplanTable } from './AssemblyView.tsx'
import { AssetView, CostPlay, CostsView, MachineTable, PiecesView } from './CostView.tsx'
import { ChamferView, JointView, JointsView } from './JointView.tsx'
import { CohesionPlay, CohesionView } from './CohesionView.tsx'
import { DinTree, ProcessChainView } from './DinView.tsx'
import { PrincipleSpotView, PrincipleSpotsView } from './PrincipleSpotView.tsx'
import { BalanceView, CostShareView, WasteView } from './PrincipleView.tsx'
import { SurfaceView } from './SurfaceView.tsx'
import { TolerancePlay, ToleranceView } from './ToleranceView.tsx'
import { DefectView, GraphiteView, ShrinkView, SpiralView } from './MetalView.tsx'
import { PlatePlay, PlateView, PosesView, ShiftView } from './PlateView.tsx'
import { OptionsTable, TriangleView } from './SelectionView.tsx'
import { StairsPlay, ValueView } from './ValueStairs.tsx'
import { CentreLoadView, CentreView, CentresView } from './CentreView.tsx'
import { CollarView, SeatsView, ShaftView } from './ShaftView.tsx'
import { BlindHoleView, HolePlay } from './ThreadView.tsx'
import { TurnSpotView, TurnSpotsView } from './TurnSpotView.tsx'
import { ShoulderPlay, ShoulderView, ShouldersView } from './UndercutView.tsx'

// Bilder der Konstruktion (M15 Schritt 1a; Ids und Daten in engine/kon/figures.ts). Alles selbst entworfen, Farben --kon-… in
// index.css. Bewegung nur in der Treppe (ValueStairs.tsx) und beim Erstarren (CastingView.tsx), jeweils auf Knopfdruck.

export function KonFigure({ id, tap }: { id: string; tap?: SpotTap }) {
  const figure = konFigure(id)
  if (!figure) return null
  const caption = CAPTION(figure)
  return (
    <figure className="space-y-2 rounded-2xl bg-zinc-50 px-2 py-3 sm:px-3" data-testid="kon-figure" data-kind={figure.kind}>
      {/* eigener Zustand beim Durchblättern: bei einer neuen Id von vorn */}
      <KonDrawing key={id} figure={figure} tap={tap} />
      {caption && <figcaption className="px-1 text-sm text-zinc-600 text-pretty">{caption}</figcaption>}
    </figure>
  )
}

function CAPTION(f: Figure): string | null {
  if (f.kind === 'mold') return f.named ? 'Geschlossene Sandform im Schnitt, bereit zum Gießen' : 'Sandform im Schnitt'
  if (f.kind === 'tree') return 'Gießverfahren nach Form und Modell'
  if (f.kind === 'value' && !f.sketch) return 'Wert eines Teils auf dem Weg durch die Fertigung'
  if (f.kind === 'stairs') return 'Schieb die Regler: Was macht die Durchlaufzeit wirklich kürzer?'
  if (f.kind === 'options') return f.tolerance ? 'Verfahren im Vergleich, Zahlen als Beispiel' : 'Kosten der Verfahren, die genau genug sind'
  if (f.kind === 'graphite') return f.graphite.id === 'ohne' ? 'Metall unter dem Mikroskop' : 'Metall unter dem Mikroskop, dunkel ist Graphit'
  if (f.kind === 'spiral') return f.lengths.length > 1 ? 'Zwei Gießspiralen, gefüllt von der Mitte aus' : 'Gießspirale, gefüllt von der Mitte aus'
  if (f.kind === 'casting' || f.kind === 'solidify') return 'Gussteil in der Sandform, im Schnitt'
  if (f.kind === 'defect') return 'Ausschnitt aus einem Gussteil'
  if (f.kind === 'machines') return `Zahlen als Beispiel${f.rows.some((r) => 'pni'.includes(r)) ? `, kalkulatorischer Zinssatz ${f.rate} %` : ''}`
  if (f.kind === 'costs' && !f.sketch && !f.marks) return 'Kosten im Jahr je nach Stückzahl, unten steht, wer billiger ist'
  if (f.kind === 'costplay') return 'Schieb den Regler: Ab welcher Menge lohnt sich B?'
  if (f.kind === 'asset' && !f.sketch) return 'Wert der Maschine über die Nutzungsdauer'
  if (f.kind === 'pieces') return 'Kosten je Stück bei verschiedenen Mengen'
  if (f.kind === 'plate' || f.kind === 'poses') return plateCaption(f)
  if (f.kind === 'shift') return 'Gestrichelt: hier war die Bohrung vorher'
  if (f.kind === 'plateplay') return 'Gestrichelte Kreise sind die Gewinde im Gehäuse, gefüllte die Bohrungen der Platte. Ist der Pfeil gestrichelt, siehst du die Rückseite.'
  if (f.kind === 'brackets') return 'Halter von vorn, mit Lochabstand, Schrauben und Höhe'
  if (f.kind === 'joint' || f.kind === 'joints') return 'Vereinfacht gezeichnet'
  if (f.kind === 'chamfers') return 'Fügezeit im Vergleich zu scharfen Kanten'
  if (f.kind === 'workplan') return 'Arbeitsplan, Zahlen als Beispiel'
  if (f.kind === 'designs') return `Zahlen als Beispiel${f.euros ? '' : `, eine Stunde Montage kostet ${f.wage} €`}`
  if (f.kind === 'stations') return f.stations.some((s) => 'plate' in s && s.plate.collar) ? 'Teile von vorn, gestrichelter Kreis: Bund an der Rückseite' : 'Teile von vorn, in der richtigen Lage'
  if (f.kind === 'shrink') return 'Platzbedarf des Metalls beim Abkühlen, stark übertrieben'
  if (f.kind === 'shaft') return f.stock ? 'Gestrichelt: Rundstahl als Rohteil, gestreift: Späne' : f.clamp ? 'Welle im Drehfutter, orange der Meißel' : 'Welle von der Seite'
  if (f.kind === 'collar') return 'Gestrichelt: Rundstahl als Rohteil, gestreift: Späne'
  if (f.kind === 'seats') return `Orange Linien: Diese Flächen werden geschliffen.${f.seats.some((s) => s.thread) ? ' Schräge Striche: Gewinde.' : ''}`
  if (f.kind === 'turnspot' || f.kind === 'turnspots') return `Vereinfacht gezeichnet.${turnNote(f.kind === 'turnspot' ? [f.spot.id] : f.tiles.map((t) => t.spot.id))}`
  if (f.kind === 'blindhole') return `Gewindegrundloch M${f.metric.m} im Schnitt`
  if (f.kind === 'holeplay') return 'Schnitt durch die Wand, orange gestrichelt: So weit soll das Gewinde reichen'
  if (f.kind === 'centre' || f.kind === 'centres') return 'Zentrierbohrung im Schnitt, orange: Hier sitzt die Spitze'
  if (f.kind === 'shoulder') return `Wellenabsatz im Schnitt, stark vergrößert${f.faces ? '. Orange: geschliffene Flächen' : ''}`
  if (f.kind === 'shoulders' || f.kind === 'shoulderplay') return 'Wellenabsatz im Schnitt, stark vergrößert. Orange: geschliffene Flächen'
  if (f.kind === 'bendzone') return 'Gebogenes Blech im Schnitt'
  if (f.kind === 'grain') return 'Blech von oben. Die dünnen Linien zeigen die Walzrichtung.'
  if (f.kind === 'bendfault') return FAULT_NOTE[f.fault.id] ?? 'Gebogenes Blech im Schnitt'
  if (f.kind === 'spring') return f.numbers ? 'Dasselbe Blech in zwei Lagen' : 'Rückfederung beim Biegen'
  if (f.kind === 'springplay') return 'Der Schenkel wird bis zum eingestellten Winkel gebogen und dann losgelassen.'
  if (f.kind === 'profile') return f.dims === 'leer' ? 'Blech im Schnitt' : `Blech im Schnitt, ${f.dims === 'aussen' ? 'Außenmaße' : 'Innenmaße'} in mm, Dicke deutlicher gezeichnet`
  if (f.kind === 'flat') return 'Flacher Zuschnitt von oben. Gestrichelt: Biegelinien. Das linke Ende ist der Anfang des Profils.'
  if (f.kind === 'unfold') return 'Dicke und Radius sind deutlicher gezeichnet als im Maßstab.'
  if (f.kind === 'bendhole') return f.dims ? 'Winkel im Schnitt, Maße in mm' : 'Winkel im Schnitt'
  if (f.kind === 'bendholeplay') return 'Vereinfacht: Das Bild zeigt nur, ob sich das Loch verzieht, nicht wie stark.'
  if (f.kind === 'bendpart') return 'Biegeteil im Schnitt, Maße in mm'
  if (f.kind === 'bendspot' || f.kind === 'bendspots') return `Vereinfacht gezeichnet.${bendNote(f.kind === 'bendspot' ? [f.spot.id] : f.tiles.map((t) => t.spot.id))}`
  if (f.kind === 'beam') return 'Teil von der Seite, die Krümmung ist stark übertrieben'
  if (f.kind === 'beamplay') return 'Krümmung und Längen sind stark übertrieben.'
  if (f.kind === 'fillet') return 'Kehlnaht, nicht im Maßstab'
  if (f.kind === 'seams') return 'Links der Querschnitt, rechts die Naht von vorn. Alle Nähte im selben Maßstab.'
  if (f.kind === 'seamplay') return 'Links der Querschnitt der Naht, rechts die Naht von vorn'
  if (f.kind === 'weldspot' || f.kind === 'weldspots') return `Vereinfacht gezeichnet. Braun: Schweißnaht.${weldNote(f.kind === 'weldspot' ? [f] : f.tiles)}`
  if (f.kind === 'weldcase') return `Braun: Schweißnaht. ${CASE_NOTE[f.weldCase.id] ?? 'Im Schnitt gezeichnet.'}`
  if (f.kind === 'solderspot' || f.kind === 'solderspots') return `Im Schnitt, der Lötspalt ist stark vergrößert.${(f.kind === 'solderspot' ? [f] : f.tiles).some((t) => ['stoss', 'rohr', 'boden', 'lang'].includes(t.spot.id)) ? ' Gelb: Lot.' : ''}`
  if (f.kind === 'gap') return f.filled ? 'Nach dem Löten, Spalt stark vergrößert. Gelb: Lot.' : 'Spalt stark vergrößert. Gelb: Lot.'
  if (f.kind === 'gapplay') return 'Zwei Bleche stehen in flüssigem Lot. Vereinfacht: Es kommt nur auf die Richtung an.'
  if (f.kind === 'solders') return 'Balken: vom ersten Weichwerden bis ganz flüssig'
  if (f.kind === 'laps') return 'Beispielwerte aus einem Versuch'
  if (f.kind === 'dintree') return f.main ? 'Einteilung nach DIN 8580' : 'Einteilung nach DIN 8580. Tippe eine Hauptgruppe an.'
  if (f.kind === 'cohesion') return 'Ein Werkstück als Teilchen gezeichnet. Striche: Hier hängen sie zusammen.'
  if (f.kind === 'cohesionplay') return 'Wähle eine Hauptgruppe und lass das Verfahren ablaufen. Striche: Hier hängen die Teilchen zusammen.'
  if (f.kind === 'chain8580') return `Von Anfang bis Ende: ${f.chain.name}`
  if (f.kind === 'principlespot' || f.kind === 'principlespots') return 'Vereinfacht gezeichnet.'
  if (f.kind === 'tolerance' || f.kind === 'toleranceplay') return `Beispielwerte für eine Werkstatt: ${f.chain.name}`
  if (f.kind === 'surfaces') return `${f.part.name}, ${f.part.raw}, vereinfacht im Schnitt`
  if (f.kind === 'waste') return f.product ? f.product.name : 'Von oben nach unten: erst das Beste'
  if (f.kind === 'costshare') return 'Nur die Richtung, keine genauen Werte'
  if (f.kind === 'balance') return f.conflict.name
  if (f.kind === 'upset') return 'Links vorher, rechts nachher, beide im selben Maßstab'
  if (f.kind === 'upsetplay') return 'Zylinder zwischen zwei Platten. Der Bauch durch die Reibung ist vereinfacht berechnet.'
  if (f.kind === 'block') return 'Oben vorher, unten nachher, beide im selben Maßstab'
  if (f.kind === 'rolling') return 'Vereinfacht gezeichnet. Orange Pfeile: So bewegt sich das Werkstück.'
  if (f.kind === 'rollingplay') return 'Vereinfacht gezeichnet. Orange Pfeile: Werkstück, helle Pfeile: Walzen.'
  if (f.kind === 'crown') return 'Walzen und Band von vorn. Durchbiegung und Form der Walzen sind stark übertrieben.'
  if (f.kind === 'fibre') return 'Gewinde im Schnitt. Dünne Linien: Fasern im Werkstoff.'
  if (f.kind === 'flowcurve') return `Beispielwerte, ${f.metal.name} kalt umgeformt${f.mean ? '. Orange: Mittelwert' : ''}`
  if (f.kind === 'grains') return 'Werkstoff unter dem Mikroskop, vereinfacht. Blaue Striche: Lage des Kristallgitters.'
  if (f.kind === 'textureplay') return 'Schnitt längs durch das Blech, vereinfacht. Blaue Striche: Lage des Kristallgitters.'
  if (f.kind === 'samples') return 'Drei Zugproben aus demselben Blech, Beispielwerte'
  if (f.kind === 'cup') return 'Napf nach dem Tiefziehen'
  if (f.kind === 'testbody') return `Teil von der Seite auf dem Druckbett.${f.limits ? ' Orange: nötige Stützen.' : ''}`
  if (f.kind === 'overhangplay') return 'Schichten viel dicker gezeichnet als in Wirklichkeit. Orange: gezeichnete Schräge.'
  if (f.kind === 'incline' || f.kind === 'inclineangle') return 'Teil von der Seite, unten das Druckbett'
  if (f.kind === 'bedpose' || f.kind === 'bedposes' || f.kind === 'bedplay') return `Waagerechte Linien: Schichten.${f.kind === 'bedplay' ? f.part.load ? ' Roter Pfeil: Kraft.' : '' : f.load ? ' Roter Pfeil: Kraft.' : ''}${f.kind === 'bedplay' || f.support ? ' Orange: Stützen.' : ''}`
  if (f.kind === 'printspot' || f.kind === 'printspots') {
    const spots = f.kind === 'printspot' ? [f.spot] : f.tiles.map((t) => t.spot)
    return `Vereinfacht gezeichnet${spots.some((s) => ON_BED.includes(s.id)) ? ', grauer Balken: Druckbett' : ''}`
  }
  if (f.kind === 'tracks') return 'Die Wand von oben'
  if (f.kind === 'pin') return 'Zapfen im Loch von vorn, der Spalt ist größer gezeichnet'
  if (f.kind === 'infill') return 'Drei Teile aufgeschnitten: übliche Füllung, an Verschraubungen, hoch belastet'
  if (f.kind === 'amprinciple' || f.kind === 'amrun') return 'Im Schnitt, die Schichten sind viel dicker gezeichnet als in Wirklichkeit.'
  if (f.kind === 'amway') return 'Orange: Stützen, die man nach dem Druck entfernt'
  if (f.kind === 'pyramid') return 'Kunststoffe für den Druck mit Filament'
  if (f.kind === 'stack') return 'Teil auf dem Druckbett, daneben vier Schichten durch die Lupe'
  if (f.kind === 'slope') return 'Schräge durch die Lupe. Orange gestrichelt: so soll die Fläche sein.'
  if (f.kind === 'slopeplay') return 'Beispiel: ein 30 mm hohes Teil. Orange gestrichelt: so soll die Fläche sein.'
  if (f.kind === 'unitcurves') return 'Nur der Verlauf, keine genauen Werte'
  if (f.kind === 'toolcosts') return 'Zahlen als Beispiel'
  if (f.kind === 'dislocations') return 'Atome im Kristallgitter, vereinfacht. Orange: Hier endet eine Atomreihe mitten im Gitter (Versetzung).'
  return null
}

const CASE_NOTE: Partial<Record<string, string>> = {
  hebel: 'Im Schnitt gezeichnet. Orange gestrichelt: Rohteil, aus dem gefräst wird.',
  zapfen: 'Im Schnitt gezeichnet. Blau: Vorrichtung.',
  konsole: 'Jeweils links von der Seite, rechts von vorn.',
  stuetze: 'Von der Seite gezeichnet.',
}
// Zeichen in den Bildern der Schweißteile erklären, soweit sie vorkommen
function weldNote(tiles: readonly { readonly spot: { readonly id: string }; readonly side: string }[]): string {
  const has = (id: string, side?: string) => tiles.some((t) => t.spot.id === id && (side === undefined || t.side === side))
  return `${has('flaeche') ? ' Orange gestrichelte Linie: Hier wird gefräst.' : ''}${has('halbzeug', 'schlecht') ? ' Orange gestrichelter Umriss: Rohteil.' : ''}${has('absatz', 'gut') ? ' Blau: Vorrichtung.' : ''}`
}

const FAULT_NOTE: Partial<Record<string, string>> = {
  winkel: 'Gebogenes Blech im Schnitt, gestrichelt: so soll es sein',
  radius: 'Gebogenes Blech im Schnitt, gestrichelt: so soll es sein',
  laenge: 'Gebogenes Blech im Schnitt, gestrichelt: so soll es sein',
  wulst: 'Gebogenes Blech von vorn, gestrichelt: so soll es sein',
  loch: 'Gebogenes Blech von oben, links der hochgebogene Schenkel, gestrichelt: so soll das Loch sein',
}
// Zeichen in den Bildern der Biegeteile erklären, soweit sie vorkommen
function bendNote(ids: readonly string[]): string {
  const folds = ids.some((id) => ['absatz', 'kontur', 'ecke', 'wulst'].includes(id))
  const over = ids.includes('ueberbiegen')
  return `${folds ? ' Orange gestrichelte Linie: Hier wird gebogen.' : ''}${over ? ' Orange gestrichelter Umriss: So weit steht der Schenkel im Werkzeug.' : ''}`
}

// Zeichen in den Bildern der Dreh- und Schleifteile erklären, soweit sie vorkommen
function turnNote(ids: readonly string[]): string {
  const stock = ids.includes('absatz') ? ' Gestrichelt: Rundstahl, gestreift: Späne.' : ''
  return `${ids.some((id) => ['vorstehen', 'zugang', 'freistich'].includes(id)) ? ' Orange Linien: Diese Flächen werden geschliffen.' : ''}${stock}`
}

// Zeichen einer Platte erklären: Gewinde, Rückseite, Bund
function plateCaption(f: Extract<Figure, { kind: 'plate' | 'poses' }>): string {
  const collar = f.plate.collar ? ' Der Kreis in der Mitte ist der Bund.' : ''
  if (f.kind === 'plate' && !f.turned) return `Platte von vorn, in der richtigen Lage.${f.plate.mark === 'seite' ? ' Die beschichtete Seite liegt hinten.' : ''}${collar}`
  const back = f.plate.mark === 'pfeil' ? ' Ist der Pfeil gestrichelt, siehst du die Rückseite.' : f.plate.mark === 'seite' ? ' Streifen zeigen die beschichtete Seite.' : ''
  return `Gestrichelte Kreise sind die Gewinde im Gehäuse.${back}${collar}`
}

// Bild ohne Rahmen; label: Beschreibung für Vorlesehilfen (als Antwort)
export function KonDrawing({ figure, tap, label }: { figure: Figure; tap?: SpotTap; label?: string }) {
  switch (figure.kind) {
    case 'sand':
      return (
        <div className="mx-auto max-w-80">
          <SandStepView w={figure.workpiece} step={figure.step} label={label} />
        </div>
      )
    case 'process':
      return (
        <div className="mx-auto max-w-80">
          <ProcessView process={figure.process} label={label} />
        </div>
      )
    case 'flow':
      return <SandFlow w={figure.workpiece} />
    case 'mold':
      return <MoldView w={figure.workpiece} mirrored={figure.mirrored} marks={figure.marks} named={figure.named} focus={figure.focus} label={konFigureText(figure)} tap={tap} />
    case 'cores':
      return <CoresView methods={figure.methods} named={figure.named} tap={tap} />
    case 'tree':
      return <TreeView marked={figure.marked} label={konFigureText(figure)} />
    case 'value':
      return <ValueView figure={figure} label={label ?? konFigureText(figure)} tap={tap} />
    case 'stairs':
      return <StairsPlay chain={figure.chain} label={konFigureText(figure)} />
    case 'options':
      return <OptionsTable rows={figure.rows} tolerance={figure.tolerance} label={konFigureText(figure)} />
    case 'triangle':
      return <TriangleView effects={figure.effects} label={label ?? konFigureText(figure)} />
    case 'graphite':
      return <GraphiteView id={figure.graphite.id} turn={figure.turn} label={label ?? konFigureText(figure)} />
    case 'spiral':
      return <SpiralView lengths={figure.lengths} label={label ?? konFigureText(figure)} />
    case 'casting':
      return <CastingView scene={figure.scene} mode={figure.mode} label={label ?? konFigureText(figure)} tap={tap} />
    case 'solidify':
      return <SolidifyView scene={figure.scene} label={konFigureText(figure)} />
    case 'defect':
      return <DefectView id={figure.defect.id} label={label ?? konFigureText(figure)} />
    case 'shrink':
      return <ShrinkView order={figure.order} label={konFigureText(figure)} tap={tap} />
    case 'machines':
      return <MachineTable figure={figure} label={konFigureText(figure)} />
    case 'costs':
      return <CostsView figure={figure} label={label ?? konFigureText(figure)} tap={tap} />
    case 'costplay':
      return <CostPlay a={figure.a} b={figure.b} count={figure.count} label={konFigureText(figure)} />
    case 'asset':
      return <AssetView price={figure.price} years={figure.years} sketch={figure.sketch} label={label ?? konFigureText(figure)} />
    case 'pieces':
      return <PiecesView line={figure.line} counts={figure.counts} label={konFigureText(figure)} />
    case 'plate':
      return <PlateView plate={figure.plate} pose={figure.pose} turned={figure.turned} judged={figure.judged} label={label ?? konFigureText(figure)} />
    case 'poses':
      return <PosesView plate={figure.plate} poses={figure.poses} judged={figure.judged} label={konFigureText(figure)} tap={tap} />
    case 'shift':
      return <ShiftView before={figure.before} after={figure.after} label={label ?? konFigureText(figure)} />
    case 'plateplay':
      return <PlatePlay start={figure.start} label={konFigureText(figure)} />
    case 'brackets':
      return <BracketsView brackets={figure.brackets} label={konFigureText(figure)} />
    case 'joint':
      return <JointView tile={figure} label={label ?? konFigureText(figure)} />
    case 'joints':
      return <JointsView tiles={figure.tiles} label={konFigureText(figure)} tap={tap} />
    case 'chamfers':
      return <ChamferView label={konFigureText(figure)} />
    case 'workplan':
      return <WorkplanTable rows={figure.rows} label={konFigureText(figure)} />
    case 'designs':
      return <DesignsTable split={figure.split} whole={figure.whole} wage={figure.wage} euros={figure.euros} label={konFigureText(figure)} />
    case 'builds':
      return <BuildsView label={konFigureText(figure)} />
    case 'stations':
      return <StationsView stations={figure.stations} label={konFigureText(figure)} tap={tap} />
    case 'errorchain':
      return <ChainView label={konFigureText(figure)} />
    case 'shaft':
      return <ShaftView shaft={figure.shaft} clamp={figure.clamp} numbers={figure.numbers} stock={figure.stock} label={label ?? konFigureText(figure)} tap={tap} />
    case 'collar':
      return <CollarView collar={figure.collar} rod={figure.rod} label={konFigureText(figure)} />
    case 'seats':
      return <SeatsView seats={figure.seats} corners={figure.corners} label={konFigureText(figure)} tap={tap} />
    case 'turnspot':
      return <TurnSpotView tile={figure} label={label ?? konFigureText(figure)} />
    case 'turnspots':
      return <TurnSpotsView tiles={figure.tiles} label={konFigureText(figure)} tap={tap} />
    case 'blindhole':
      return <BlindHoleView metric={figure.metric} thread={figure.thread} wall={figure.wall} variant={figure.variant} mode={figure.mode} label={label ?? konFigureText(figure)} tap={tap} />
    case 'holeplay':
      return <HolePlay start={figure.core} label={konFigureText(figure)} />
    case 'centre':
      return <CentreView form={figure.form} label={label ?? konFigureText(figure)} />
    case 'centres':
      return <CentresView numbers={figure.numbers} label={konFigureText(figure)} tap={tap} />
    case 'centreload':
      return <CentreLoadView open={figure.open} label={konFigureText(figure)} />
    case 'bendzone':
      return <BendZoneView numbers={figure.numbers} label={label ?? konFigureText(figure)} tap={tap} />
    case 'grain':
      return <GrainView grain={figure.grain} cracked={figure.cracked} label={label ?? konFigureText(figure)} />
    case 'bendfault':
      return <BendFaultView id={figure.fault.id} label={label ?? konFigureText(figure)} />
    case 'spring':
      return <SpringView k={figure.k} s={figure.s} r={figure.r} numbers={figure.numbers} label={label ?? konFigureText(figure)} />
    case 'springplay':
      return <SpringPlay k={figure.k} label={konFigureText(figure)} />
    case 'profile':
      return <ProfileView profile={figure.profile} dims={figure.dims} label={label ?? konFigureText(figure)} />
    case 'flat':
      return <FlatView profile={figure.profile} label={label ?? konFigureText(figure)} />
    case 'unfold':
      return <UnfoldView profile={figure.profile} label={konFigureText(figure)} />
    case 'bendhole':
      return <BendHoleView s={figure.s} r={figure.r} d={figure.d} x={figure.x} dims={figure.dims} label={label ?? konFigureText(figure)} />
    case 'bendholeplay':
      return <BendHolePlay x={figure.x} label={konFigureText(figure)} />
    case 'bendpart':
      return <BendPartView s={figure.s} r={figure.r} y={figure.y} x={figure.x} b={figure.b} label={label ?? konFigureText(figure)} />
    case 'bendspot':
      return <BendSpotView tile={figure} label={label ?? konFigureText(figure)} />
    case 'bendspots':
      return <BendSpotsView tiles={figure.tiles} label={konFigureText(figure)} tap={tap} />
    case 'shoulder':
      return <ShoulderView form={figure.form} faces={figure.faces} ring={figure.ring} label={label ?? konFigureText(figure)} />
    case 'shoulders':
      return <ShouldersView label={konFigureText(figure)} />
    case 'shoulderplay':
      return <ShoulderPlay start={figure} label={konFigureText(figure)} />
    case 'beam':
      return <BeamView beam={figure.beam} seam={figure.seam} bow={figure.bow} label={label ?? konFigureText(figure)} />
    case 'beamplay':
      return <BeamPlay beam={figure.beam} side={figure.side} label={konFigureText(figure)} />
    case 'fillet':
      return <FilletView weld={figure.weld} label={label ?? konFigureText(figure)} />
    case 'seams':
      return <SeamsView welds={figure.welds} label={konFigureText(figure)} />
    case 'seamplay':
      return <SeamPlay label={konFigureText(figure)} />
    case 'weldspot':
      return <WeldSpotView tile={figure} label={label ?? konFigureText(figure)} />
    case 'weldspots':
      return <WeldSpotsView tiles={figure.tiles} label={konFigureText(figure)} tap={tap} />
    case 'weldcase':
      return <WeldCaseView weldCase={figure.weldCase} swapped={figure.swapped} label={konFigureText(figure)} />
    case 'solderspot':
      return <SolderSpotView tile={figure} label={label ?? konFigureText(figure)} />
    case 'solderspots':
      return <SolderSpotsView tiles={figure.tiles} label={konFigureText(figure)} tap={tap} />
    case 'gap':
      return <GapView shape={figure.shape} gap={figure.gap} filled={figure.filled} label={label ?? konFigureText(figure)} />
    case 'gapplay':
      return <GapPlay label={konFigureText(figure)} />
    case 'solders':
      return <SoldersView solders={figure.solders} window={figure.window} label={konFigureText(figure)} />
    case 'laps':
      return <LapsView forces={figure.forces} label={konFigureText(figure)} />
    case 'dintree':
      return <DinTree main={figure.main} sub={figure.sub} label={konFigureText(figure)} />
    case 'cohesion':
      return <CohesionView main={figure.main} shape={figure.shape} label={label ?? konFigureText(figure)} />
    case 'cohesionplay':
      return <CohesionPlay start={figure.start} label={konFigureText(figure)} />
    case 'chain8580':
      return <ProcessChainView chain={figure.chain} steps={figure.steps} label={konFigureText(figure)} />
    case 'principlespot':
      return <PrincipleSpotView tile={figure.tile} label={label ?? konFigureText(figure)} />
    case 'principlespots':
      return <PrincipleSpotsView tiles={figure.tiles} label={konFigureText(figure)} tap={tap} />
    case 'tolerance':
      return <ToleranceView chain={figure.chain} mark={figure.mark} label={konFigureText(figure)} />
    case 'toleranceplay':
      return <TolerancePlay chain={figure.chain} label={konFigureText(figure)} />
    case 'surfaces':
      return <SurfaceView part={figure.part} shown={figure.shown} label={konFigureText(figure)} />
    case 'waste':
      return <WasteView product={figure.product} levels={figure.levels} label={konFigureText(figure)} />
    case 'costshare':
      return <CostShareView label={konFigureText(figure)} />
    case 'balance':
      return <BalanceView conflict={figure.conflict} label={konFigureText(figure)} />
    case 'upset':
      return <UpsetView figure={figure} label={konFigureText(figure)} />
    case 'testbody':
      return <TestBodyView body={figure.body} mirror={figure.mirror} limits={figure.limits} label={label ?? konFigureText(figure)} tap={tap} />
    case 'overhangplay':
      return <OverhangPlay label={konFigureText(figure)} />
    case 'incline':
      return <InclineView figure={figure} label={label ?? konFigureText(figure)} />
    case 'inclineangle':
      return <InclineAngleView angle={figure.angle} solved={figure.solved} label={label ?? konFigureText(figure)} />
    case 'bedpose':
      return <BedPoseView part={figure.part} pose={figure.pose} load={figure.load} support={figure.support} label={label ?? konFigureText(figure)} />
    case 'bedposes':
      return <BedPosesView part={figure.part} poses={figure.poses} load={figure.load} support={figure.support} label={label ?? konFigureText(figure)} tap={tap} />
    case 'bedplay':
      return <BedPlay key={figure.part.id} part={figure.part} label={konFigureText(figure)} />
    case 'printspot':
      return <PrintSpotView tile={figure} label={label ?? konFigureText(figure)} />
    case 'printspots':
      return <PrintSpotsView tiles={figure.tiles} label={label ?? konFigureText(figure)} tap={tap} />
    case 'tracks':
      return <TracksView count={figure.count} nozzle={figure.nozzle} label={label ?? konFigureText(figure)} />
    case 'pin':
      return <PinView pin={figure.pin} gap={figure.gap} hole={figure.hole} label={label ?? konFigureText(figure)} />
    case 'infill':
      return <InfillView label={label ?? konFigureText(figure)} />
    case 'amprinciple':
      return <AmPrincipleView category={figure.category} label={label} />
    case 'amrun':
      return <AmRunView category={figure.category} label={konFigureText(figure)} />
    case 'amway':
      return <AmWayView label={konFigureText(figure)} />
    case 'pyramid':
      return <PyramidView mode={figure.mode} label={label ?? konFigureText(figure)} tap={tap} />
    case 'stack':
      return <StackView height={figure.height} layer={figure.layer} label={label ?? konFigureText(figure)} />
    case 'slope':
      return <SlopeView layers={figure.layers} label={label ?? konFigureText(figure)} />
    case 'slopeplay':
      return <SlopePlay label={konFigureText(figure)} />
    case 'unitcurves':
      return <UnitCurvesView order={figure.order} label={label ?? konFigureText(figure)} tap={tap} />
    case 'toolcosts':
      return <ToolCostsView figure={figure} label={label ?? konFigureText(figure)} />
    case 'upsetplay':
      return <UpsetPlay label={konFigureText(figure)} />
    case 'block':
      return <BlockView before={figure.before} after={figure.after} label={konFigureText(figure)} />
    case 'rolling':
      return <RollView roll={figure.roll} label={label ?? konFigureText(figure)} />
    case 'rollingplay':
      return <RollPlay roll={figure.roll} label={konFigureText(figure)} />
    case 'crown':
      return <CrownView crown={figure.crown} label={konFigureText(figure)} />
    case 'fibre':
      return <FibreView fibre={figure.fibre} label={konFigureText(figure)} />
    case 'flowcurve':
      return <FlowCurveView figure={figure} label={konFigureText(figure)} />
    case 'grains':
      return <StructView struct={figure.struct} variant={figure.variant} label={label ?? konFigureText(figure)} />
    case 'textureplay':
      return <TexturePlay label={konFigureText(figure)} />
    case 'samples':
      return <SamplesView values={figure.values} label={konFigureText(figure)} />
    case 'cup':
      return <CupView cup={figure.cup} label={konFigureText(figure)} />
    case 'dislocations':
      return <LatticeView density={figure.density} label={konFigureText(figure)} />
  }
}

// ---------------------------------------------------------------- Ablauf zum Durchblättern

function SandFlow({ w }: { w: Workpiece }) {
  const [n, setN] = useState(1)
  const step = SAND_STEPS[n - 1]
  const button = 'min-h-11 flex-1 rounded-xl border border-zinc-300 bg-surface px-3 font-medium hover:border-accent-600 disabled:opacity-40'
  return (
    <div className="space-y-3" data-testid="sand-flow" data-step={n}>
      <div className="mx-auto max-w-80">
        <SandStepView w={w} step={step} />
      </div>
      {/* Höhe für den längsten Text, damit die Knöpfe beim Blättern stehen bleiben */}
      <div className="min-h-32 space-y-1 px-1 sm:min-h-24" aria-live="polite">
        <p className="text-sm text-zinc-500">
          Bild {n} von {SAND_STEPS.length}
        </p>
        <p className="font-semibold text-pretty">{step.text}</p>
        <p className="text-sm text-pretty text-zinc-600">{step.why}</p>
      </div>
      <div className="flex gap-2">
        <button type="button" className={button} disabled={n === 1} onClick={() => setN(n - 1)}>
          Zurück
        </button>
        <button type="button" className={button} disabled={n === SAND_STEPS.length} onClick={() => setN(n + 1)}>
          Weiter
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Geschlossene Form mit Nummern

// Hohlraum ohne den Kern: links und rechts davon je ein Umriss (die Naht in der Teilungsebene fällt weg)
function cavityOutline(w: Workpiece): string {
  const side = (mirror: 1 | -1) => {
    const inside = (p: { x: number }) => mirror * (p.x - MOLD.axis) > 0
    // obere Hälfte von der Achse nach außen, untere von außen zur Achse
    const [up, low] = [halfOutline(w, -1, false).filter(inside), halfOutline(w, 1, false).filter(inside)]
    const outward = (points: typeof up) => (mirror === 1 ? points : [...points].reverse())
    const core = { x: MOLD.axis + mirror * w.core, y: 0 }
    return pathOf([{ ...core, y: -heightOf(w.upper) }, ...outward(up), ...outward(low).reverse(), { ...core, y: heightOf(w.lower) }])
  }
  return side(1) + side(-1)
}

// Fläche zum Antippen je Teil, in Koordinaten der Form
function partPath(w: Workpiece, part: MoldMark['part']): string {
  const { sprueX: s, sprueTop: a, sprueBottom: b, runner, riserHalf: r } = GATING
  const x = riserX(w)
  const wall = MOLD.wall
  switch (part) {
    case 'einguss':
      return `M${s - a} ${-MOLD.cope}H${s + a}L${s + b} ${-runner}H${s - b}Z`
    case 'lauf':
      return `M${s - b} 0V${-runner}H${runnerEnd(w)}V0Z`
    case 'speiser':
      return `M${x - r - 1} ${-MOLD.cope}H${x + r + 1}L${x + r} ${riserFoot(w)}H${x - r}Z`
    case 'oberkasten':
      return `M${-wall} ${-MOLD.cope}H0V-1H${-wall}ZM${MOLD.width} ${-MOLD.cope}h${wall}V-1h${-wall}Z`
    case 'unterkasten':
      return `M${-wall} 1H0V${MOLD.drag}H${-wall}ZM${MOLD.width} 1h${wall}V${MOLD.drag}h${-wall}Z`
    case 'teilung':
      return `M${-wall - 2} -1.4H${MOLD.width + wall + 2}V1.4H${-wall - 2}Z`
    case 'kern':
      return `M${MOLD.axis - w.core} ${-heightOf(w.upper)}h${2 * w.core}V${heightOf(w.lower)}h${-2 * w.core}Z`
    case 'kernmarke': {
      const end = heightOf(w.lower)
      const top = -heightOf(w.upper)
      return `M${MOLD.axis - w.core} ${end}h${2 * w.core}v${w.mark}h${-2 * w.core}ZM${MOLD.axis - w.core} ${top}h${2 * w.core}v${-w.mark}h${-2 * w.core}Z`
    }
    case 'hohlraum':
      return cavityOutline(w)
    case 'formsand':
      return `M0 ${-MOLD.cope}H${MOLD.width}V${MOLD.drag}H0Z`
  }
}
// kleine Teile über großen: Reihenfolge der Tippflächen von unten nach oben
const TAP_ORDER: readonly MoldMark['part'][] = ['formsand', 'hohlraum', 'kern', 'kernmarke', 'unterkasten', 'oberkasten', 'einguss', 'speiser', 'lauf', 'teilung']

type MoldProps = { w: Workpiece; mirrored: boolean; marks: readonly MoldMark[]; named: boolean; focus: MoldMark['part'] | null; label: string; tap?: SpotTap }

function MoldView({ w, mirrored, marks, named, focus, label, tap }: MoldProps) {
  const sand = useSand()
  const { width, height, scale, left, parting } = MOLD_VIEW
  const transform = mirrored ? `translate(${width - left} ${parting}) scale(${-scale} ${scale})` : `translate(${left} ${parting}) scale(${scale})`
  const spotOf = (m: MoldMark) => String(marks.indexOf(m) + 1)
  const shapes: TapShape[] = [...marks].sort((a, b) => TAP_ORDER.indexOf(a.part) - TAP_ORDER.indexOf(b.part)).map((m) => ({ spot: spotOf(m), d: partPath(w, m.part) }))
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label}>
        {sand.defs}
        <g transform={transform}>
          <ClosedMold w={w} sand={sand.fill} />
          {focus && <path d={focus === 'kern' ? pathOf(coreOutline(w)) : partPath(w, focus)} fillRule="evenodd" fill="var(--accent-600)" fillOpacity={0.45} stroke="var(--accent-700)" strokeWidth={1.8} strokeLinejoin="round" data-focus={focus} />}
          {tap && (
            <g opacity={0.8}>
              <TapLayer shapes={shapes} tap={tap} part="under" />
            </g>
          )}
        </g>
        {!focus && marks.map((m) => (
          <g key={m.part}>
            {m.to && (
              <>
                <path d={`M${m.x} ${m.y}L${m.to.x} ${m.to.y}`} stroke="var(--color-zinc-700)" strokeWidth={1.3} />
                <circle cx={m.to.x} cy={m.to.y} r={2.4} fill="var(--color-zinc-700)" stroke="var(--surface)" strokeWidth={0.8} />
              </>
            )}
          </g>
        ))}
        {/* hervorgehobenes Teil: ohne Nummer, sein Name steht darunter */}
        {!focus && !tap && marks.map((m) => <SpotMark key={m.part} x={m.x} y={m.y} spot={spotOf(m)} />)}
        {tap && <g transform={transform}><TapLayer shapes={shapes} tap={tap} part="over" /></g>}
        {tap && marks.map((m) => <SpotMark key={m.part} x={m.x} y={m.y} spot={spotOf(m)} tap={tap} hit={13} />)}
      </svg>
      {named && focus && (
        <p className="text-center font-medium" data-testid="mold-focus">
          {moldPart(focus).name}
        </p>
      )}
      {named && !focus && (
        <ol className="grid grid-cols-2 gap-x-3 gap-y-1 px-1 text-sm sm:grid-cols-3" data-testid="mold-names">
          {marks.map((m) => (
            <li key={m.part} className="flex gap-1.5">
              <span className="w-5 shrink-0 text-right font-semibold text-zinc-700">{spotOf(m)}</span>
              <span className="min-w-0 hyphens-auto">{moldPart(m.part).name}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Drei Kernverfahren

const CORE_W = 104

function CoresView({ methods, named, tap }: { methods: readonly CoreMethod[]; named: boolean; tap?: SpotTap }) {
  const sand = useSand()
  const shapes: TapShape[] = methods.map((_, i) => ({ spot: String(i + 1), d: `M${i * CORE_W + 8} 22h${CORE_W - 12}v118h${-(CORE_W - 12)}Z` }))
  return (
    <div className="space-y-1">
      <svg viewBox="0 0 316 146" className="mx-auto block h-auto w-full max-w-[34rem]" role="img" aria-label={named ? methods.map((m) => `${m.name}: ${m.seen}`).join(' ') : methods.map((m, i) => `Bild ${i + 1}: ${m.seen}`).join(' ')}>
        {sand.defs}
        {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
        {methods.map((m, i) => (
          <g key={m.id} transform={`translate(${i * CORE_W + 6} 0)`} data-core={m.id}>
            {CORE_DRAW[m.id](sand.fill)}
          </g>
        ))}
        {[1, 2].map((i) => (
          <path key={i} d={`M${i * CORE_W + 3} 26V138`} stroke="var(--color-zinc-300)" strokeWidth={1} />
        ))}
        {!named && methods.map((m, i) => <SpotMark key={m.id} x={i * CORE_W + 18} y={13} spot={String(i + 1)} tap={tap} />)}
        {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      </svg>
      {named && (
        <ul className="mx-auto grid max-w-[34rem] grid-cols-3 gap-2 text-center text-sm font-medium">
          {methods.map((m) => (
            <li key={m.id} className="hyphens-auto">
              {m.name.replace('-Verfahren', '')}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Kernkasten (50 breit) mit Sand; Unterschied: was den Sand hart macht
const Box = ({ sand }: { sand: string }) => (
  <g>
    <path d="M22 70H34V116H64V70H76V128H22Z" fill={K.metal} stroke={K.line} strokeWidth={1} strokeLinejoin="round" />
    <rect x={34.5} y={70} width={29} height={45.5} fill={sand} />
  </g>
)

const CORE_DRAW: Record<CoreMethod['id'], (sand: string) => React.ReactNode> = {
  // Haube mit Zuleitung, Nebel strömt durch den Sand nach unten
  cold: (sand) => (
    <>
      <Box sand={sand} />
      <path d="M26 66L36 50H62L72 66Z" fill={K.box} />
      <path d="M49 50V34H80" stroke={K.box} strokeWidth={6} fill="none" strokeLinejoin="round" />
      {[41, 49, 57].map((x) => (
        <Arrow key={x} from={{ x, y: 74 }} to={{ x, y: 108 }} color={K.gas} width={2.4} head={6.5} />
      ))}
      <g fill={K.gas}>
        {[[84, 30], [90, 35], [85, 39], [92, 28], [94, 40]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={1.8} />
        ))}
      </g>
      <path d="M40 128v5M49 128v5M58 128v5" stroke={K.gas} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="0.1 4" />
    </>
  ),
  // Heizstäbe im Kasten, Wärme strömt in den Sand
  hot: (sand) => (
    <>
      <Box sand={sand} />
      <g fill={K.melt} stroke={K.line} strokeWidth={0.7}>
        {[78, 92, 106].map((y) => (
          <g key={y}>
            <circle cx={28} cy={y} r={3.4} />
            <circle cx={70} cy={y} r={3.4} />
          </g>
        ))}
      </g>
      {[85, 99].map((y) => (
        <g key={y}>
          <Arrow from={{ x: 34, y }} to={{ x: 46, y }} color={K.melt} width={2.4} head={6} />
          <Arrow from={{ x: 64, y }} to={{ x: 52, y }} color={K.melt} width={2.4} head={6} />
        </g>
      ))}
      {[37, 49, 61].map((x) => (
        <path key={x} d={`M${x} 64q-4 -5 0 -10t0 -10`} stroke={K.melt} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      ))}
    </>
  ),
  // zwei Kannen über einem Mischer, der Kasten steht einfach da, daneben eine Uhr
  kalt: (sand) => (
    <>
      <Box sand={sand} />
      <path d="M32 26h34l-9 26H41z" fill={sand} stroke={K.box} strokeWidth={3} strokeLinejoin="round" />
      <path d="M36 20c-3.4 4.6 -2.6 7 0 7s3.4 -2.4 0 -7z" fill={K.gas} transform="translate(5 -10)" />
      <path d="M36 20c-3.4 4.6 -2.6 7 0 7s3.4 -2.4 0 -7z" fill={K.wax} transform="translate(21 -10)" />
      <path d="M49 54v11" stroke={K.grain} strokeWidth={5} strokeDasharray="1.5 2" />
      <circle cx={88} cy={48} r={11} fill={K.air} stroke={K.line} strokeWidth={1.8} />
      <path d="M88 41v7l5 3" stroke={K.line} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
}

// ---------------------------------------------------------------- Verfahrensbaum

function TreeView({ marked, label }: { marked: readonly string[]; label: string }) {
  const branches = Object.keys(BRANCHES) as BranchId[]
  return (
    <div className="@container">
    <div role="group" aria-label={label} className="grid gap-2 @xl:grid-cols-3" data-testid="kon-tree">
      {branches.map((b) => {
        const own = PROCESSES.filter((p) => p.branch === b)
        const active = marked.length === 0 || own.some((p) => marked.includes(p.id))
        return (
          <section key={b} className={`rounded-xl border bg-surface p-2.5 ${active ? 'border-accent-600' : 'border-zinc-200'}`} data-branch={b}>
            <p className="text-sm font-semibold text-pretty">{BRANCHES[b].name}</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {own.map((p) => {
                const on = marked.includes(p.id)
                return (
                  <li key={p.id} data-marked={on || undefined} className={`rounded-lg px-2 py-1 text-sm ${on ? 'bg-accent-700 font-semibold text-on-accent' : 'bg-zinc-100 text-zinc-700'}`}>
                    {p.name.replace('Druckgießen mit ', 'Druckguss, ')}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
    </div>
  )
}
