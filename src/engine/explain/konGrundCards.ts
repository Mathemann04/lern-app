import { COST_SHARE_ID, balanceId, surfacesId, tolerancePlayId, wasteId } from '../kon/grundFigures.ts'
import { CONFLICTS, COST_ACTS, COST_ROLES, JUSTICES, JUSTICE_CASES, TARGET_CASES, justice, targetCost } from '../kon/principles.ts'
import { principleSpot, principleSpotId } from '../kon/principleSpots.ts'
import { PRINCIPLES, PRINCIPLE_CASES, VARIANTS, WASTE_LEVELS, principle, wasteProduct } from '../kon/sustain.ts'
import { FINISHES, TOLERANCE_CHAINS, milli, stepFor, surfacePart } from '../kon/tolerances.ts'
import { euroTex } from '../kon/format.ts'
import type { Card } from './cards.ts'

// Lernkarten „Grundsätze des Gestaltens“ (M15 Schritt 7); Beispiele aus kon/principles.ts, tolerances.ts, sustain.ts, principleSpots.ts

const caseOf = (id: string) => {
  const c = JUSTICE_CASES.find((x) => x.id === id)!
  return { chemTask: `${c.text}: Welche Anforderung?`, lines: [{ label: `${justice(c.for).name}. ${justice(c.for).means}.` }] }
}
const conflict = (id: string) => {
  const c = CONFLICTS.find((x) => x.id === id)!
  return { chemTask: c.measure, lines: [{ label: `Gewinn: ${c.gainWhy}` }, { label: `Preis dafür: ${c.loseWhy}` }, { label: `Lohnt sich: ${c.when}.` }] }
}
const act = (id: string) => {
  const a = COST_ACTS.find((x) => x.id === id)!
  return { chemTask: `${a.text}: festgelegt oder angefallen?`, lines: [{ label: `${COST_ROLES.find((r) => r.id === a.role)!.name}.` }] }
}
const target = (id: string) => {
  const x = TARGET_CASES.find((t) => t.id === id)!
  return {
    chemTask: `${x.product}: Kunden zahlen ${euroTex(x.price)}, davon ${euroTex(x.profit)} Gewinn, der Verkauf kostet ${euroTex(x.sales)}. Wie viel darf die Herstellung kosten?`,
    lines: [{ label: `$${x.price} - ${x.profit} - ${x.sales} = ${targetCost(x)}$, also höchstens ${euroTex(targetCost(x))}.` }, { label: `Der Entwurf kostet ${euroTex(x.draft)}: ändern, solange er nur auf dem Papier steht.` }],
  }
}
const tolerance = (id: string, micro: number) => {
  const c = TOLERANCE_CHAINS.find((x) => x.id === id)!
  const k = stepFor(c, micro)!
  return { chemTask: `${c.name}, Toleranz $${milli(micro)}$ mm: Welcher Arbeitsgang genügt?`, lines: [{ label: `${c.steps[k].process} schafft bis $${milli(c.steps[k].limit)}$ mm.` }, ...(k > 0 ? [{ label: `${c.steps[k - 1].process} schafft nur $${milli(c.steps[k - 1].limit)}$ mm.` }] : [])] }
}
const surfaces = (id: string, ids: readonly string[]) => {
  const p = surfacePart(id)!
  return { chemTask: `${p.name}: Welche Fläche braucht was?`, lines: ids.map((s) => p.surfaces.find((x) => x.id === s)!).map((s) => ({ label: `${s.name}: ${FINISHES.find((f) => f.id === s.finish)!.name}. ${s.why}.` })) }
}
const spot = (id: string) => {
  const s = principleSpot(id)!
  return { chemTask: `${s.name}: ${s.flaw}. Wie geht es besser?`, lines: [{ label: `${s.fix}.` }, { label: `${s.reason}.` }] }
}
const waste = (id: string) => {
  const p = wasteProduct(id)!
  return { chemTask: `${p.name}: Was ist am besten, was am schlechtesten?`, lines: WASTE_LEVELS.map((l, i) => ({ label: `${i + 1}. ${l.name}: ${p.acts[l.id]}.` })) }
}
const measure = (id: string) => {
  const c = PRINCIPLE_CASES.find((x) => x.id === id)!
  return { chemTask: `${c.text}: Welches Prinzip?`, lines: [{ label: `${principle(c.for).name}.` }] }
}
const variant = (id: string) => {
  const v = VARIANTS.find((x) => x.id === id)!
  return { chemTask: `${v.product}: Was ist nachhaltiger?`, lines: [{ label: `Besser: ${v.good}. Grund: ${v.reason}.` }, { label: `Schlechter: ${v.bad}.` }] }
}

const base = { topic: 'kon-grundsaetze', rules: [], formulas: [] } as const
const lagerbock = surfacePart('lagerbock')!

export const KON_GRUND_CARDS: readonly Card[] = [
  {
    ...base,
    id: 'kon-gs-gerecht',
    title: 'Anforderungen: die „Gerechtigkeiten“',
    level: 1,
    memo: `Ein gutes Teil ist ${JUSTICES.slice(0, 6).map((j) => j.name).join(', ')}. Dazu kommen ${JUSTICES[6].name} und ${JUSTICES[7].name}.`,
    note: 'Welche Anforderung gemeint ist, sagt der Zweck: Wem hilft die Maßnahme? Der Werkstatt, dem Monteur, dem Prüfer, dem Kunden oder dem Schrotthändler?',
    examples: ['luefter', 'rundung', 'keramik', 'schraege', 'norm', 'fase', 'messen', 'schmelzen'].map(caseOf),
    errors: ['kon-mis-gs-anforderung', 'kon-mis-gs-funktion'],
  },
  {
    ...base,
    id: 'kon-gs-konflikt',
    title: 'Zielkonflikte abwägen',
    level: 1,
    figures: [balanceId(CONFLICTS.find((c) => c.id === 'mischbau')!)],
    memo: 'Anforderungen widersprechen sich oft: Leichter wird meist teurer, haltbarer wird schwerer. Entschieden wird je Produkt danach, was dort wichtiger ist.',
    note: 'Bei einem Flugzeug zählt jedes Gramm, bei einer Presse, die fest auf dem Boden steht, nicht.',
    examples: ['kleben', 'titan', 'einprofil'].map(conflict),
    errors: ['kon-mis-gs-konflikt'],
  },
  {
    ...base,
    id: 'kon-gs-kosten',
    title: 'Wer legt die Kosten fest?',
    level: 1,
    figures: [COST_SHARE_ID],
    memo: 'Die Konstruktion legt den größten Teil der Kosten fest, gibt selbst aber nur wenig aus. Material, Fertigung und Montage bezahlen, was auf der Zeichnung steht.',
    note: 'Darum früh mit Werkstatt und Kalkulation reden. Diese schnelle Rückmeldung heißt kurzer Regelkreis. Kommt sie erst nach der Fertigung, ist es der lange Regelkreis, und Ändern ist teuer.',
    examples: ['toleranz', 'verfahren', 'schleifen', 'einkauf'].map(act),
    errors: ['kon-mis-gs-kosten', 'kon-mis-gs-spaet'],
  },
  {
    ...base,
    id: 'kon-gs-zielkosten',
    title: 'Zielkosten: vom Marktpreis her',
    level: 2,
    memo: 'Zielkosten = Preis, den Kunden zahlen, minus Gewinn, minus Kosten für den Verkauf. Der Entwurf muss sich danach richten, nicht der Preis nach dem Entwurf.',
    note: 'Bei großen Stückzahlen lohnt sich viel Mühe in der Konstruktion: Ein gesparter Euro kommt bei jedem einzelnen Teil wieder.',
    examples: ['lampe', 'kompressor'].map(target),
    errors: ['kon-mis-gs-preis', 'kon-mis-gs-stueckzahl'],
  },
  {
    ...base,
    id: 'kon-gs-toleranz',
    title: 'Toleranz: so grob wie möglich, so fein wie nötig',
    level: 1,
    figures: [tolerancePlayId(TOLERANCE_CHAINS[0])],
    memo: 'Solange ein Arbeitsgang reicht, kostet eine engere Toleranz wenig mehr. Braucht es den nächsten, springen die Kosten.',
    note: 'Die beste Toleranz ist also die gröbste, mit der das Teil noch funktioniert, am besten kurz vor dem nächsten Sprung.',
    examples: [tolerance('welle', 50), tolerance('welle', 30), tolerance('bohrung', 25)],
    errors: ['kon-mis-gs-feiner', 'kon-mis-gs-grob'],
  },
  {
    ...base,
    id: 'kon-gs-flaechen',
    title: 'Nur bearbeiten, was es braucht',
    level: 1,
    figures: [surfacesId(lagerbock, [0, 1, 3])],
    memo: 'Fein bearbeitet wird nur, wo etwas genau sitzt, gleitet oder ohne weiche Dichtung dicht sein muss. Wo etwas nur aufliegt, reicht einfaches Bearbeiten. Was nichts berührt, bleibt roh.',
    note: 'Wie rau eine Fläche ist, bestimmt das Verfahren: Sandguss ist rau, Drehen glatter, Schleifen noch glatter. Wer eine sehr glatte Fläche verlangt, verlangt damit ein teures Verfahren.',
    examples: [surfaces('lagerbock', ['bohrung', 'fuss', 'wand']), surfaces('deckel', ['rand', 'dicht', 'kuehl']), spot('sitz'), spot('auflage')],
    errors: ['kon-mis-gs-ueberall', 'kon-mis-gs-flaeche', 'kon-mis-gs-rauheit'],
  },
  {
    ...base,
    id: 'kon-gs-spiel',
    title: 'Einfach bauen: Langloch, gleiche Teile, feine Maße zuletzt',
    level: 2,
    figures: [principleSpotId('langloch', 'gut')],
    memo: 'Ein Langloch gleicht Fehler im Lochabstand aus. Gleiche Schrauben und Teile kauft man in großer Menge billiger. Enge Maße kommen nach dem Vergüten, weil sich das Teil dabei verzieht.',
    note: 'Vergüten heißt: härten und danach anlassen, damit der Stahl fest und zäh wird.',
    examples: [spot('langloch'), spot('schrauben'), { chemTask: 'Eine Welle wird vergütet und soll danach auf Hundertstel genau sein. Was kommt zuerst?', lines: [{ label: 'Erst grob drehen, dann vergüten, dann auf Maß drehen oder schleifen.' }, { label: 'Beim Vergüten verzieht sich die Welle. Ein genaues Maß wäre danach wieder verdorben.' }] }],
    errors: ['kon-mis-gs-langloch', 'kon-mis-gs-vielfalt', 'kon-mis-gs-verguetung'],
  },
  {
    ...base,
    id: 'kon-gs-rangfolge',
    title: 'Rangfolge am Ende der Lebensdauer',
    level: 1,
    figures: [wasteId()],
    memo: 'Vermeiden, wieder benutzen, recyceln, verbrennen, deponieren: von der besten zur schlechtesten Lösung.',
    note: 'Beim Wieder-Benutzen bleibt das Teil ganz. Beim Recyceln wird es zu Rohstoff, das kostet Energie. Beim Verbrennen bleibt nur Wärme, auf der Deponie gar nichts.',
    examples: ['flasche', 'palette', 'buerostuhl'].map(waste),
    errors: ['kon-mis-gs-vermeiden', 'kon-mis-gs-wieder-recyceln', 'kon-mis-gs-verbrennen', 'kon-mis-gs-rangfolge', 'kon-mis-gs-recyceln'],
  },
  {
    ...base,
    id: 'kon-gs-prinzipien',
    title: 'Prinzipien nachhaltiger Gestaltung',
    level: 1,
    memo: `${PRINCIPLES.map((p) => p.name).join(', ')}.`,
    note: 'Leicht bauen ist nur ein Teil davon. Es zählt das ganze Leben: Rohstoff, Herstellung, Gebrauch und Ende. Diese Betrachtung heißt Ökobilanz.',
    examples: [...['verzinkt', 'buerste', 'stanzen', 'motor', 'blei', 'hanf', 'sorte'].map(measure), variant('heizung')],
    errors: ['kon-mis-gs-prinzip', 'kon-mis-gs-leicht', 'kon-mis-gs-nur-herstellung', 'kon-mis-gs-gift', 'kon-mis-gs-spaene'],
  },
  {
    ...base,
    id: 'kon-gs-reparatur',
    title: 'Reparieren und zerlegen können',
    level: 2,
    figures: [principleSpotId('ring', 'gut')],
    memo: 'Was verschleißt, soll ein kleines Teil sein, an das man leicht herankommt. Lösbare Verbindungen, eine einzige Sorte Kunststoff und Zeichen für den Werkstoff machen Reparieren und Recyceln leicht.',
    note: 'Lösbar sind zum Beispiel Schrauben und Klipse, unlösbar Kleben, Schweißen und Umspritzen.',
    examples: [spot('ring'), spot('kleben'), spot('sorten'), spot('zeichen'), variant('pumpe')],
    errors: ['kon-mis-gs-neu', 'kon-mis-gs-verschleiss', 'kon-mis-gs-mischen', 'kon-mis-gs-kennzeichen'],
  },
]
