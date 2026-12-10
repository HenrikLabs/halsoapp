/** Betyg 1–5 som fem stjärnknappar. */
import type { Skala } from '../db/typer'
import { IkonStjarna } from './Ikoner'

export function Stjarnor({ varde, onValj }: { varde: Skala | null; onValj: (b: Skala) => void }) {
  return (
    <div className="stjarnor" role="group" aria-label="Betyg 1–5">
      {([1, 2, 3, 4, 5] as const).map((b) => (
        <button key={b} type="button" className="betygknapp" aria-pressed={varde !== null && b <= varde} aria-label={`Betyg ${b} av 5`} onClick={() => onValj(b)}>
          <IkonStjarna fylld={varde !== null && b <= varde} />
        </button>
      ))}
    </div>
  )
}
