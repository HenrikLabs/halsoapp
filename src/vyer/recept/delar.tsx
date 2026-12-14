/** Små delar som används i flera receptvyer. */
import { Fragment } from 'react'
import type { Recept } from '../../db/typer'
import { receptfaktadelar } from '../../recept/fakta'

export { tidText } from '../../recept/fakta'

/** ≈ kcal · ≈ protein · tid (· betyg). Varje del bryts aldrig på mitten, bara mellan delarna. */
export function Receptfakta({ recept, betyg = true, className }: { recept: Recept; betyg?: boolean; className: string }) {
  const delar = receptfaktadelar(recept, { betyg })
  return (
    <span className={className}>
      {delar.map((d, i) => (
        <Fragment key={i}>
          <span className="fakta-del">{d}</span>
          {i < delar.length - 1 && '\u00a0· '}
        </Fragment>
      ))}
    </span>
  )
}

export function Exempelmarkering({ recept }: { recept: Pick<Recept, 'arExempel'> }) {
  return recept.arExempel ? <span className="markering">Exempel</span> : null
}
