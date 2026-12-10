/**
 * ”Ny version finns”. Uppdaterar bara när användaren trycker – aldrig mitt i en registrering.
 * Efter omstarten: ”Stadig är uppdaterad till version X” med Vad är nytt, eller att ingen ny
 * version aktiverades.
 */
import { useEffect, useState } from 'react'
import { hashForVy } from './navigering'
import { senare, startaUppdateringar, uppdatera, useUppdatering } from './uppdatering'
import { BESKED_TEXT, beskedEfterStart, tolkaMarkering, UPPDATERING_NYCKEL, type Uppdateringsbesked } from './uppdateringslogik'

/** Läser och tar bort markeringen en gång, när appen startar. */
function lasBesked(): Uppdateringsbesked | null {
  try {
    const text = window.localStorage.getItem(UPPDATERING_NYCKEL)
    if (text === null) return null
    window.localStorage.removeItem(UPPDATERING_NYCKEL)
    return beskedEfterStart(tolkaMarkering(text), __APPVERSION__, Date.now())
  } catch {
    return null
  }
}

const BESKED_SEKUNDER = 12

export function Uppdateringsbanner() {
  const lage = useUppdatering()
  const [besked, setBesked] = useState<Uppdateringsbesked | null>(lasBesked)

  useEffect(() => {
    startaUppdateringar()
  }, [])

  useEffect(() => {
    if (!besked) return
    const timer = window.setTimeout(() => setBesked(null), BESKED_SEKUNDER * 1000)
    return () => window.clearTimeout(timer)
  }, [besked])

  if (lage.uppdaterar) {
    return (
      <div className="banner" role="status">
        <span>Uppdaterar …</span>
      </div>
    )
  }
  if (besked) {
    return (
      <div className="banner" role="status">
        <span>{besked.sort === 'uppdaterad' ? BESKED_TEXT.uppdaterad(besked.version) : BESKED_TEXT.oforandrad}</span>
        <span>
          {besked.sort === 'uppdaterad' && (
            <a className="knapp" href={hashForVy('nytt')} onClick={() => setBesked(null)}>
              Vad är nytt
            </a>
          )}
          <button type="button" className="knapp" onClick={() => setBesked(null)}>
            OK
          </button>
        </span>
      </div>
    )
  }
  if (!lage.vantar || lage.dold) return null
  return (
    <div className="banner" role="status">
      <span>Ny version finns</span>
      <span>
        <button type="button" className="knapp" onClick={senare}>
          Senare
        </button>
        <button type="button" className="knapp" onClick={uppdatera}>
          Uppdatera
        </button>
      </span>
    </div>
  )
}
