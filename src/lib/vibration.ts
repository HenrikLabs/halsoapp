/**
 * Kort vibration (designrunda 3 avsnitt 6): en puls vid avbockning och sparande. Inget annat vibrerar.
 * Avstängd med Ta bort animationer (prefers-reduced-motion). Där det inte stöds händer inget.
 */
export function vibrera(): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  try {
    navigator.vibrate(10)
  } catch {
    // Vissa webbläsare kastar om sidan inte har haft en användarhandling ännu.
  }
}
