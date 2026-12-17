import { type ReactNode, useLayoutEffect, useRef } from 'react'

// Setzt den Inhalt kleiner, bis er in die Breite passt (höchstens bis `min` der Grundgröße).
// Für lange Formeln am Handy, z. B. eingesetzte Quotientenregeln in Stufe 4. Passt es auch
// dann nicht, bleibt seitliches Wischen. Die Formel bricht nicht um (KaTeX würde sonst nach einem
// Plus umbrechen, statt kleiner zu werden). Der Inhalt sollte Größen in em haben, nicht in rem.
export function FitWidth({ children, className = '', min = 0.7 }: { children: ReactNode; className?: string; min?: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const fit = () => {
      element.style.fontSize = ''
      element.style.paddingBottom = ''
      const base = Number.parseFloat(getComputedStyle(element).fontSize)
      let size = base
      while (element.scrollWidth > element.clientWidth + 1 && size > base * min) {
        size -= base * 0.05
        element.style.fontSize = `${size}px`
      }
      // Hohe Formeln (Brüche, Wurzeln) ragen bei KaTeX ein paar Pixel unter ihre Zeile. Weil der Kasten seitlich wischbar ist, ließ er
      // sich dann auch senkrecht rollen, und am PC stand ein schmaler Rollbalken daneben (28.11.2026). Unten so viel Platz dazu, wie sie
      // hinausragen; Formeln ohne Überstand bleiben unverändert.
      const below = element.scrollHeight - element.clientHeight
      if (below > 0) element.style.paddingBottom = `${Number.parseFloat(getComputedStyle(element).paddingBottom) + below}px`
    }
    fit()
    // Breiten ändern sich, wenn Schriften nachladen oder das Handy gedreht wird
    void document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  })

  return (
    <span ref={ref} className={`block overflow-x-auto whitespace-nowrap ${className}`}>
      {children}
    </span>
  )
}
