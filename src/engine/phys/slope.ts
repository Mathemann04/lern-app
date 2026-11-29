import { type ForceArrow, type ForceFigure, type ForcePlay, type ForceTilt, type Pt, type SceneProp, type SlopeSpec, G, add, dir, bodiesOf, onBox, placeLabels, placeMotion, playFrame, rad, spanGeometry, tipOf, viewOf } from './forces.ts'
import { numLatex, plainLatex } from './gravity.ts'

// Bild „Schiefe Ebene“ (Physik, M10 Schritt 3c-1) als reine Daten: Keil mit dem Winkel am Fuß (links), der Körper auf der Ebene,
// die Gewichtskraft mit ihren Komponenten (Hangabtrieb längs der Ebene, F_G,⊥ in die Ebene hinein; dünn und gestrichelt mit
// Hilfslinien zur Spitze von F_G), Normalkraft, Reibung, Seilkraft oder waagerechte Kraft im Verhältnis der Beträge. In den
// Schritten nur das Gegebene (Körper und F_G, bei der Neigung aus Maßen die Maßlinien), beim Ergebnis alles und der Regler für die
// Neigung (ForceFigure.tilt): Zu jedem Winkel rechnet tiltFigure das Bild neu, tiltReadout die Werte. Ab dem Grenzwinkel rutscht der
// Körper (state „rutscht“, „Loslassen“ lässt ihn hinabgleiten). Koordinaten wie in forces.ts (y nach oben, Winkel in Grad).

const T = String.raw

export const FG_TEX = T`F_\mathrm{G}`
// Hangabtriebskraft (Zeichen der Vorlesung; im Lehrbuch heißt F_H die Haftreibung)
export const FH_TEX = T`F_\mathrm{H}`
export const FQ_TEX = T`F_{\mathrm{G},\perp}`
export const FN_TEX = T`F_\mathrm{N}`
export const FRH_TEX = T`F_\mathrm{RH}`
export const FRG_TEX = T`F_\mathrm{RG}`
export const FRH_MAX_TEX = T`F_\mathrm{RH,max}`
export const FS_TEX = T`F_\mathrm{S}`
// waagerechte Kraft, die den Körper hält
export const FW_TEX = 'F'

// Winkel in Grad als LaTeX: ganze Zahl oder eine Nachkommastelle (Regler ohne Raster)
export const degLatex = (d: number) => T`${Number.isInteger(d) ? String(d) : d.toFixed(1).replace('.', '{,}')}^\circ`

export const sind = (d: number) => Math.sin(rad(d))
export const cosd = (d: number) => Math.cos(rad(d))
export const tand = (d: number) => Math.tan(rad(d))

// Länge der Ebene im Bild, Körper, Länge von F_G, Lage des Körpers (Anteil der Länge vom Fuß)
const L = 240
const W = 52
const H = 34
const K = 72
const AT = 0.6
const MIN_ARROW = 10
// echte Kräfte (nicht die Komponenten) sind mindestens so lang, damit auch eine kleine Reibung oder Haltekraft mit Namen dasteht
export const MIN_FORCE = 16

// ---------------------------------------------------------------- Kräfte zu einem Winkel

export type SlopeState = 'glatt' | 'haftet' | 'rutscht' | 'zug' | 'waagerecht' | 'hinauf'
export type SlopeForces = {
  readonly FG: number
  readonly FH: number
  readonly FQ: number
  readonly FN: number
  // Reibung: Betrag, Art, Richtung (up: die Ebene hinauf)
  readonly friction: { readonly size: number; readonly kind: 'haft' | 'gleit'; readonly up: boolean } | null
  // Seilkraft längs der Ebene hinauf (zug), waagerechte Kraft (waagerecht)
  readonly pull: number | null
  readonly push: number | null
  // Beschleunigung längs der Ebene in m/s², positiv: die Ebene hinab
  readonly a: number
  readonly state: SlopeState
}

// Haftet der Körper bei diesem Winkel? (tan α ≤ μ_H; ohne μ_H nie)
export const holds = (alpha: number, muH: number | undefined) => muH !== undefined && tand(alpha) <= muH + 1e-12

export function slopeForces(spec: SlopeSpec, alpha: number): SlopeForces {
  const FG = spec.m * G
  const FH = FG * sind(alpha)
  const FQ = FG * cosd(alpha)
  const muG = spec.muG ?? 0
  const base = { FG, FH, FQ, FN: FQ, friction: null, pull: null, push: null }
  switch (spec.mode) {
    case 'glatt':
      return { ...base, a: G * sind(alpha), state: 'glatt' }
    case 'reibung':
      return holds(alpha, spec.muH)
        ? { ...base, friction: { size: FH, kind: 'haft', up: true }, a: 0, state: 'haftet' }
        : { ...base, friction: { size: muG * FQ, kind: 'gleit', up: true }, a: G * (sind(alpha) - muG * cosd(alpha)), state: 'rutscht' }
    case 'zug': {
      const a = spec.a ?? 0
      return { ...base, friction: muG > 0 ? { size: muG * FQ, kind: 'gleit', up: false } : null, pull: spec.m * (a + G * sind(alpha) + muG * G * cosd(alpha)), a: -a, state: 'zug' }
    }
    case 'waagerecht':
      return { ...base, FN: FG / cosd(alpha), push: FG * tand(alpha), a: 0, state: 'waagerecht' }
    case 'hinauf':
      return { ...base, friction: muG > 0 ? { size: muG * FQ, kind: 'gleit', up: false } : null, a: G * (sind(alpha) + muG * cosd(alpha)), state: 'hinauf' }
  }
}

// ---------------------------------------------------------------- Bild

export type SlopeFigureSpec = {
  readonly spec: SlopeSpec
  readonly alpha: number
  readonly stage: 'given' | 'done'
  // Name des Winkels am Fuß (ohne Angabe die Zahl in Grad)
  readonly angleTex?: string
  // Maßlinien der Rampe (Neigung aus Maßen): Länge längs der Schräge oder Grundseite, dazu die Höhe
  readonly dims?: 'laenge' | 'grund'
}

// Teile der Szene, deren Nummern das Abspielen braucht
type Built = { readonly props: SceneProp[]; readonly arrows: ForceArrow[]; readonly moving: readonly number[] }

function build(o: SlopeFigureSpec): Built {
  const alpha = o.alpha
  const P0: Pt = { x: -L / 2, y: 0 }
  const P1 = add(P0, dir(alpha), L)
  const foot: Pt = { x: P1.x, y: 0 }
  const S = add(P0, dir(alpha), L * AT)
  const C = onBox(S, alpha, 0, H / 2)
  const props: SceneProp[] = [
    { kind: 'wedge', points: [P0, foot, P1], corner: P0, from: 0, to: alpha, tex: o.angleTex ?? degLatex(alpha) },
    { kind: 'box', center: C, w: W, h: H, angle: alpha, main: true },
  ]
  const moving = [1]
  if (o.dims) {
    props.push({ kind: 'span', from: foot, to: P1, tex: 'h', shift: -16 })
    if (o.dims === 'laenge') props.push({ kind: 'span', from: P0, to: P1, tex: 'l', shift: H + 26 })
    else props.push({ kind: 'span', from: P0, to: foot, tex: 'b', shift: -16 })
  }
  const f = slopeForces(o.spec, alpha)
  const lenOf = (size: number) => (K * size) / f.FG
  const forceLen = (size: number) => (size > 0 ? Math.max(MIN_FORCE, lenOf(size)) : 0)
  const raw: Omit<ForceArrow, 'label'>[] = [{ id: 'fg', tex: FG_TEX, from: C, angle: 270, length: K, tone: 'a' }]
  if (o.stage === 'done') {
    if (f.state !== 'waagerecht') {
      raw.push({ id: 'fh', tex: FH_TEX, from: C, angle: 180 + alpha, length: lenOf(f.FH), tone: 'a', component: true })
      raw.push({ id: 'fq', tex: FQ_TEX, from: C, angle: 270 + alpha, length: lenOf(f.FQ), tone: 'a', component: true })
    }
    raw.push({ id: 'fn', tex: FN_TEX, from: onBox(S, alpha, 0.3 * W, 0), angle: 90 + alpha, length: forceLen(f.FN), tone: 'b' })
    if (f.friction && f.friction.size > 0)
      raw.push({ id: 'fr', tex: f.friction.kind === 'haft' ? FRH_TEX : FRG_TEX, from: onBox(S, alpha, f.friction.up ? -0.25 * W : -0.1 * W, 0), angle: f.friction.up ? alpha : 180 + alpha, length: forceLen(f.friction.size), tone: 'r' })
    if (f.pull !== null) raw.push({ id: 'fs', tex: o.spec.pullTex ?? FS_TEX, from: onBox(C, alpha, W / 2, 0), angle: alpha, length: forceLen(f.pull), tone: 'c' })
    if (f.push !== null) raw.push({ id: 'fw', tex: FW_TEX, from: C, angle: 0, length: forceLen(f.push), tone: 'c' })
  }
  // zu kurze Pfeile (kleiner Winkel) haben keinen Platz für ihren Namen; die Namen der Maßlinien und des Winkels stehen fest, die
  // Kraftnamen weichen ihnen aus (als Pfeile ohne Länge an der Stelle des Namens)
  const fixedNames: ForceArrow[] = props.flatMap((p): ForceArrow[] => {
    if (p.kind === 'span') return [{ id: `name-${p.tex}`, tex: p.tex, from: spanGeometry(p).label, angle: 0, length: 0, tone: 'a', label: spanGeometry(p).label }]
    if (p.kind === 'wedge') {
      const at = add(p.corner, dir((p.from + p.to) / 2), 52)
      return [{ id: 'name-wedge', tex: p.tex, from: at, angle: 0, length: 0, tone: 'a', label: at }]
    }
    return []
  })
  const arrows = placeLabels(
    raw.filter((a) => a.length >= MIN_ARROW),
    bodiesOf(props),
    fixedNames,
  )
  if (o.stage === 'done') {
    const tip = (id: string) => tipOf(arrows.find((a) => a.id === id)!)
    for (const id of ['fh', 'fq'])
      if (arrows.some((a) => a.id === id)) {
        moving.push(props.length)
        props.push({ kind: 'path', points: [tip(id), tip('fg')] })
      }
    // Pfeile für a (und v beim Hinaufgleiten bzw. gleichförmigen Hinaufziehen) über dem Körper
    const motions: SceneProp[] = []
    const above = (shift: number) => onBox(S, alpha, shift, H + 22)
    const motion = (from: Pt, angle: number, tex: string): SceneProp => ({ kind: 'motion', from, angle, length: 30, tex, label: add(add(from, dir(angle), 38), dir(alpha + 90), 2) })
    if (f.state === 'hinauf') motions.push(motion(above(-0.1 * W), alpha, 'v'), motion(above(0.1 * W), 180 + alpha, 'a'))
    else if (f.state === 'zug' && !o.spec.still) motions.push(o.spec.down ? motion(above(0.2 * W), 180 + alpha, 'v') : motion(above(-0.2 * W), alpha, f.a === 0 ? 'v' : 'a'))
    else if (f.a > 1e-9) motions.push(motion(above(0.2 * W), 180 + alpha, 'a'))
    for (const m of motions) {
      moving.push(props.length)
      props.push(m)
    }
  }
  return { props: o.stage === 'done' ? placeMotion(props, arrows) : props, arrows, moving }
}

export function slopeFigure(o: SlopeFigureSpec): ForceFigure {
  const { props, arrows } = build(o)
  return { props, arrows, view: viewOf(props, arrows), body: o.spec.body }
}

// ---------------------------------------------------------------- Regler für die Neigung

// Körper rutscht (glatt oder über dem Grenzwinkel): „Loslassen“ lässt ihn bis kurz vor den Fuß gleiten
const sliding = (s: SlopeState) => s === 'glatt' || s === 'rutscht'

// Bild zum Winkel beta (ganze Grad) mit dem Abspielen, wenn der Körper rutscht
export function tiltFigure(tilt: ForceTilt, beta: number): ForceFigure {
  const o: SlopeFigureSpec = { spec: tilt.spec, alpha: beta, stage: 'done' }
  const { props, arrows, moving } = build(o)
  const f = slopeForces(tilt.spec, beta)
  const fig: ForceFigure = { props, arrows, view: viewOf(props, arrows), body: tilt.spec.body }
  if (!sliding(f.state)) return fig
  const play: ForcePlay = {
    dirs: [{ x: 0, y: 0 }, dir(180 + beta)],
    groups: props.map((_, i) => (moving.includes(i) ? 1 : 0)),
    arrowGroups: Object.fromEntries(arrows.map((a) => [a.id, 1])),
    // bis kurz vor den Namen des Winkels am Fuß
    travel: 0.28 * L,
    a: f.a,
    duration: 1,
    words: '',
    caption: '',
  }
  return { ...fig, play }
}

// fester Ausschnitt für alle Winkel des Reglers (Anfang und Ende des Rutschens), damit das Bild beim Verschieben nicht springt
export function tiltView(tilt: ForceTilt): ForceFigure['view'] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const betas = new Set([tilt.max, tilt.alpha])
  for (let beta = tilt.min; beta < tilt.max; beta += 3) betas.add(beta)
  for (const beta of betas) {
    const fig = tiltFigure(tilt, beta)
    for (const share of fig.play ? [0, 1] : [0]) {
      const frame = playFrame(fig, share)
      const v = viewOf(frame.props, frame.arrows, 14)
      x0 = Math.min(x0, v.x)
      y0 = Math.min(y0, v.y)
      x1 = Math.max(x1, v.x + v.w)
      y1 = Math.max(y1, v.y + v.h)
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// Ergebnisbild mit Regler: Startwinkel der Aufgabe, fester Ausschnitt
export function tiltResult(tilt: ForceTilt): ForceFigure {
  const { props, arrows } = build({ spec: tilt.spec, alpha: tilt.alpha, stage: 'done' })
  return { props, arrows, view: tiltView(tilt), body: tilt.spec.body, tilt }
}

const n3 = (x: number) => numLatex(x)
const spoken = (d: number) => (Number.isInteger(d) ? String(d) : d.toFixed(1).replace('.', ','))
const force = (spec: SlopeSpec, newton: number) => (spec.kN ? T`${n3(newton / 1000)}\,\mathrm{kN}` : T`${n3(newton)}\,\mathrm{N}`)
const accel = (a: number) => T`${n3(a)}\,\mathrm{m/s^2}`

// Anzeige unter dem Bild: Zeilen (LaTeX), Zustand und ein Satz für Vorlesehilfen
export function tiltReadout(tilt: ForceTilt, beta: number): { readonly lines: readonly string[]; readonly state: SlopeState; readonly words: string } {
  const spec = tilt.spec
  const f = slopeForces(spec, beta)
  const angle = T`\alpha = ${degLatex(beta)}`
  const first = T`${angle} \quad ${FH_TEX} = ${force(spec, f.FH)} \quad ${FN_TEX} = ${force(spec, f.FN)}`
  // Reibungszahl wie gegeben (höchstens drei Nachkommastellen), nicht auf drei gültige Ziffern aufgefüllt
  const muH = spec.muH !== undefined ? plainLatex(spec.muH) : ''
  switch (f.state) {
    case 'glatt':
      return { lines: [first, T`a = g\sin\alpha = ${accel(f.a)}`], state: f.state, words: `Neigung ${spoken(beta)} Grad: Ohne Reibung rutscht der Körper hinab.` }
    case 'haftet':
      return {
        lines: [first, T`\tan\alpha = ${n3(tand(beta))} \le \mu_\mathrm{H} = ${muH}`, T`\text{haftet:}\ ${FRH_TEX} = ${FH_TEX}`],
        state: f.state,
        words: `Neigung ${spoken(beta)} Grad: Der Körper haftet, die Haftreibung ist so groß wie der Hangabtrieb.`,
      }
    case 'rutscht':
      return {
        lines: [first, T`\tan\alpha = ${n3(tand(beta))} > \mu_\mathrm{H} = ${muH}`, T`\text{rutscht:}\ a = ${accel(f.a)}`],
        state: f.state,
        words: `Neigung ${spoken(beta)} Grad: Der Körper rutscht, die Haftreibung reicht nicht mehr.`,
      }
    case 'zug':
      return {
        lines: [first, T`${spec.pullTex ?? FS_TEX} = ${force(spec, f.pull!)}`],
        state: f.state,
        words: spec.still
          ? `Neigung ${spoken(beta)} Grad: Eine Kraft längs der Ebene hält den Körper fest.`
          : spec.down
            ? `Neigung ${spoken(beta)} Grad: Das Seil hält den Körper, während er gleichförmig hinabgleitet.`
            : `Neigung ${spoken(beta)} Grad: Das Seil zieht den Körper die Ebene hinauf.`,
      }
    case 'waagerecht':
      return {
        lines: [T`${angle} \quad ${FW_TEX} = m\,g\tan\alpha = ${force(spec, f.push!)}`, T`${FN_TEX} = \frac{m\,g}{\cos\alpha} = ${force(spec, f.FN)}`],
        state: f.state,
        words: `Neigung ${spoken(beta)} Grad: Die waagerechte Kraft hält den Körper.`,
      }
    case 'hinauf': {
      const s = (spec.v0 ?? 0) ** 2 / (2 * f.a)
      return { lines: [first, T`a = ${accel(f.a)} \quad s = \frac{v_0^2}{2\,a} = ${n3(s)}\,\mathrm{m}`], state: f.state, words: `Neigung ${spoken(beta)} Grad: Der Körper gleitet hinauf und wird langsamer.` }
    }
  }
}
