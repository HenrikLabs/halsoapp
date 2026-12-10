import type { ReactNode } from 'react'
import { Ikon } from './Ikoner'
import type { Ikonnamn } from './ikondata'

/** Tom vy: en symbol, en mening och eventuellt en handling. */
export function Tomt({ rubrik, ikon, handling, children }: { rubrik: string; ikon?: Ikonnamn; handling?: ReactNode; children: ReactNode }) {
  return (
    <div className="tomt">
      {ikon && (
        <span className="tomt-symbol">
          <Ikon namn={ikon} />
        </span>
      )}
      <h2>{rubrik}</h2>
      <p>{children}</p>
      {handling}
    </div>
  )
}
