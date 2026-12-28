// Fließen und Form füllen (M15 Schritt 1b): Eine Gießspirale zeigt, wie weit eine Schmelze fließt, bevor sie erstarrt. Die Länge
// rechnet ein vereinfachtes Modell: Sie wächst mit der Wärme, die die Schmelze bis zum Erstarren abgeben kann, und mit ihrer
// Geschwindigkeit; sie sinkt, je schneller die Form Wärme wegnimmt. Gezeigt wird nur, welche Spirale länger ist. Richtungen geprüft am
// 28.12.2026 an de.wikipedia.org/wiki/Gießbarkeit und en.wikipedia.org/wiki/Fluidity_(metal casting) bzw. /Casting_defect.

export type PourId = 'kalt' | 'normal' | 'heiss'
export type MoldId = 'sand' | 'metall'
export type AlloyId = 'eutektisch' | 'breit'
export type SpeedId = 'langsam' | 'schnell'
export type Pour = { readonly pour: PourId; readonly mold: MoldId; readonly warm: boolean; readonly alloy: AlloyId; readonly speed: SpeedId }
export const BASE: Pour = { pour: 'normal', mold: 'sand', warm: false, alloy: 'eutektisch', speed: 'langsam' }

const OVERHEAT: Readonly<Record<PourId, number>> = { kalt: 0.25, normal: 0.6, heiss: 1 }
// Anteil an Festem, bei dem der Strom stockt: Eutektikum bleibt lange dünnflüssig, bei breitem Erstarrungsbereich sperren Kristalle früh
const FLOWING: Readonly<Record<AlloyId, number>> = { eutektisch: 1, breit: 0.55 }
const COOLING: Readonly<Record<MoldId, number>> = { sand: 1, metall: 1.7 }
const SPEED: Readonly<Record<SpeedId, number>> = { langsam: 1, schnell: 1.35 }
// Länge ohne Einheit, größter Wert rund 2,2
export const flowLength = (p: Pour) => (SPEED[p.speed] * (OVERHEAT[p.pour] * 0.6 + FLOWING[p.alloy])) / (COOLING[p.mold] * (p.warm ? 0.75 : 1))
export const MAX_FLOW = flowLength({ pour: 'heiss', mold: 'sand', warm: true, alloy: 'eutektisch', speed: 'schnell' })

export type ChangeId = 'heisser' | 'kaelter' | 'metallform' | 'formwarm' | 'breit' | 'schneller'
export type Change = { readonly id: ChangeId; readonly text: string; readonly said: string; readonly apply: (p: Pour) => Pour; readonly why: string; readonly mis: string }
// Änderungen gegenüber dem ersten Guss
export const CHANGES: readonly Change[] = [
  { id: 'heisser', text: 'Die Schmelze ist heißer', said: 'heißere Schmelze', apply: (p) => ({ ...p, pour: 'heiss' }), why: 'Heiße Schmelze muss mehr Wärme abgeben, bis sie erstarrt. So lange fließt sie weiter.', mis: 'kon-mis-gw-heiss-kuerzer' },
  { id: 'kaelter', text: 'Die Schmelze ist kälter', said: 'kältere Schmelze', apply: (p) => ({ ...p, pour: 'kalt' }), why: 'Kältere Schmelze ist näher am Erstarren. Sie bleibt früher stehen.', mis: 'kon-mis-gw-heiss-kuerzer' },
  { id: 'metallform', text: 'Die Form ist aus Metall statt aus Sand', said: 'Form aus Metall', apply: (p) => ({ ...p, mold: 'metall' }), why: 'Metall leitet die Wärme schneller weg als Sand. Die Schmelze erstarrt früher.', mis: 'kon-mis-gw-form-egal' },
  { id: 'formwarm', text: 'Die Form ist vorgewärmt', said: 'vorgewärmte Form', apply: (p) => ({ ...p, warm: true }), why: 'Eine warme Form nimmt weniger Wärme auf. Die Schmelze bleibt länger flüssig.', mis: 'kon-mis-gw-form-egal' },
  { id: 'breit', text: 'Die Legierung erstarrt über einen breiten Temperaturbereich', said: 'Legierung mit breitem Erstarrungsbereich', apply: (p) => ({ ...p, alloy: 'breit' }), why: 'In der Schmelze schwimmen schon früh Kristalle. Sie verhaken sich und bremsen den Strom.', mis: 'kon-mis-gw-eutektisch' },
  { id: 'schneller', text: 'Die Schmelze läuft schneller ein', said: 'schnelleres Einlaufen', apply: (p) => ({ ...p, speed: 'schnell' }), why: 'Bis zum Erstarren vergeht fast gleich viel Zeit, in der die schnellere Schmelze weiter kommt.', mis: 'kon-mis-gw-form-egal' },
]
export const changeById = (id: string) => CHANGES.find((c) => c.id === id)

// Spirale als Anteil der ganzen Rinne in Prozent (Id des Bilds)
export const spiralPercent = (p: Pour) => Math.round((92 * flowLength(p)) / MAX_FLOW)
export const spiralId = (...lengths: readonly number[]) => `kon-spirale:${lengths.join(',')}`
