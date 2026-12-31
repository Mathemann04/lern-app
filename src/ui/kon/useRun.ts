import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../draw/graphAxes.ts'

// Ablauf von 0 bis 1 auf Knopfdruck (M15 Schritt 9, Bilder zum 3D-Druck). „Bewegung reduzieren“ springt gleich ans Ende.
// at: Stelle zu Beginn (1 = fertiges Bild)
export function useRun(ms: number, at = 1): { readonly p: number; readonly running: boolean; readonly run: () => void; readonly reset: () => void } {
  const [p, setP] = useState(at)
  const [running, setRunning] = useState(false)
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])
  function run() {
    stop()
    if (reducedMotion()) return setP(1)
    const began = performance.now()
    const tick = (time: number) => {
      const next = Math.min(1, Math.max(0, (time - began) / ms))
      setP(next)
      frame.current = next < 1 ? requestAnimationFrame(tick) : null
      if (next >= 1) setRunning(false)
    }
    setP(0)
    setRunning(true)
    frame.current = requestAnimationFrame(tick)
  }
  function reset() {
    stop()
    setRunning(false)
    setP(at)
  }
  return { p, running, run, reset }
}
