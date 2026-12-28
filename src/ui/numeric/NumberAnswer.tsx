import { useLayoutEffect, useState } from 'react'
import type { NumericAnswer } from '../../engine/quantity/judge.ts'
import { formatLatex, readNumber } from '../../engine/quantity/numberDe.ts'
import type { Rational } from '../../engine/rational.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'

// Zahl selbst eintippen (freier Modus der Chemie, S8b; allgemein, auch Werkstoffkunde und Physik):
// eigener Ziffernblock mit Komma, Minus und Zehnerpotenz, ohne die Tastatur des Handys (keine
// Autokorrektur). Über dem Feld steht, wie die App die Zahl gelesen hat; die Einheit steht fest daneben.
// Auch mit der Tastatur des Laptops bedienbar (Ziffern, Komma oder Punkt, Minus, e für die Zehnerpotenz,
// Rücktaste, Enter). Beurteilt wird außerhalb (judgeNumber in engine/quantity/judge.ts bzw. die Klausur).
// Physik (M10 Schritt 1a-3): Hat die Antwort Einheiten zum Antippen (answer.units), wählt man die Einheit über Knöpfe unter
// dem Feld (gleichwertige und solche anderer Größen); erst mit Zahl und Einheit lässt sich prüfen. label steht vor der Zahl.
// Konstruktion (M15 Schritt 2): Mit answer.plain stehen Beträge und Stückzahlen ohne Zehnerpotenz da, die Einheit als Text („€ im Jahr“).

type Entry = { readonly mantissa: string; readonly exponent: string | null }
const EMPTY: Entry = { mantissa: '', exponent: null }

// Eingabe als Text für readNumber
const entryText = ({ mantissa, exponent }: Entry) => (exponent === null ? mantissa : `${mantissa}e${exponent}`)

// Tausender mit schmalem Abstand, erst ab fünf Ziffern vor dem Komma (Beträge und Stückzahlen, answer.plain)
const grouped = (tex: string) => tex.replace(/^(-?)(\d{5,})/, (_, sign: string, digits: string) => sign + digits.replace(/\B(?=(\d{3})+$)/g, '\\,'))

// Eingabe so, wie sie dasteht (LaTeX), z. B. „1{,}8 \cdot 10^{-5}"
function entryLatex({ mantissa, exponent }: Entry, plain: boolean): string {
  const digits = mantissa.replace(/,/g, '{,}')
  const m = (plain ? grouped(digits) : digits) || (exponent === null ? '' : '\\square')
  if (exponent === null) return m
  return `${m} \\cdot 10^{${exponent === '' ? '\\square' : exponent}}`
}

function apply(entry: Entry, key: string): Entry {
  const inExponent = entry.exponent !== null
  if (key === 'back') {
    if (inExponent) return entry.exponent === '' ? { ...entry, exponent: null } : { ...entry, exponent: entry.exponent!.slice(0, -1) }
    return { ...entry, mantissa: entry.mantissa.slice(0, -1) }
  }
  if (key === 'minus') {
    if (inExponent) return { ...entry, exponent: entry.exponent!.startsWith('-') ? entry.exponent!.slice(1) : `-${entry.exponent}` }
    return { ...entry, mantissa: entry.mantissa.startsWith('-') ? entry.mantissa.slice(1) : `-${entry.mantissa}` }
  }
  if (key === 'power') return inExponent ? entry : { ...entry, exponent: '' }
  if (key === ',') {
    if (inExponent || entry.mantissa.includes(',')) return entry
    // „," am Anfang wird zu „0,"
    return { ...entry, mantissa: `${entry.mantissa === '' || entry.mantissa === '-' ? `${entry.mantissa}0` : entry.mantissa},` }
  }
  if (/^\d$/.test(key)) {
    if (inExponent) return entry.exponent!.replace('-', '').length >= 3 ? entry : { ...entry, exponent: entry.exponent + key }
    return entry.mantissa.replace(/[-,]/g, '').length >= 12 ? entry : { ...entry, mantissa: entry.mantissa + key }
  }
  return entry
}

// Eingabe aus einem gespeicherten Text (entryText), z. B. „1,85e-3"
function entryOf(text: string | undefined): Entry {
  if (!text) return EMPTY
  const [mantissa, exponent] = text.split('e')
  return { mantissa, exponent: exponent ?? null }
}

type Props = {
  // Einheit neben dem Feld, genaue Zahl (dann kein Rundungshinweis), Hinweis unter dem Feld, Einheiten zum Antippen
  readonly answer: Pick<NumericAnswer, 'unit' | 'exact' | 'note' | 'units' | 'plain'>
  // nach der richtigen Antwort gesperrt
  readonly disabled: boolean
  // gelesene Zahl und die Eingabe als Text (zum Speichern, readNumber liest sie wieder); unit: Id der angetippten Einheit
  // (null bei fester Einheit)
  readonly onSubmit: (value: Rational, text: string, unit: string | null) => void
  // Beschriftung des Knopfs, z. B. „Prüfen" (üben) oder „Übernehmen" (Klausur, ohne Rückmeldung)
  readonly submitLabel?: string
  // schon eingetippte Eingabe (entryText)
  readonly initial?: string
  // vor der Zahl im Feld (LaTeX), z. B. „f =“
  readonly label?: string
}

const KEYS: readonly (readonly [string, string, string])[] = [
  // [Taste, Beschriftung, Name für Vorlesehilfen]
  ['7', '7', '7'],
  ['8', '8', '8'],
  ['9', '9', '9'],
  ['back', '⌫', 'Löschen'],
  ['4', '4', '4'],
  ['5', '5', '5'],
  ['6', '6', '6'],
  ['minus', '−', 'Minus'],
  ['1', '1', '1'],
  ['2', '2', '2'],
  ['3', '3', '3'],
  ['power', '·10ⁿ', 'mal zehn hoch'],
  ['0', '0', '0'],
  [',', ',', 'Komma'],
]

export function NumberAnswer({ answer, disabled, onSubmit, submitLabel = 'Prüfen', initial, label }: Props) {
  const [entry, setEntry] = useState<Entry>(() => entryOf(initial))
  const value = readNumber(entryText(entry))
  // Einheit zum Antippen (Physik): angetippte; ohne Knöpfe steht answer.unit fest da
  const [unitId, setUnitId] = useState<string | null>(null)
  const chosen = answer.units?.find((u) => u.id === unitId)
  const unitTex = answer.units ? (chosen?.latex ?? '') : answer.unit
  const ready = value !== null && (!answer.units || chosen !== undefined)

  function check() {
    if (disabled || !value || !ready) return
    onSubmit(value, entryText(entry), chosen?.id ?? null)
  }

  // Tastatur des Laptops (nicht, solange ein Fenster wie die Lernkarten offen ist oder eine Taste mit
  // Strg, Alt oder Cmd gedrückt wird). useLayoutEffect, damit die Tasten ab dem ersten sichtbaren Bild
  // ankommen: Mit useEffect hing der Empfänger erst ein paar Millisekunden nach dem Zeichnen dran; schnell
  // getippte Ziffern gingen dann verloren (Browser-Test „Lösung zeigen nach einem Fehler“ am 14.11.2026 rot).
  useLayoutEffect(() => {
    if (disabled) return
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('[role="dialog"]')) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      const key =
        event.key === 'Backspace'
          ? 'back'
          : event.key === '-' || event.key === '−'
            ? 'minus'
            : event.key === 'e' || event.key === 'E' || event.key === '^'
              ? 'power'
              : event.key === '.' || event.key === ','
                ? ','
                : /^\d$/.test(event.key)
                  ? event.key
                  : null
      if (event.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
        event.preventDefault()
        check()
        return
      }
      if (!key) return
      event.preventDefault()
      setEntry((e) => apply(e, key))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const { plain } = answer
  const shown = entryLatex(entry, plain !== undefined)
  return (
    <div className="space-y-3" role="group" aria-label="Zahl eingeben">
      <p className="min-h-6 text-sm text-zinc-600" aria-live="polite" data-testid="read-as">
        {entry.mantissa === '' && entry.exponent === null ? (
          answer.units ? (
            'Tippe das Ergebnis ein und wähle die Einheit.'
          ) : (
            'Tippe das Ergebnis ein.'
          )
        ) : value ? (
          <>
            Gelesen als{' '}
            {plain !== undefined ? (
              <>
                <Formula tex={grouped(formatLatex(value, { significant: 12, scientific: false }))} /> {plain}
              </>
            ) : (
              <Formula tex={`${formatLatex(value, { significant: 12 })}${unitTex ? `\\,${unitTex}` : ''}`} />
            )}
            {answer.units && !chosen && '; die Einheit fehlt noch.'}
          </>
        ) : (
          'Noch keine vollständige Zahl.'
        )}
      </p>
      <div
        className={`flex min-h-14 items-center gap-2 rounded-2xl border-2 px-4 py-2 text-2xl ${disabled ? 'border-green-600 bg-green-50' : 'border-accent-600 bg-surface'}`}
        data-testid="number-field"
      >
        {label && (
          <span className="shrink-0">
            <Formula tex={label} />
          </span>
        )}
        <span className="min-w-0 flex-1 overflow-x-auto">{shown ? <Formula tex={shown} /> : <span className="text-zinc-500">?</span>}</span>
        {plain !== undefined ? (
          <span className="shrink-0 text-base text-zinc-600">{plain}</span>
        ) : unitTex ? (
          <span className="shrink-0 text-zinc-600">
            <Formula tex={unitTex} />
          </span>
        ) : (
          answer.units && <span className="shrink-0 text-base text-zinc-500">Einheit?</span>
        )}
      </div>
      {answer.note && <RichText text={answer.note} className="block text-sm text-zinc-600" />}
      {!disabled && (
        <>
          {answer.units && (
            <div role="group" aria-label="Einheit" className="space-y-1">
              <p className="text-sm text-zinc-600">Einheit</p>
              <div className="grid grid-cols-4 gap-2">
                {answer.units.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    aria-label={u.words}
                    aria-pressed={u.id === unitId}
                    onClick={() => setUnitId(u.id)}
                    className={`min-h-12 rounded-xl border-2 px-1 text-lg transition-colors ${
                      u.id === unitId ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 bg-surface hover:border-accent-600'
                    }`}
                  >
                    <Formula tex={u.latex} />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-4 gap-2">
            {KEYS.map(([key, caption, name]) => (
              <button
                key={key}
                type="button"
                aria-label={name}
                onClick={() => setEntry((e) => apply(e, key))}
                className="min-h-12 rounded-xl border border-zinc-200 bg-surface text-xl font-medium hover:border-accent-600 active:bg-accent-50"
              >
                {caption}
              </button>
            ))}
            <button
              type="button"
              onClick={check}
              disabled={!ready}
              className="col-span-2 min-h-12 rounded-xl bg-accent-700 text-lg font-medium text-on-accent hover:bg-accent-800 disabled:opacity-50"
            >
              {submitLabel}
            </button>
          </div>
          {plain !== undefined && !answer.exact && <p className="text-sm text-zinc-500">Kleine Rundungsfehler sind in Ordnung.</p>}
          {plain === undefined && !answer.exact && <p className="text-sm text-zinc-500">{answer.units && 'Jede passende Einheit zählt. '}Runde auf drei gültige Ziffern, z.{' '}B. 0,0234 oder 1,85{' '}·{' '}10⁵.</p>}
        </>
      )}
    </div>
  )
}
