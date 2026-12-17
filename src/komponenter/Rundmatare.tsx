/**
 * Rundmätare (designrunda 4): samma regler som den vågräta mätaren. Fylld båge = känt (ätet), randig =
 * planerat, två streck = målintervallet. Mätaren värderar aldrig: samma datafärg över, under och inom målet.
 * Storleken är fast; bara texten i mitten växer med telefonens textstorlek.
 */
import { useId, type ReactNode } from 'react'
import type { Matarvarden } from '../lib/matare'
import { rundmatarlage } from '../lib/rundmatare'

export function Rundmatare({ storlek = 140, etikett, children, ...varden }: Matarvarden & { storlek?: number; etikett: string; children?: ReactNode }) {
  const l = rundmatarlage(varden, storlek)
  const rand = useId().replace(/:/g, '')
  return (
    <div className="rundmatare" style={{ width: storlek, height: storlek }}>
      <svg width={storlek} height={storlek} viewBox={`0 0 ${storlek} ${storlek}`} role="img" aria-label={etikett}>
        <defs>
          <pattern id={rand} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="3" height="6" fill="var(--data-svag)" />
          </pattern>
        </defs>
        {l.spar && <path d={l.spar} className="rundmatare-spar" />}
        {l.plan && <path d={l.plan} className="rundmatare-plan" stroke={`url(#${rand})`} />}
        {l.fyll && <path d={l.fyll} className="rundmatare-fyll" />}
        {l.streck.map((s, i) => (
          <line key={i} {...s} className="rundmatare-streck" />
        ))}
      </svg>
      {children && (
        <div className="rundmatare-mitt" aria-hidden="true">
          {children}
        </div>
      )}
    </div>
  )
}
