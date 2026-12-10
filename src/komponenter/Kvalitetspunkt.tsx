/**
 * Datakvalitet för en dag. Formen bär informationen, inte färgen:
 * fylld punkt = komplett, halvfylld = delvis, överstruken ring = räknas bort.
 */
import type { Dagstatus } from '../plan/datakvalitet'

export function Kvalitetspunkt({ status, text }: { status: Dagstatus; text: string }) {
  return (
    <span className={`kvalitetspunkt kvalitet-${status}`} title={text}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {status === 'komplett' && <circle cx="8" cy="8" r="5" fill="currentColor" />}
        {status === 'delvis' && (
          <>
            <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 3.5a4.5 4.5 0 0 1 0 9z" fill="currentColor" />
          </>
        )}
        {status === 'bortraknad' && (
          <>
            <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3.5 12.5l9-9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
      </svg>
      <span className="dold">Datakvalitet: {text}</span>
    </span>
  )
}
