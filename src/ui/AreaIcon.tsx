import { type ReactNode, useId } from 'react'
import type { AreaIcon as Kind } from './catalog.ts'

// Farbige Bilder für Gebiete und Themen, im Stil von Brilliant. Die Farben kommen aus der Tonleiter
// des Gebiets (tone-*, siehe data-tone in index.css), so passen sie in beide Designs.

const ART: Record<Kind, (id: string) => ReactNode> = {
  // Grundlagen: gestapelte Bausteine
  basics: () => (
    <>
      <Cube x={18.8} y={15} />
      <Cube x={18.8} y={3} />
      <Cube x={29.2} y={21} />
    </>
  ),
  // Grundlagen der Mathe (M14 Schritt 1): zwei Mengen, die sich überschneiden; die Schnittmenge dunkler
  sets: (id) => (
    <>
      <Card />
      <clipPath id={id}>
        <circle cx="19" cy="22.5" r="10.5" />
      </clipPath>
      <circle cx="19" cy="22.5" r="10.5" className="fill-tone-300" />
      <circle cx="29" cy="22.5" r="10.5" className="fill-tone-400" />
      <circle cx="29" cy="22.5" r="10.5" clipPath={`url(#${id})`} className="fill-tone-600" />
      <circle cx="19" cy="22.5" r="10.5" className="stroke-tone-700" strokeWidth="2.5" fill="none" />
      <circle cx="29" cy="22.5" r="10.5" className="stroke-tone-700" strokeWidth="2.5" fill="none" />
    </>
  ),
  // Differentialrechnung: Kurve mit Tangente
  derivative: () => (
    <>
      <Card />
      <path d="M17.7 36 35.6 20" className="stroke-tone-500" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M10 34Q28 34 38 12" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <circle cx="27.4" cy="27.3" r="3.2" className="fill-white stroke-tone-700" strokeWidth="2.5" />
    </>
  ),
  // Ableiten: Parabel mit Tangente und Steigungsdreieck
  slope: () => (
    <>
      <Card />
      <path d="M28 31.5H37V23.9Z" className="fill-tone-300" />
      <path d="M28 31.5H37V23.9" className="stroke-tone-600" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M19.5 38.6 41 20.6" className="stroke-tone-500" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M8 20.3Q24 51.6 40 11.3" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <circle cx="28" cy="31.5" r="2.8" className="fill-white stroke-tone-700" strokeWidth="2.2" />
    </>
  ),
  // Brüche: Kreis in Vierteln, ein Viertel herausgezogen
  fraction: () => (
    <>
      <Card />
      <path d="M25.5 23.5V11.5A12 12 0 1 1 13.5 23.5Z" className="fill-tone-500" />
      <path d="M25.5 23.5V11.5A12 12 0 0 1 37.5 23.5Z" className="fill-tone-400" />
      <path d="M25.5 23.5H37.5A12 12 0 0 1 25.5 35.5Z" className="fill-tone-600" />
      <path d="M22.5 20.5H10.5A12 12 0 0 1 22.5 8.5Z" className="fill-tone-700" />
    </>
  ),
  // Gleichungen lösen: Waage im Gleichgewicht
  rearrange: () => (
    <>
      <path d="M24 13 18 39h12z" className="fill-tone-700" />
      <rect x="6" y="11" width="36" height="4" rx="2" className="fill-tone-600" />
      <path d="M5 27h14a7 5 0 0 1-14 0zM29 27h14a7 5 0 0 1-14 0z" className="fill-tone-300" />
      <path d="M12 15v12M36 15v12" className="stroke-tone-500" strokeWidth="1.5" />
      <rect x="8" y="20" width="8" height="7" rx="1.5" className="fill-tone-500" />
      <rect x="33" y="22" width="6" height="5" rx="1.5" className="fill-tone-400" />
      <circle cx="24" cy="13" r="3" className="fill-tone-800" />
    </>
  ),
  // Vektoren: zwei Pfeile aneinandergehängt, gestrichelt der Summenpfeil
  vectors: () => (
    <>
      <Card />
      <path d="M11 33.5 34 12.5" className="stroke-tone-400" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2.5 4.5" />
      <path d="M11 33.5 29 29" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M31.5 28.4 25.7 25.6 26.9 32.2Z" className="fill-tone-700 stroke-tone-700" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M30.5 28 34.5 15.5" className="stroke-tone-500" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M35.3 12.6 31.2 17.6 37.5 18.6Z" className="fill-tone-500 stroke-tone-500" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="11" cy="33.5" r="2.6" className="fill-tone-800" />
    </>
  ),
  // Geraden und Ebenen (M7 Schritt 6): Ebenenstück, das eine Gerade durchstößt
  lines: () => (
    <>
      <Card />
      <path d="M9 30 21 23 39 25 27 33Z" className="fill-tone-300 stroke-tone-500" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M17 11 24 28" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 28 27 35" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 3" />
      <circle cx="24" cy="28" r="2.4" className="fill-tone-800" />
    </>
  ),
  // Matrizen und Gleichungssysteme (M7 Schritt 8a): Matrix in Klammern, eine Zeile und eine Spalte hervorgehoben
  matrices: () => (
    <>
      <Card />
      <path d="M13 12C9 18 9 30 13 36M35 12C39 18 39 30 35 36" className="stroke-tone-700" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="14.5" y="15.5" width="19" height="5" rx="2.5" className="fill-tone-300" />
      <rect x="27.5" y="14" width="5" height="19" rx="2.5" className="fill-tone-300" />
      {[18, 24, 30].flatMap((y) => [18, 24, 30].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" className={y === 18 || x === 30 ? 'fill-tone-800' : 'fill-tone-500'} />))}
    </>
  ),
  // Grenzwerte (M13 Schritt 3a): Kurve läuft auf ein Loch zu, gestrichelt zur Achse
  limit: () => (
    <>
      <Card />
      <path d="M9 35C16 33 20 29 23.5 23" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M30.5 16.5C33 14.5 36 13 40 12.5" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M27 24V38" className="stroke-tone-400" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3.5" />
      <circle cx="27" cy="19.5" r="3.4" className="fill-tone-100 stroke-tone-800" strokeWidth="2.2" />
    </>
  ),
  // Funktion untersuchen (M13 Schritt 6a-1): zwei Äste an einer gestrichelten Polstelle, rechts eine hebbare Lücke als Kringel
  curve: () => (
    <>
      <Card />
      <path d="M24 8V40" className="stroke-tone-400" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3.5" />
      <path d="M8 32C14 31 18.5 28 20.5 10" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M27.5 38C29 27 33 24.5 40 23.5" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <circle cx="33.5" cy="25.4" r="3.2" className="fill-tone-100 stroke-tone-800" strokeWidth="2.2" />
    </>
  ),
  // Funktionen (M13 Schritt 5a-1): Kurve und ihr Spiegelbild an der Winkelhalbierenden (gestrichelt)
  inverse: () => (
    <>
      <Card />
      <path d="M9 37 37 9" className="stroke-tone-400" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3.5" />
      <path d="M15 35C16 26 24 21 36 20" className="stroke-tone-500" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M11 31C20 30 25 22 26 10" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </>
  ),
  // Potenzen, Wurzeln, Logarithmen: Quadrate, die immer größer werden
  powers: () => (
    <>
      <rect x="4" y="34" width="6" height="6" rx="1.5" className="fill-tone-300" />
      <rect x="12" y="28" width="12" height="12" rx="2" className="fill-tone-500" />
      <rect x="26" y="22" width="18" height="18" rx="2.5" className="fill-tone-700" />
    </>
  ),
  // Integralrechnung: Fläche unter einer Kurve mit Rechteckstreifen
  integral: (id) => (
    <>
      <Card />
      <clipPath id={id}>
        <path d="M8 30Q22 6 40 22V36H8Z" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="13" y="10" width="22" height="26" className="fill-tone-200" />
        <path d="M13.5 22.9h4.5V36h-4.5zM19 18h4.5v18H19zM24.5 15.8H29V36h-4.5zM30 16h4.5v20H30z" className="fill-tone-400" />
      </g>
      <path d="M8 36h32" className="stroke-tone-600" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M8 30Q22 6 40 22" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </>
  ),
  // Formeln mit Einheiten: Messuhr
  units: () => (
    <>
      <rect x="5" y="33" width="38" height="8" rx="4" className="fill-tone-200" />
      <path d="M9.2 31A15 15 0 0 1 15.6 19.7" className="stroke-tone-300" strokeWidth="6" fill="none" />
      <path d="M18 18.1A15 15 0 0 1 30 18.1" className="stroke-tone-500" strokeWidth="6" fill="none" />
      <path d="M32.4 19.7A15 15 0 0 1 38.8 31" className="stroke-tone-700" strokeWidth="6" fill="none" />
      <path d="M24 32 31.7 22.8" className="stroke-tone-800" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="32" r="3.5" className="fill-tone-800" />
    </>
  ),
  // Physik (M10): Bewegungen: Wagen mit Geschwindigkeitspfeil und Spuren
  motion: () => (
    <>
      <Card />
      <path d="M8 16h8M6 23h7" className="stroke-tone-400" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="15" y="17" width="17" height="10" rx="3" className="fill-tone-600" />
      <circle cx="19.5" cy="29.5" r="3" className="fill-tone-800" />
      <circle cx="27.5" cy="29.5" r="3" className="fill-tone-800" />
      <path d="M34 22h6" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" />
      <path d="M38.5 18.5 42 22l-3.5 3.5" className="stroke-tone-700" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Diagramme: Achsen mit Kurve und Fläche darunter
  diagram: () => (
    <>
      <Card />
      <path d="M12 33Q22 32 28 22T38 13V33Z" className="fill-tone-300" />
      <path d="M12 33Q22 32 28 22T38 13" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M10 11V35H40" className="stroke-tone-500" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Würfe: Wurfparabel mit Ball
  throw: () => (
    <>
      <Card />
      <path d="M9 35C14 13 28 11 37 30" className="stroke-tone-400" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2.5 4" fill="none" />
      <path d="M9 35 15 23" className="stroke-tone-600" strokeWidth="3" strokeLinecap="round" />
      <circle cx="35.5" cy="27.5" r="4" className="fill-tone-700" />
      <path d="M6 37h36" className="stroke-tone-500" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  // Drehbewegungen: Kreis mit Drehpfeil und Radius
  rotation: () => (
    <>
      <Card />
      <circle cx="24" cy="23" r="12" className="stroke-tone-400" strokeWidth="2.5" fill="none" />
      <path d="M24 23 33 15" className="stroke-tone-600" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M36.5 26A12.8 12.8 0 0 1 26 35.5" className="stroke-tone-700" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M29 37.5 25 35.6l3-3.4" className="stroke-tone-700" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="33" cy="15" r="3" className="fill-tone-800" />
      <circle cx="24" cy="23" r="2" className="fill-tone-700" />
    </>
  ),
  // Kräfte: Klotz mit zwei Kraftpfeilen
  forces: () => (
    <>
      <Card />
      <rect x="10" y="19" width="14" height="14" rx="2" className="fill-tone-500" />
      <path d="M24 26h13" className="stroke-tone-700" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M34 22l4 4-4 4" className="stroke-tone-700" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M17 33v4" className="stroke-tone-800" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M6 37h36" className="stroke-tone-400" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  // Impuls und Stöße: zwei Kugeln, die aufeinander zulaufen
  momentum: () => (
    <>
      <Card />
      <circle cx="16" cy="23" r="7" className="fill-tone-600" />
      <circle cx="32" cy="23" r="5.5" className="fill-tone-400" />
      <path d="M6 18.5h3M5 23h4M6 27.5h3" className="stroke-tone-700" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M39 20.5h3M40 25.5h2.5" className="stroke-tone-500" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // Arbeit und Energie: Blitz
  energy: () => (
    <>
      <Card />
      <path d="M27 8 14 25h9l-3 12 14-18h-9z" className="fill-tone-600 stroke-tone-700" strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  // Drehung starrer Körper: Rad mit Speichen und Drehachse
  rigid: () => (
    <>
      <Card />
      <circle cx="24" cy="22.5" r="12.5" className="stroke-tone-700" strokeWidth="3.2" fill="none" />
      <path d="M24 10v25M11.5 22.5h25M15.2 13.7l17.6 17.6M32.8 13.7 15.2 31.3" className="stroke-tone-400" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="22.5" r="3" className="fill-tone-800" />
    </>
  ),
  // Schwingungen: Sinuskurve mit abklingender Hülle
  oscillation: () => (
    <>
      <Card />
      <path d="M7 22.5C10 9 13 9 16 22.5S22 33 25 22.5 30 15 33 22.5 37 27 41 22.5" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M7 22.5h34" className="stroke-tone-400" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2 3" />
    </>
  ),
  // Statik: Balken auf Fest- und Loslager mit Kraftpfeil
  statics: () => (
    <>
      <path d="M24 4v10" className="stroke-tone-600" strokeWidth="3" strokeLinecap="round" />
      <path d="M19 12.5h10L24 19z" className="fill-tone-600" />
      <rect x="5" y="20" width="38" height="7" rx="2" className="fill-tone-500" />
      <rect x="5" y="20" width="38" height="2.5" rx="1.25" className="fill-tone-300" />
      <path d="M12 27 7 36h10z" className="fill-tone-700" />
      <path d="M36 27 31.5 33.5h9z" className="fill-tone-700" />
      <circle cx="33.5" cy="35.2" r="1.7" className="fill-tone-700" />
      <circle cx="38.5" cy="35.2" r="1.7" className="fill-tone-700" />
      <rect x="4" y="37.5" width="16" height="2.5" rx="1.25" className="fill-tone-300" />
      <rect x="28" y="37.5" width="16" height="2.5" rx="1.25" className="fill-tone-300" />
    </>
  ),
  // Spielwiese (M11 Schritt 1b-3): derselbe Balken, die Kraft mit einem Doppelpfeil darüber, der sagt: verschieben
  playground: () => (
    <>
      <path d="M8 6.5h20" className="stroke-tone-400" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M5 6.5 10 3v7zM31 6.5 26 3v7z" className="fill-tone-400" />
      <path d="M18 11v4.5" className="stroke-tone-600" strokeWidth="3" strokeLinecap="round" />
      <path d="M13 14h10l-5 5.5z" className="fill-tone-600" />
      <rect x="5" y="20" width="38" height="7" rx="2" className="fill-tone-500" />
      <rect x="5" y="20" width="38" height="2.5" rx="1.25" className="fill-tone-300" />
      <path d="M12 27 7 36h10z" className="fill-tone-700" />
      <path d="M36 27 31.5 33.5h9z" className="fill-tone-700" />
      <circle cx="33.5" cy="35.2" r="1.7" className="fill-tone-700" />
      <circle cx="38.5" cy="35.2" r="1.7" className="fill-tone-700" />
      <rect x="4" y="37.5" width="16" height="2.5" rx="1.25" className="fill-tone-300" />
      <rect x="28" y="37.5" width="16" height="2.5" rx="1.25" className="fill-tone-300" />
    </>
  ),
  // Simulator (Seite „Werkzeuge“): Bild mit Startknopf, darunter ein Regler
  simulator: () => (
    <>
      <Card />
      <rect x="9" y="9" width="30" height="20" rx="3" className="fill-tone-300" />
      <path d="M21 13.5v11l8.5-5.5z" className="fill-tone-700" />
      <path d="M10 36h28" className="stroke-tone-400" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="27" cy="36" r="3.6" className="fill-tone-600" />
    </>
  ),
  // Fachwerke (M11 Schritt 5a): Fachwerkträger aus Dreiecken auf Fest- und Loslager
  truss: () => (
    <>
      <path d="M7 32H41M15.5 15H32.5M7 32 15.5 15 24 32 32.5 15 41 32" className="stroke-tone-600" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M7 33 3 40h8z" className="fill-tone-300" />
      <circle cx="41" cy="36.8" r="3.2" className="fill-tone-300" />
      {[[7, 32], [24, 32], [41, 32], [15.5, 15], [32.5, 15]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.8" className="fill-surface stroke-tone-700" strokeWidth="2" />
      ))}
    </>
  ),
  // Freischneiden (M11 Schritt 2a): Balken ohne Lager, an ihrer Stelle die Kraftpfeile; das Festlager gestrichelt als Umriss
  freebody: () => (
    <>
      <rect x="5" y="15" width="38" height="7" rx="2" className="fill-tone-500" />
      <rect x="5" y="15" width="38" height="2.5" rx="1.25" className="fill-tone-300" />
      <path d="M8.5 25.5 4 34h9z" className="stroke-tone-300" strokeWidth="1.6" strokeDasharray="2.5 2" strokeLinejoin="round" fill="none" />
      <path d="M8.5 42V29" className="stroke-tone-700" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8.5 24.5 4.5 30.5h8z" className="fill-tone-700" />
      <path d="M38.5 42V29" className="stroke-tone-700" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M38.5 24.5 34.5 30.5h8z" className="fill-tone-700" />
      <path d="M1.5 9.5h10" className="stroke-tone-600" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 9.5 10 5.5v8z" className="fill-tone-600" />
    </>
  ),
  // Aufbau der Materie: Kern mit drei Elektronenbahnen (vereinfachtes Bild, wie es Chemiebücher zeigen)
  atom: () => (
    <>
      <ellipse cx="24" cy="24" rx="19" ry="7.5" className="stroke-tone-300" strokeWidth="2.5" fill="none" />
      <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(60 24 24)" className="stroke-tone-400" strokeWidth="2.5" fill="none" />
      <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(-60 24 24)" className="stroke-tone-500" strokeWidth="2.5" fill="none" />
      <circle cx="24" cy="24" r="5" className="fill-tone-700" />
      <circle cx="5" cy="24" r="2.8" className="fill-tone-600" />
      <circle cx="33.5" cy="40.5" r="2.8" className="fill-tone-600" />
      <circle cx="33.5" cy="7.5" r="2.8" className="fill-tone-600" />
    </>
  ),
  // Atombau: Atomkern aus Protonen (dunkel, mit Plus) und Neutronen (hell), dicht gepackt; der Rand in
  // der hellsten Stufe trennt gleichfarbige Teilchen
  nucleus: () => (
    <>
      {NUCLEONS.map(([x, y, proton]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="7.2" className={`stroke-tone-100 ${proton ? 'fill-tone-700' : 'fill-tone-400'}`} strokeWidth="1.6" />
          {proton && <path d={`M${x - 2.6} ${y}h5.2M${x} ${y - 2.6}v5.2`} className="stroke-tone-50" strokeWidth="1.8" strokeLinecap="round" />}
        </g>
      ))}
    </>
  ),
  // Elektronen: Kästchen der Orbitale mit Pfeilen für die Elektronen wie beim Stickstoff (2s voll, in
  // den drei 2p-Kästchen je eines), die p-Kästchen eine Stufe höher
  orbitals: () => (
    <>
      <rect x="3" y="27" width="14" height="15" rx="2.5" className="fill-tone-200 stroke-tone-600" strokeWidth="2" />
      <rect x="18.5" y="8" width="27" height="15" rx="2.5" className="fill-tone-200 stroke-tone-600" strokeWidth="2" />
      <path d="M27.5 8v15M36.5 8v15" className="stroke-tone-600" strokeWidth="2" />
      {ORBITAL_ARROWS.map(([x, y, up]) => (
        <path
          key={`${x}-${y}`}
          d={up ? `M${x} ${y + 10}V${y}m-2.2 2.6L${x} ${y}l2.2 2.6` : `M${x} ${y}V${y + 10}m-2.2-2.6L${x} ${y + 10}l2.2-2.6`}
          className="stroke-tone-800"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </>
  ),
  // Periodensystem: Kästchen in der Form der Tabelle (s-, d- und p-Block)
  periodic: () => (
    <>
      {PERIODIC_CELLS.map(([column, row]) => (
        <rect
          key={`${column}-${row}`}
          x={3 + column * 7.5}
          y={9 + row * 7.5}
          width="6.5"
          height="6.5"
          rx="1.5"
          className={column < 2 ? 'fill-tone-700' : column === 2 ? 'fill-tone-300' : 'fill-tone-500'}
        />
      ))}
    </>
  ),
  // Chemische Bindung: gewinkeltes Molekül aus drei Atomen
  bond: () => (
    <>
      <path d="M24 19 12 34M24 19l12 15" className="stroke-tone-500" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="24" cy="17" r="9" className="fill-tone-700" />
      <circle cx="11" cy="35" r="6.5" className="fill-tone-400" />
      <circle cx="37" cy="35" r="6.5" className="fill-tone-400" />
      <circle cx="21" cy="14" r="2.5" className="fill-tone-500" />
    </>
  ),
  // Stöchiometrie: Erlenmeyerkolben mit Flüssigkeit
  flask: (id) => (
    <>
      <path d="M19 6h10v12.5l11.4 19.8A3.2 3.2 0 0 1 37.6 43H10.4a3.2 3.2 0 0 1-2.8-4.7L19 18.5z" className="fill-tone-200" />
      <clipPath id={id}>
        <path d="M19 6h10v12.5l11.4 19.8A3.2 3.2 0 0 1 37.6 43H10.4a3.2 3.2 0 0 1-2.8-4.7L19 18.5z" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="4" y="29" width="40" height="16" className="fill-tone-500" />
        <circle cx="20" cy="36" r="2" className="fill-tone-300" />
        <circle cx="27" cy="33" r="1.5" className="fill-tone-300" />
      </g>
      <rect x="16.5" y="3.5" width="15" height="4.5" rx="2.25" className="fill-tone-700" />
    </>
  ),
  // Gleichgewicht: zwei halbe Pfeile in beide Richtungen
  equilibrium: () => (
    <>
      <Card />
      <path d="M10 18.5h27.5l-6.5-6" className="stroke-tone-700" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M38 27.5H10.5l6.5 6" className="stroke-tone-500" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Säuren und Basen: Tropfen über einer Farbskala
  ph: () => (
    <>
      <path d="M24 4C20.5 9 15 15.5 15 20.5a9 9 0 0 0 18 0C33 15.5 27.5 9 24 4z" className="fill-tone-500" />
      <rect x="5" y="34" width="7.6" height="8" rx="2" className="fill-tone-200" />
      <rect x="12.6" y="34" width="7.6" height="8" className="fill-tone-300" />
      <rect x="20.2" y="34" width="7.6" height="8" className="fill-tone-500" />
      <rect x="27.8" y="34" width="7.6" height="8" className="fill-tone-600" />
      <rect x="35.4" y="34" width="7.6" height="8" rx="2" className="fill-tone-800" />
    </>
  ),
  // Redox und Elektrochemie: Batterie mit Plus- und Minuspol
  redox: () => (
    <>
      <rect x="4" y="13" width="36" height="22" rx="5" className="fill-tone-700" />
      <rect x="7.5" y="16.5" width="29" height="15" rx="2.5" className="fill-tone-100" />
      <rect x="10.5" y="19.5" width="7" height="9" rx="1.5" className="fill-tone-500" />
      <rect x="19.5" y="19.5" width="7" height="9" rx="1.5" className="fill-tone-500" />
      <rect x="40" y="19" width="4.5" height="10" rx="1.5" className="fill-tone-700" />
      <path d="M31 21v6M28 24h6" className="stroke-tone-700" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // Themen mischen: zwei Kärtchen übereinander, das vordere eine Liste mit Kästchen, zwei davon
  // angekreuzt
  mix: () => (
    <>
      <rect x="3.5" y="9" width="29" height="34" rx="5" transform="rotate(-11 18 26)" className="fill-tone-400" />
      <rect x="15" y="8" width="29" height="34" rx="5" className="fill-tone-300 dark:fill-tone-800" />
      <rect x="14" y="5" width="29" height="34" rx="5" className="fill-tone-100" />
      {MIX_ROWS.map(([y, checked]) => (
        <g key={y}>
          {checked ? (
            <>
              <rect x="18.5" y={y} width="7" height="7" rx="1.8" className="fill-tone-700" />
              <path d={`M20.2 ${y + 3.6}l1.6 1.6 2.9-3.2`} className="stroke-tone-50" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </>
          ) : (
            <rect x="19.2" y={y + 0.7} width="5.6" height="5.6" rx="1.4" className="stroke-tone-500" strokeWidth="1.4" fill="none" />
          )}
          <rect x="28.5" y={y + 2.2} width="10" height="2.6" rx="1.3" className={checked ? 'fill-tone-500' : 'fill-tone-300'} />
        </g>
      ))}
    </>
  ),
  // Probeklausur: Blatt mit Aufgabenzeilen, unten rechts eine Uhr
  exam: () => (
    <>
      <rect x="7" y="7" width="28" height="36" rx="4" className="fill-tone-300 dark:fill-tone-800" />
      <rect x="6" y="4" width="28" height="36" rx="4" className="fill-tone-100" />
      <rect x="11" y="10" width="14" height="3" rx="1.5" className="fill-tone-700" />
      <rect x="11" y="17" width="18" height="2.6" rx="1.3" className="fill-tone-400" />
      <rect x="11" y="23" width="12" height="2.6" rx="1.3" className="fill-tone-400" />
      <rect x="11" y="29" width="8" height="2.6" rx="1.3" className="fill-tone-400" />
      <circle cx="34" cy="33" r="10" className="fill-tone-500" />
      <circle cx="34" cy="33" r="7.5" className="fill-tone-50" />
      <path d="M34 28.5V33l3 2" className="stroke-tone-700" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Werkstoffkunde: Ausschnitt eines Kristallgitters (3 × 3 Atome mit Bindungen)
  material: () => (
    <>
      <Card />
      <path d="M13 13H35M13 22.5H35M13 32H35M13 13V32M24 13V32M35 13V32" className="stroke-tone-400" strokeWidth="2" />
      {[13, 24, 35].flatMap((x) =>
        [13, 22.5, 32].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" className={x === 24 && y === 22.5 ? 'fill-tone-500' : 'fill-tone-700'} />),
      )}
    </>
  ),
  // Werkstoffgruppen (M5): Baum mit einer Gruppe oben und drei darunter
  materialTree: () => (
    <>
      <Card />
      <path d="M24 16v6M11 22h26M11 22v6M24 22v6M37 22v6" className="stroke-tone-500" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <rect x="17" y="9" width="14" height="8" rx="2" className="fill-tone-700" />
      <rect x="5" y="28" width="12" height="7" rx="2" className="fill-tone-600" />
      <rect x="18" y="28" width="12" height="7" rx="2" className="fill-tone-400" />
      <rect x="31" y="28" width="12" height="7" rx="2" className="fill-tone-500" />
    </>
  ),
  // Werkstoffprüfung: Eindringkörper über einem Werkstück mit Eindruck
  testing: () => (
    <>
      <Card />
      <rect x="9" y="27" width="30" height="9" rx="2" className="fill-tone-500" />
      <path d="M19 27l5 5 5-5z" className="fill-tone-100" />
      <path d="M18 11h12l-6 11z" className="fill-tone-700" />
      <path d="M24 6v5" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Erstarrung und Zustandsdiagramme: Linse zwischen Liquidus und Solidus
  phaseDiagram: () => (
    <>
      <Card />
      <path d="M10 12v24h28V12" className="stroke-tone-500" strokeWidth="2.2" strokeLinejoin="round" fill="none" />
      <path d="M10 15Q24 12 38 28Q22 28 10 15Z" className="fill-tone-300" />
      <path d="M10 15Q24 12 38 28" className="stroke-tone-700" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M10 15Q22 28 38 28" className="stroke-tone-600" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </>
  ),
  // Ver- und Entfestigung: Körner eines Gefüges
  grains: () => (
    <>
      <Card />
      <rect x="8" y="10" width="32" height="27" rx="3" className="fill-tone-300" />
      <path d="M8 21l9-3 6 6-4 13M17 18l3-8M23 24l9-4 8 4M32 20l-2-10M23 24l8 13" className="stroke-tone-700" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </>
  ),
  // Stahl: Hochofen mit glühendem Abstich
  furnace: () => (
    <>
      <Card />
      <path d="M18 9h12l4 14-3 13H17l-3-13z" className="fill-tone-600" />
      <path d="M20 30h8" className="stroke-tone-300" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12 36h24" className="stroke-tone-800" strokeWidth="3" strokeLinecap="round" />
      <path d="M31 33h7l2 3" className="stroke-tone-400" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Weitere Werkstoffe: Kette eines Kunststoffs
  polymer: () => (
    <>
      <Card />
      <path d="M7 27l7-8 7 8 7-8 7 8 7-8" className="stroke-tone-600" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      {POLYMER_ATOMS.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" className="fill-tone-700" />
      ))}
    </>
  ),
  // Konstruktion (M15): Welle mit Absatz, Mittellinie und Maßlinie
  construct: () => (
    <>
      <Card />
      <path d="M10 16.5h11v-4h9v4h8v10h-8v4h-9v-4H10z" className="fill-tone-400" />
      <path d="M10 16.5h11v-4h9v4h8v10h-8v4h-9v-4H10z" className="stroke-tone-700" strokeWidth="2.2" strokeLinejoin="round" fill="none" />
      <path d="M7 21.5h34" className="stroke-tone-800" strokeWidth="1.3" strokeDasharray="5 2 1.4 2" />
      <path d="M10 36h28M13.5 33.8 10 36l3.5 2.2M34.5 33.8 38 36l-3.5 2.2" className="stroke-tone-600" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Urformen: Pfanne gießt Schmelze in eine Form
  casting: () => (
    <>
      <Card />
      <path d="M12 12.5 27 8l3.5 9.5a6.5 6.5 0 0 1-4.3 7.6l-3 .9a6.5 6.5 0 0 1-7.7-4z" className="fill-tone-700" />
      <path d="M12.6 14.2 27.6 9.7" className="stroke-tone-300" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M28.5 10.5Q34 13 34 20v8" className="stroke-tone-500" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M12 28h28v11H12z" className="fill-tone-300" />
      <path d="M32 28h4v3h-3.5v5H17v-5h15z" className="fill-tone-600" />
    </>
  ),
  // Form- und Gießverfahren: Formkasten in zwei Hälften mit Hohlraum und Kern
  mould: () => (
    <>
      <Card />
      <path d="M8 11h32v26H8z" className="fill-tone-300" />
      <path d="M14 11h4v9h14v-9h3v9h1v9H14z" className="fill-white" />
      <path d="M20 17.5h9v15h-9z" className="fill-tone-500" />
      <path d="M8 11v26M40 11v26" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" />
      <path d="M6 24h8M36 24h6" className="stroke-tone-800" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  // Umformen: Stempel biegt ein Blech in das Gesenk
  forming: () => (
    <>
      <Card />
      <path d="M8 27h9l7 9 7-9h9v12H8z" className="fill-tone-400" />
      <path d="M8 23.5h11l5 7 5-7h11" className="stroke-tone-700" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <path d="M20.5 9h7v10L24 24.5 20.5 19z" className="fill-tone-600" />
    </>
  ),
  // 3D-Druck: Düse über den Schichten
  printing: () => (
    <>
      <Card />
      <path d="M19 8h10v7l-3.2 4.5h-3.6L19 15z" className="fill-tone-700" />
      <path d="M24 20v3.5" className="stroke-tone-500" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M15 26h12M12 31.5h24M10 37h28" className="stroke-tone-400" strokeWidth="4.6" strokeLinecap="round" />
    </>
  ),
  // Gestaltung von Druckteilen: Teil mit Schräge auf dem Bett, daneben Stützen unter dem Rand
  overhang: () => (
    <>
      <Card />
      <path d="M17 36V20l-6-8h26v6h-8v18z" className="fill-tone-400" />
      <path d="M32 21v15M36 21v15" className="stroke-tone-700" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 3" />
      <path d="M9 38.5h30" className="stroke-tone-700" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Trennen: Meißel hebt einen Span ab
  cutting: () => (
    <>
      <Card />
      <path d="M8 28h15v-5h17v16H8z" className="fill-tone-400" />
      <path d="M23 23.5 15.5 9h9.5l5 13.5z" className="fill-tone-700" transform="translate(-2 4)" />
      <path d="M24 23c6-1 9-4.5 8-8.5s-6-3.5-5.6-.4" className="stroke-tone-500" strokeWidth="2.8" strokeLinecap="round" fill="none" />
    </>
  ),
  // Fügen: zwei Bleche mit Schweißnaht
  joining: () => (
    <>
      <Card />
      <path d="M8 22h12l3 10H8z" className="fill-tone-400" />
      <path d="M40 22H28l-3 10h15z" className="fill-tone-500" />
      <path d="M19 22q5-4 10 0l-3.5 10h-3z" className="fill-tone-700" />
      <path d="M24 15.5V8M17.5 16.5 14 11M30.5 16.5 34 11" className="stroke-tone-600" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // Wert über der Zeit (M15 Schritt 1b): Treppe mit waagerechten Pausen
  stairs: () => (
    <>
      <Card />
      <path d="M10.5 33 16 26H23L29 18.5H34L38 12.5V34H10.5Z" className="fill-tone-300" />
      <path d="M10.5 33 16 26M23 26 29 18.5M34 18.5 38 12.5" className="stroke-tone-700" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M16 26H23M29 18.5H34" className="stroke-tone-500" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M10 11V34H39" className="stroke-tone-600" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Einteilung der Fertigungsverfahren: sechs Gruppen unter einem Dach
  families: () => (
    <>
      <Card />
      <path d="M24 15v6M11 27v-6h26v6M24 21v6" className="stroke-tone-500" strokeWidth="2.2" strokeLinejoin="round" fill="none" />
      <rect x="17" y="8.5" width="14" height="7.5" rx="2" className="fill-tone-700" />
      {[8, 20.5, 33].map((x) => (
        <g key={x}>
          <rect x={x} y="26.5" width="7" height="5.6" rx="1.6" className="fill-tone-600" />
          <rect x={x} y="34" width="7" height="5.6" rx="1.6" className="fill-tone-400" />
        </g>
      ))}
    </>
  ),
}

// Atome der Kunststoff-Kette im Bild „Weitere Werkstoffe“ als (x, y)
const POLYMER_ATOMS: ReadonlyArray<readonly [number, number]> = [
  [7, 27],
  [14, 19],
  [21, 27],
  [28, 19],
  [35, 27],
  [42, 19],
]

// Zeilen der Liste im Bild „Themen mischen" als (y, angekreuzt?)
const MIX_ROWS: ReadonlyArray<readonly [number, boolean]> = [
  [10, true],
  [18.5, false],
  [27, true],
]

// Kästchen des Periodensystems als (Spalte, Zeile): zwei Spalten links (s-Block), eine Spalte als
// Andeutung der Nebengruppen (d-Block), drei Spalten rechts (p-Block)
const PERIODIC_CELLS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [5, 0],
  [0, 1],
  [1, 1],
  [3, 1],
  [4, 1],
  [5, 1],
  ...[0, 1, 2, 3, 4, 5].flatMap((column) => [[column, 2] as const, [column, 3] as const]),
]

// Kernteilchen als (x, y, Proton?): eins in der Mitte, sechs im Kreis darum; von hinten (oben) nach
// vorn (unten) gezeichnet, so liegen die unteren leicht über den oberen
const NUCLEONS: ReadonlyArray<readonly [number, number, boolean]> = [
  [18, 13.6, false],
  [30, 13.6, true],
  [12, 24, true],
  [24, 24, true],
  [36, 24, false],
  [18, 34.4, false],
  [30, 34.4, true],
]

// Pfeile der Elektronen als (x, oberes Ende, nach oben?): ↑↓ im s-Kästchen, je ↑ in den p-Kästchen
const ORBITAL_ARROWS: ReadonlyArray<readonly [number, number, boolean]> = [
  [7.9, 29.5, true],
  [12.1, 29.5, false],
  [23, 10.5, true],
  [32, 10.5, true],
  [41, 10.5, true],
]

// Würfel in Schrägansicht, (x, y) ist die obere Ecke
function Cube({ x, y }: { x: number; y: number }) {
  const dx = 10.4
  const dy = 6
  const s = 12
  return (
    <>
      <path d={`M${x} ${y}l${dx} ${dy}-${dx} ${dy}-${dx}-${dy}z`} className="fill-tone-300" />
      <path d={`M${x - dx} ${y + dy}l${dx} ${dy}v${s}l-${dx}-${dy}z`} className="fill-tone-500" />
      <path d={`M${x} ${y + 2 * dy}l${dx}-${dy}v${s}l-${dx} ${dy}z`} className="fill-tone-700" />
    </>
  )
}

// Karte mit Kante, auf der eine Kurve liegt
function Card() {
  return (
    <>
      <rect x="4" y="8" width="40" height="35" rx="7" className="fill-tone-300 dark:fill-tone-800" />
      <rect x="4" y="5" width="40" height="35" rx="7" className="fill-tone-100" />
    </>
  )
}

export function AreaIcon({ kind, className = 'size-12' }: { kind: Kind; className?: string }) {
  const id = useId()
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      {ART[kind](id)}
    </svg>
  )
}
