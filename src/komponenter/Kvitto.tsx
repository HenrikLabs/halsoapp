/** Kort bekräftelse längst ner med en åtgärd (t.ex. Ångra). Försvinner efter några sekunder. */
import { useEffect } from 'react'

export function Kvitto({
  text,
  atgard,
  onAtgard,
  onKlar,
  sekunder = 6,
}: {
  text: string
  atgard?: string
  onAtgard?: () => void
  onKlar: () => void
  sekunder?: number
}) {
  useEffect(() => {
    const timer = window.setTimeout(onKlar, sekunder * 1000)
    return () => window.clearTimeout(timer)
  }, [onKlar, sekunder])

  return (
    <div className="banner" role="status">
      <span>{text}</span>
      {atgard && onAtgard && (
        <button type="button" className="knapp" onClick={onAtgard}>
          {atgard}
        </button>
      )}
    </div>
  )
}
