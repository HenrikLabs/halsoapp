/**
 * ”Hur blev den?” efter Klar – lagad: 1–5 stjärnor och en valfri anteckning. Går att hoppa över.
 * Receptets betyg blir det senaste, och anteckningen läggs till med datum i receptets anteckningar.
 */
import { useState } from 'react'
import type { StadigDatabas } from '../../db/databas'
import { sparaBetyg } from '../../db/intag'
import type { Skala } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { Stjarnor } from '../../komponenter/Stjarnor'
import type { Andring } from '../../plan/andringar'

export function BetygBlad({
  db,
  tillagningId,
  receptNamn,
  onKlar,
}: {
  db: StadigDatabas
  tillagningId: string
  receptNamn: string
  /** Anropas med ändringarna (tom lista om användaren hoppade över). */
  onKlar: (andringar: Andring[]) => void
}) {
  const [betyg, setBetyg] = useState<Skala | null>(null)
  const [anteckning, setAnteckning] = useState('')
  return (
    <Blad rubrik="Hur blev den?" onStang={() => onKlar([])}>
      <p className="blad-text">{receptNamn}</p>
      <Stjarnor varde={betyg} onValj={setBetyg} />
      <label className="falt" style={{ marginTop: 12 }}>
        <span className="falt-hjalp">Anteckning, valfritt – sparas i receptet med datum</span>
        <input className="inmatning" value={anteckning} placeholder="t.ex. mer salt nästa gång" onChange={(e) => setAnteckning(e.target.value)} autoComplete="off" />
      </label>
      <div className="blad-fot">
        <button
          type="button"
          className="knapp knapp-primar knapp-bred"
          disabled={betyg === null}
          onClick={async () => betyg !== null && onKlar(await sparaBetyg(db, tillagningId, betyg, anteckning))}
        >
          Spara
        </button>
        <button type="button" className="knapp knapp-text knapp-bred" onClick={() => onKlar([])}>
          Hoppa över
        </button>
      </div>
    </Blad>
  )
}
