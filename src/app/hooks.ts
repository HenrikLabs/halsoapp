import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import { hamtaDatabas, type StadigDatabas } from '../db/databas'
import { idag, type Datum } from '../lib/datum'

export type Databasladdning =
  | { status: 'laddar' }
  | { status: 'klar'; db: StadigDatabas }
  | { status: 'fel'; fel: { namn: string; text: string } }

export function useDatabas(): Databasladdning {
  const [laddning, setLaddning] = useState<Databasladdning>({ status: 'laddar' })
  useEffect(() => {
    let aktiv = true
    hamtaDatabas().then(
      (db) => aktiv && setLaddning({ status: 'klar', db }),
      (e: unknown) =>
        aktiv && setLaddning({ status: 'fel', fel: e instanceof Error ? { namn: e.name, text: e.message } : { namn: 'Fel', text: String(e) } }),
    )
    return () => {
      aktiv = false
    }
  }, [])
  return laddning
}

/** Dagens datum, som uppdateras när appen kommer tillbaka efter midnatt. */
export function useIdag(): Datum {
  const [datum, setDatum] = useState(() => idag())
  useEffect(() => {
    const uppdatera = () => setDatum(idag())
    const timer = window.setInterval(uppdatera, 60_000)
    document.addEventListener('visibilitychange', uppdatera)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', uppdatera)
    }
  }, [])
  return datum
}

/**
 * Läser från databasen och läser om automatiskt när datan ändras (Dexie liveQuery).
 * `fraga` ska vara stabil (useCallback). Ger undefined medan första svaret laddas.
 */
export function useFraga<T>(fraga: () => Promise<T>): T | undefined {
  const [resultat, setResultat] = useState<{ fraga: () => Promise<T>; varde: T } | undefined>(undefined)
  useEffect(() => {
    const prenumeration = liveQuery(fraga).subscribe({
      next: (varde) => setResultat({ fraga, varde }),
      error: (e: unknown) => console.error(e),
    })
    return () => prenumeration.unsubscribe()
  }, [fraga])
  return resultat?.fraga === fraga ? resultat.varde : undefined
}
