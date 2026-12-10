/**
 * Markör för en måltids status. Formen bär informationen, inte färgen:
 * fylld = äten, ring = planerad, streckad ring = okänd, streck = tom.
 */
export type Markorstatus = 'aten' | 'planerad' | 'okand' | 'tom'

const TEXT: Record<Markorstatus, string> = { aten: 'äten', planerad: 'planerad', okand: 'okänd', tom: 'inget planerat' }

export function Markor({ status }: { status: Markorstatus }) {
  return (
    <>
      <svg className={`markor markor-${status}`} viewBox="0 0 16 16" aria-hidden="true">
        {status === 'aten' && <circle cx="8" cy="8" r="6" fill="currentColor" />}
        {status === 'planerad' && <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />}
        {status === 'okand' && <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeDasharray="2.9 2.4" />}
        {status === 'tom' && <path d="M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      </svg>
      <span className="dold">{TEXT[status]}: </span>
    </>
  )
}
