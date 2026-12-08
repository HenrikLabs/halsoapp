/** Håller skärmen tänd (Wake Lock) så länge komponenten visas. Begärs om när appen visas igen. */
import { useEffect, useState } from 'react'

export type Skarmstatus = 'tand' | 'stods-inte' | 'nekad'

export function useHallSkarmenTand(): Skarmstatus {
  const [status, setStatus] = useState<Skarmstatus>(() => ('wakeLock' in navigator ? 'tand' : 'stods-inte'))

  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let las: WakeLockSentinel | null = null
    let aktiv = true

    async function begar() {
      if (document.visibilityState !== 'visible') return
      try {
        const ny = await navigator.wakeLock.request('screen')
        if (!aktiv) {
          void ny.release()
          return
        }
        las = ny
        setStatus('tand')
      } catch {
        if (aktiv) setStatus('nekad')
      }
    }

    const synlig = () => {
      if (document.visibilityState === 'visible' && (las === null || las.released)) void begar()
    }

    void begar()
    document.addEventListener('visibilitychange', synlig)
    return () => {
      aktiv = false
      document.removeEventListener('visibilitychange', synlig)
      void las?.release()
    }
  }, [])

  return status
}
